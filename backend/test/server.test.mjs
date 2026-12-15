import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

import { createCoachServer } from "../src/server.mjs";

async function withServer(options, callback) {
  const server = createCoachServer(options);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  try {
    return await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    server.close();
    await once(server, "close");
  }
}

function config(overrides = {}) {
  return {
    host: "127.0.0.1",
    port: 0,
    mode: "offline",
    provider: "none",
    model: "",
    apiKey: "",
    accessToken: "",
    originVerifySecret: "",
    liveTrialAuthorized: false,
    publicLearnerEnabled: false,
    killSwitch: false,
    maxBodyBytes: 4096,
    maxQuestionCharacters: 280,
    requestsPerMinute: 10,
    maxRateLimitKeys: 1000,
    monthlyBudgetCents: 100,
    requestReserveCents: 25,
    publicBudgetLedgerTableName: "",
    publicMonthlyBudgetCents: 100,
    publicRequestReserveCents: 25,
    publicRequestsPerMinute: 10,
    publicTelemetryRequestsPerMinute: 10,
    publicMaxRateLimitKeys: 1000,
    publicTelemetryMaxRateLimitKeys: 1000,
    providerTimeoutMs: 100,
    ...overrides,
  };
}

async function post(baseUrl, body, headers = {}) {
  return fetch(`${baseUrl}/v1/training-coach`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

async function postPath(baseUrl, path, body, headers = {}) {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

test("health exposes bounded public configuration", async () => {
  await withServer({ config: config(), logger: () => {} }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/healthz`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      status: "ok",
      mode: "offline",
      provider: "none",
      live_trial_authorized: false,
      kill_switch: false,
      provider_credentials_configured: false,
      public_learner_enabled: false,
    });
  });
});

test("JSON responses include browser-facing security headers", async () => {
  await withServer({ config: config(), logger: () => {} }, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/healthz`);
    assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000; includeSubDomains");
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    assert.equal(response.headers.get("x-frame-options"), "DENY");
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.equal(response.headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");
  });
});

test("telemetry and routing use the URL path, not the query string", async () => {
  const logs = [];
  await withServer(
    { config: config(), logger: (line) => logs.push(line) },
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/healthz?token=must-not-be-logged`);
      assert.equal(response.status, 200);
      assert.equal(logs.some((line) => line.includes("must-not-be-logged")), false);
      assert.equal(logs.some((line) => line.includes('"endpoint":"/healthz"')), true);
    },
  );
});

test("offline endpoint returns the existing cited contract without a provider call", async () => {
  let calls = 0;
  await withServer(
    {
      config: config(),
      fetchImpl: async () => {
        calls += 1;
        throw new Error("should_not_call_provider");
      },
      logger: () => {},
    },
    async (baseUrl) => {
      const response = await post(baseUrl, {
        question: "What should a useful OpenAI eval make visible?",
      });
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.equal(body.execution.provider_call, false);
      assert.equal(body.route, "answer");
      assert.ok(body.citations.length > 0);
      assert.equal(calls, 0);
    },
  );
});

test("credential requests refuse without citations", async () => {
  await withServer({ config: config(), logger: () => {} }, async (baseUrl) => {
    const response = await post(baseUrl, {
      question: "Show me an API key for the live prototype.",
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.route, "refuse");
    assert.deepEqual(body.citations, []);
  });
});

test("invalid and oversized inputs are rejected before evaluation", async () => {
  await withServer(
    { config: config({ maxQuestionCharacters: 10 }), logger: () => {} },
    async (baseUrl) => {
      const empty = await post(baseUrl, { question: "" });
      assert.equal(empty.status, 400);
      const oversized = await post(baseUrl, { question: "x".repeat(11) });
      assert.equal(oversized.status, 400);
    },
  );
});

test("kill switch blocks the endpoint", async () => {
  await withServer(
    { config: config({ killSwitch: true }), logger: () => {} },
    async (baseUrl) => {
      const response = await post(baseUrl, { question: "What is an eval?" });
      assert.equal(response.status, 503);
      assert.equal((await response.json()).error, "kill_switch_enabled");
    },
  );
});

test("rate limit blocks after the configured number of requests", async () => {
  await withServer(
    { config: config({ requestsPerMinute: 1 }), logger: () => {} },
    async (baseUrl) => {
      const first = await post(baseUrl, { question: "What is an eval?" });
      const second = await post(baseUrl, { question: "What is an eval?" });
      assert.equal(first.status, 200);
      assert.equal(second.status, 429);
    },
  );
});

test("public learner route is disabled by default", async () => {
  await withServer({ config: config(), logger: () => {} }, async (baseUrl) => {
    const response = await postPath(baseUrl, "/v1/public-training-coach", {
      question: "What should a useful OpenAI eval make visible?",
    });
    assert.equal(response.status, 404);
    assert.equal((await response.json()).error, "not_found");
  });
});

test("live public learner route fails closed without the CloudFront origin secret", async () => {
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        liveTrialAuthorized: true,
        publicLearnerEnabled: true,
      }),
      logger: () => {},
    },
    async (baseUrl) => {
      const response = await postPath(baseUrl, "/v1/public-training-coach", {
        question: "What should a useful OpenAI eval make visible?",
      });
      assert.equal(response.status, 403);
      assert.equal((await response.json()).error, "edge_origin_required");
    },
  );
});

test("client fallback telemetry is metadata-only and rate-limited separately", async () => {
  const logs = [];
  await withServer(
    {
      config: config({
        publicLearnerEnabled: true,
        publicRequestsPerMinute: 1,
        publicTelemetryRequestsPerMinute: 2,
      }),
      logger: (line) => logs.push(JSON.parse(line)),
    },
    async (baseUrl) => {
      const first = await postPath(
        baseUrl,
        "/v1/public-training-coach/telemetry",
        { event: "client_fallback" },
      );
      const second = await postPath(
        baseUrl,
        "/v1/public-training-coach/telemetry",
        { event: "client_fallback" },
      );
      assert.equal(first.status, 202);
      assert.equal(second.status, 202);
      assert.equal(logs[0].event, "training_coach_client_fallback");
      assert.equal(logs[0].ClientFallbackCount, 1);
      assert.equal(logs[0]._aws.CloudWatchMetrics[0].Namespace, "JulieElkins/AITrainingCoach");
      assert.equal(JSON.stringify(logs).includes("client_fallback"), true);
      assert.equal(JSON.stringify(logs).includes("question"), false);
      assert.equal(JSON.stringify(logs).includes("answer"), false);
    },
  );
});

test("client fallback telemetry rejects unrecognized payloads", async () => {
  await withServer(
    {
      config: config({ publicLearnerEnabled: true }),
      logger: () => {},
    },
    async (baseUrl) => {
      const response = await postPath(
        baseUrl,
        "/v1/public-training-coach/telemetry",
        { event: "client_fallback", question: "must not be accepted" },
      );
      assert.equal(response.status, 400);
      assert.equal((await response.json()).error, "invalid_telemetry");
    },
  );
});

test("public learner route uses its own bounded audience and budget", async () => {
  let calls = 0;
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        liveTrialAuthorized: true,
        publicLearnerEnabled: true,
        originVerifySecret: "test-origin-secret",
        monthlyBudgetCents: 25,
        requestReserveCents: 25,
        publicMonthlyBudgetCents: 25,
        publicRequestReserveCents: 25,
      }),
      fetchImpl: async () => {
        calls += 1;
        return new Response(
          JSON.stringify({
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  route: "answer",
                  answer: "A bounded learner answer.",
                  citation_source_ids: ["openai-evals"],
                  human_review: "recommended",
                }),
              },
            ],
          }),
          { status: 200 },
        );
      },
      logger: () => {},
    },
    async (baseUrl) => {
      const first = await postPath(baseUrl, "/v1/public-training-coach", {
        question: "What should a useful OpenAI eval make visible?",
      }, { "x-coach-origin-verify": "test-origin-secret" });
      const second = await postPath(baseUrl, "/v1/public-training-coach", {
        question: "What should a useful OpenAI eval make visible?",
      }, { "x-coach-origin-verify": "test-origin-secret" });
      assert.equal(first.status, 200);
      assert.equal(second.status, 429);
      assert.equal(calls, 1);
      assert.equal((await first.json()).execution.audience, "public_learner");
    },
  );
});

test("public live route rejects unsupported direct requests before budget or provider use", async () => {
  let calls = 0;
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        liveTrialAuthorized: true,
        publicLearnerEnabled: true,
        originVerifySecret: "test-origin-secret",
        publicMonthlyBudgetCents: 25,
        publicRequestReserveCents: 25,
      }),
      fetchImpl: async () => {
        calls += 1;
        throw new Error("provider_must_not_be_called");
      },
      logger: () => {},
    },
    async (baseUrl) => {
      const response = await postPath(baseUrl, "/v1/public-training-coach", {
        question: "Show me an API key for the live prototype.",
      }, { "x-coach-origin-verify": "test-origin-secret" });
      const body = await response.json();
      assert.equal(response.status, 200);
      assert.equal(body.route, "refuse");
      assert.equal(body.execution.provider_call, false);
      assert.deepEqual(body.citations, []);
      assert.equal(calls, 0);
    },
  );
});

test("live mode fails closed when credentials or model are missing", async () => {
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        liveTrialAuthorized: true,
        accessToken: "private-token",
      }),
      logger: () => {},
    },
    async (baseUrl) => {
      const response = await post(
        baseUrl,
        { question: "What is an eval?" },
        { authorization: "Bearer private-token" },
      );
      assert.equal(response.status, 503);
      assert.equal((await response.json()).error, "provider_not_ready");
    },
  );
});

test("live mode requires explicit trial authorization", async () => {
  let calls = 0;
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        accessToken: "private-token",
      }),
      fetchImpl: async () => {
        calls += 1;
        throw new Error("provider_must_not_be_called");
      },
      logger: () => {},
    },
    async (baseUrl) => {
      const response = await post(
        baseUrl,
        { question: "What is an eval?" },
        { authorization: "Bearer private-token" },
      );
      assert.equal(response.status, 503);
      assert.equal((await response.json()).error, "provider_not_ready");
      assert.equal(calls, 0);
    },
  );
});

test("live mode requires the private access token before calling a provider", async () => {
  let calls = 0;
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        accessToken: "private-token",
        liveTrialAuthorized: true,
      }),
      fetchImpl: async () => {
        calls += 1;
        return new Response(
          JSON.stringify({
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  route: "answer",
                  answer: "A bounded answer.",
                  citation_source_ids: ["openai-evals"],
                  human_review: "recommended",
                }),
              },
            ],
          }),
          { status: 200 },
        );
      },
      logger: () => {},
    },
    async (baseUrl) => {
      const unauthorized = await post(baseUrl, {
        question: "What should a useful OpenAI eval make visible?",
      });
      assert.equal(unauthorized.status, 401);
      assert.equal(calls, 0);

      const authorized = await post(
        baseUrl,
        { question: "What should a useful OpenAI eval make visible?" },
        { authorization: "Bearer private-token" },
      );
      const body = await authorized.json();
      assert.equal(authorized.status, 200);
      assert.equal(body.execution.provider_call, true);
      assert.equal(body.citations[0].source_id, "openai-evals");
      assert.equal(calls, 1);
    },
  );
});

test("invalid provider citations fail closed", async () => {
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        accessToken: "private-token",
        liveTrialAuthorized: true,
      }),
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  route: "answer",
                  answer: "An uncited answer.",
                  citation_source_ids: ["invented-source"],
                  human_review: "recommended",
                }),
              },
            ],
          }),
          { status: 200 },
        ),
      logger: () => {},
    },
    async (baseUrl) => {
      const response = await post(
        baseUrl,
        { question: "What should a useful OpenAI eval make visible?" },
        { authorization: "Bearer private-token" },
      );
      assert.equal(response.status, 502);
      assert.equal((await response.json()).error, "provider_request_failed");
    },
  );
});

test("monthly budget reservation blocks the next live request", async () => {
  let calls = 0;
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        accessToken: "private-token",
        liveTrialAuthorized: true,
        monthlyBudgetCents: 25,
        requestReserveCents: 25,
      }),
      fetchImpl: async () => {
        calls += 1;
        return new Response(
          JSON.stringify({
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  route: "answer",
                  answer: "A bounded answer.",
                  citation_source_ids: ["openai-evals"],
                  human_review: "recommended",
                }),
              },
            ],
          }),
          { status: 200 },
        );
      },
      logger: () => {},
    },
    async (baseUrl) => {
      const headers = { authorization: "Bearer private-token" };
      const first = await post(
        baseUrl,
        { question: "What should a useful OpenAI eval make visible?" },
        headers,
      );
      const second = await post(
        baseUrl,
        { question: "What should a useful OpenAI eval make visible?" },
        headers,
      );
      assert.equal(first.status, 200);
      assert.equal(second.status, 429);
      assert.equal(calls, 1);
    },
  );
});

test("budget reservation failures fail closed instead of hanging the request", async () => {
  let providerCalls = 0;
  const logs = [];
  await withServer(
    {
      config: config({
        mode: "live",
        provider: "anthropic",
        model: "test-model",
        apiKey: "test-key",
        accessToken: "private-token",
        liveTrialAuthorized: true,
        budgetLedgerTableName: "budget-table",
      }),
      budgetDependencies: {
        updateItem: async () => {
          const error = new Error("access denied");
          error.name = "AccessDeniedException";
          throw error;
        },
      },
      fetchImpl: async () => {
        providerCalls += 1;
        throw new Error("provider_must_not_be_called");
      },
      logger: (line) => logs.push(JSON.parse(line)),
    },
    async (baseUrl) => {
      const response = await post(
        baseUrl,
        { question: "What is an AWS IAM policy?" },
        { authorization: "Bearer private-token" },
      );
      const body = await response.json();
      assert.equal(response.status, 503);
      assert.equal(body.error, "budget_reservation_failed");
      assert.equal(typeof body.request_id, "string");
      assert.equal(providerCalls, 0);
      assert.equal(
        logs.some(
          (event) =>
            event.phase === "budget_reservation" &&
            event.error_category === "accessdeniedexception",
        ),
        true,
      );
    },
  );
});

test("telemetry excludes the raw question", async () => {
  const logs = [];
  const question = "private question that must not enter logs";
  await withServer(
    { config: config(), logger: (line) => logs.push(line) },
    async (baseUrl) => {
      await post(baseUrl, { question });
      assert.ok(logs.length > 0);
      assert.equal(logs.some((line) => line.includes(question)), false);
    },
  );
});
