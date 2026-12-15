import { createServer } from "node:http";
import { randomUUID, timingSafeEqual } from "node:crypto";

import { readConfig, publicConfig } from "./config.mjs";
import { createBudgetGuard } from "./budget.mjs";
import { offlineResponse, sourceContextFor, validateQuestion } from "./policy.mjs";
import {
  createProviderAdapter,
  ProviderConfigurationError,
  ProviderRequestError,
} from "./provider.mjs";
import {
  clientFallbackTelemetry,
  requestTelemetry,
} from "./observability.mjs";

const PRIVATE_ENDPOINT = "/v1/training-coach";
const PUBLIC_ENDPOINT = "/v1/public-training-coach";
const PUBLIC_TELEMETRY_ENDPOINT = "/v1/public-training-coach/telemetry";

class RateLimiter {
  constructor(limit, maxKeys, now = () => Date.now()) {
    this.limit = limit;
    this.maxKeys = maxKeys;
    this.now = now;
    this.buckets = new Map();
  }

  allow(key) {
    const now = this.now();
    for (const [bucketKey, bucket] of this.buckets) {
      if (now - bucket.startedAt >= 60_000) {
        this.buckets.delete(bucketKey);
      }
    }
    const current = this.buckets.get(key);
    if (!current || now - current.startedAt >= 60_000) {
      if (!current && this.buckets.size >= this.maxKeys) {
        return false;
      }
      this.buckets.set(key, { startedAt: now, count: 1 });
      return true;
    }
    if (current.count >= this.limit) {
      return false;
    }
    current.count += 1;
    return true;
  }
}

function writeJson(response, statusCode, body) {
  const payload = JSON.stringify(body);
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "content-length": Buffer.byteLength(payload),
    "strict-transport-security": "max-age=31536000; includeSubDomains",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
  });
  response.end(payload);
}

function requestAddress(request) {
  return request.socket.remoteAddress ?? "unknown";
}

function edgeOriginVerified(request, config) {
  if (!config.originVerifySecret) {
    return config.mode !== "live";
  }
  const expected = Buffer.from(config.originVerifySecret);
  const presented = Buffer.from(request.headers["x-coach-origin-verify"] ?? "");
  return (
    expected.length === presented.length &&
    timingSafeEqual(expected, presented)
  );
}

function authorized(request, config) {
  if (config.mode !== "live") {
    return true;
  }
  if (config.authMode === "gateway_jwt") {
    return request.gatewayAuthorized === true;
  }
  if (!config.accessToken) {
    return false;
  }
  return request.headers.authorization === `Bearer ${config.accessToken}`;
}

function readBody(request, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("body_too_large"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    request.on("error", reject);
  });
}

function safeErrorCategory(error) {
  if (error instanceof ProviderConfigurationError) {
    return error.message;
  }
  if (error instanceof ProviderRequestError) {
    return error.message;
  }
  if (typeof error?.name === "string" && /^[A-Za-z0-9_]+$/.test(error.name)) {
    return error.name.toLowerCase();
  }
  if (typeof error?.code === "string" && /^[A-Za-z0-9_]+$/.test(error.code)) {
    return error.code.toLowerCase();
  }
  return error.message === "body_too_large"
    ? "body_too_large"
    : "request_failed";
}

function logEvent(logger, event) {
  logger(JSON.stringify(event));
}

export function createCoachServer({
  config = readConfig(),
  fetchImpl = globalThis.fetch,
  bedrockSendImpl,
  budgetDependencies = {},
  logger = console.log,
} = {}) {
  const rateLimiter = new RateLimiter(
    config.requestsPerMinute,
    config.maxRateLimitKeys,
  );
  const publicRateLimiter = new RateLimiter(
    config.publicRequestsPerMinute,
    config.publicMaxRateLimitKeys,
  );
  const publicTelemetryRateLimiter = new RateLimiter(
    config.publicTelemetryRequestsPerMinute,
    config.publicTelemetryMaxRateLimitKeys,
  );
  const budget = createBudgetGuard(config, budgetDependencies);
  const publicBudget = createBudgetGuard(
    {
      ...config,
      budgetLedgerTableName:
        config.publicBudgetLedgerTableName || config.budgetLedgerTableName,
      monthlyBudgetCents: config.publicMonthlyBudgetCents,
      requestReserveCents: config.publicRequestReserveCents,
      budgetKeyPrefix: "public-",
    },
    budgetDependencies,
  );
  let provider;
  try {
    provider = createProviderAdapter(config, fetchImpl, { bedrockSendImpl });
  } catch (error) {
    provider = error;
  }

  return createServer(async (request, response) => {
    const startedAt = Date.now();
    const requestId = randomUUID();
    const endpoint = new URL(
      request.url ?? "/",
      "http://localhost",
    ).pathname;
    const isPrivateEndpoint = endpoint === PRIVATE_ENDPOINT;
    const isPublicEndpoint = endpoint === PUBLIC_ENDPOINT;
    const isPublicTelemetryEndpoint =
      endpoint === PUBLIC_TELEMETRY_ENDPOINT;
    const commonEvent = {
      event: "training_coach_request",
      request_id: requestId,
      endpoint,
      mode: config.mode,
      provider: config.mode === "live" ? config.provider : "none",
      audience:
        isPublicEndpoint || isPublicTelemetryEndpoint
          ? "public_learner"
          : "private_reviewer",
    };

    const finish = (
      statusCode,
      body,
      outcome,
      errorCategory = null,
      {
        executionMode = config.mode,
        providerCall = false,
        phase = "request",
        telemetryBuilder = requestTelemetry,
      } = {},
    ) => {
      logEvent(
        logger,
        telemetryBuilder({
          commonEvent,
          outcome,
          errorCategory,
          statusCode,
          latencyMs: Date.now() - startedAt,
          executionMode,
          providerCall,
          phase,
        }),
      );
      writeJson(response, statusCode, body);
    };

    if (request.method === "GET" && endpoint === "/healthz") {
      finish(200, { status: "ok", ...publicConfig(config) }, "health");
      return;
    }

    if (
      request.method !== "POST" ||
      (!isPrivateEndpoint && !isPublicEndpoint && !isPublicTelemetryEndpoint)
    ) {
      finish(
        404,
        { error: "not_found", request_id: requestId },
        "rejected",
        "not_found",
      );
      return;
    }

    if (
      (isPublicEndpoint || isPublicTelemetryEndpoint) &&
      !config.publicLearnerEnabled
    ) {
      finish(
        404,
        { error: "not_found", request_id: requestId },
        "rejected",
        "public_learner_disabled",
      );
      return;
    }

    if (
      (isPublicEndpoint || isPublicTelemetryEndpoint) &&
      !edgeOriginVerified(request, config)
    ) {
      finish(
        403,
        { error: "edge_origin_required", request_id: requestId },
        "rejected",
        "edge_origin_required",
      );
      return;
    }

    if (isPublicTelemetryEndpoint) {
      if (!publicTelemetryRateLimiter.allow(requestAddress(request))) {
        finish(
          429,
          { error: "rate_limit_exceeded", request_id: requestId },
          "rejected",
          "rate_limit_exceeded",
        );
        return;
      }

      let telemetryBody;
      try {
        telemetryBody = JSON.parse(
          await readBody(request, config.maxBodyBytes),
        );
      } catch (error) {
        const category = safeErrorCategory(error);
        finish(
          category === "body_too_large" ? 413 : 400,
          { error: "invalid_json", request_id: requestId },
          "rejected",
          category,
        );
        return;
      }

      const telemetryKeys = Object.keys(telemetryBody ?? {});
      if (
        telemetryKeys.length !== 1 ||
        telemetryKeys[0] !== "event" ||
        telemetryBody.event !== "client_fallback"
      ) {
        finish(
          400,
          { error: "invalid_telemetry", request_id: requestId },
          "rejected",
          "invalid_telemetry",
        );
        return;
      }

      finish(
        202,
        { accepted: true, request_id: requestId },
        "client_fallback",
        null,
        {
          executionMode: "offline",
          phase: "client_fallback",
          telemetryBuilder: ({ commonEvent, statusCode }) =>
            clientFallbackTelemetry({ commonEvent, statusCode }),
        },
      );
      return;
    }

    if (config.killSwitch) {
      finish(
        503,
        { error: "kill_switch_enabled", request_id: requestId },
        "blocked",
        "kill_switch_enabled",
      );
      return;
    }

    if (isPrivateEndpoint && !authorized(request, config)) {
      finish(
        401,
        { error: "unauthorized", request_id: requestId },
        "rejected",
        "unauthorized",
      );
      return;
    }

    const limiter = isPublicEndpoint ? publicRateLimiter : rateLimiter;
    if (!limiter.allow(requestAddress(request))) {
      finish(
        429,
        { error: "rate_limit_exceeded", request_id: requestId },
        "rejected",
        "rate_limit_exceeded",
      );
      return;
    }

    let body;
    try {
      body = JSON.parse(
        await readBody(request, config.maxBodyBytes),
      );
    } catch (error) {
      const category = safeErrorCategory(error);
      finish(
        category === "body_too_large" ? 413 : 400,
        { error: "invalid_json", request_id: requestId },
        "rejected",
        category,
      );
      return;
    }

    const validationError = validateQuestion(body?.question, config);
    if (validationError) {
      finish(
        400,
        { error: "invalid_question", message: validationError, request_id: requestId },
        "rejected",
        "invalid_question",
      );
      return;
    }

    const question = body.question.trim();
    if (config.mode !== "live") {
      const offline = offlineResponse(question);
      finish(
        200,
        {
          request_id: requestId,
          ...offline,
          execution: {
            ...offline.execution,
            audience: isPublicEndpoint ? "public_learner" : "private_reviewer",
          },
        },
        "offline",
        null,
        { executionMode: "offline" },
      );
      return;
    }

    const sources = sourceContextFor(
      question,
      config.approvedSourceProviders,
    );
    if (sources.length === 0) {
      const offline = offlineResponse(question);
      finish(
        200,
        {
          request_id: requestId,
          ...offline,
          execution: {
            ...offline.execution,
            audience: isPublicEndpoint ? "public_learner" : "private_reviewer",
          },
        },
        "offline",
        null,
        { executionMode: "offline" },
      );
      return;
    }

    if (provider instanceof Error) {
      finish(
        503,
        { error: "provider_not_ready", request_id: requestId },
        "blocked",
        safeErrorCategory(provider),
        { executionMode: "live" },
      );
      return;
    }
    const budgetStartedAt = Date.now();
    const requestBudget = isPublicEndpoint ? publicBudget : budget;
    let reserved;
    try {
      reserved = await requestBudget.reserve();
      logEvent(logger, {
        ...commonEvent,
        outcome: reserved ? "reserved" : "blocked",
        error_category: reserved ? null : "monthly_budget_exhausted",
        latency_ms: Date.now() - budgetStartedAt,
        phase: "budget_reservation",
      });
    } catch (error) {
      const category = safeErrorCategory(error);
      logEvent(logger, {
        ...commonEvent,
        outcome: "failed",
        error_category: category,
        latency_ms: Date.now() - budgetStartedAt,
        phase: "budget_reservation",
      });
      finish(
        503,
        { error: "budget_reservation_failed", request_id: requestId },
        "failed",
        category,
      );
      return;
    }

    if (!reserved) {
      finish(
        429,
        { error: "monthly_budget_exhausted", request_id: requestId },
        "blocked",
        "monthly_budget_exhausted",
      );
      return;
    }

    try {
      const generated = await provider.generate({ question, sources });
      finish(
        200,
        {
          request_id: requestId,
          ...generated.response,
          execution: {
            mode: "live",
            provider: provider.provider,
            provider_call: true,
            audience: isPublicEndpoint ? "public_learner" : "private_reviewer",
          },
        },
        "live",
        null,
        { executionMode: "live", providerCall: true },
      );
    } catch (error) {
      finish(
        502,
        { error: "provider_request_failed", request_id: requestId },
        "failed",
        safeErrorCategory(error),
        { executionMode: "live", providerCall: true },
      );
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const config = readConfig();
  const server = createCoachServer({ config });
  server.listen(config.port, config.host, () => {
    console.log(
      JSON.stringify({
        event: "training_coach_server_started",
        host: config.host,
        port: config.port,
        mode: config.mode,
        provider: config.mode === "live" ? config.provider : "none",
      }),
    );
  });
}
