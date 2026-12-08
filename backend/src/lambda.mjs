import { EventEmitter } from "node:events";

import { readConfig } from "./config.mjs";
import { runNetworkDiagnostic } from "./network-diagnostic.mjs";
import { createCoachServer } from "./server.mjs";

const server = createCoachServer();

function headerMap(headers = {}) {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [
      name.toLowerCase(),
      Array.isArray(value) ? value.join(",") : String(value),
    ]),
  );
}

function requestFromEvent(event) {
  const request = new EventEmitter();
  const http = event.requestContext?.http ?? {};
  const query = event.rawQueryString ? `?${event.rawQueryString}` : "";

  request.method = http.method ?? event.httpMethod ?? "GET";
  request.url = `${event.rawPath ?? event.path ?? "/"}${query}`;
  request.headers = headerMap(event.headers);
  request.socket = {
    remoteAddress: http.sourceIp ?? "unknown",
  };
  request.gatewayAuthorized = Boolean(
    event.requestContext?.authorizer?.jwt?.claims?.sub,
  );

  return request;
}

function bodyBufferFromEvent(event) {
  if (!event.body) {
    return Buffer.alloc(0);
  }
  return event.isBase64Encoded
    ? Buffer.from(event.body, "base64")
    : Buffer.from(event.body, "utf8");
}

export async function networkDiagnosticResponse({
  enabled,
  region,
  diagnosticImpl = runNetworkDiagnostic,
} = {}) {
  if (!enabled) {
    return {
      statusCode: 403,
      body: JSON.stringify({ error: "network_diagnostic_disabled" }),
    };
  }

  const result = await diagnosticImpl({ region });
  return {
    statusCode: result.ok ? 200 : 502,
    body: JSON.stringify({
      diagnostic: "bedrock_private_transport",
      ...result,
    }),
  };
}

export async function handler(event) {
  if (event?.action === "network_diagnostic") {
    const config = readConfig();
    const startedAt = Date.now();
    const response = await networkDiagnosticResponse({
      enabled: config.networkDiagnosticEnabled,
      region: config.region,
    });
    console.log(
      JSON.stringify({
        event: "training_coach_network_diagnostic",
        outcome: response.statusCode === 200 ? "passed" : "failed",
        status_code: response.statusCode,
        latency_ms: Date.now() - startedAt,
        result: JSON.parse(response.body),
      }),
    );
    return response;
  }

  const request = requestFromEvent(event);
  const body = bodyBufferFromEvent(event);

  return new Promise((resolve) => {
    const response = {
      statusCode: 200,
      headers: {},
      writeHead(statusCode, headers) {
        response.statusCode = statusCode;
        response.headers = headers;
      },
      end(payload = "") {
        resolve({
          statusCode: response.statusCode,
          headers: response.headers,
          body: String(payload),
          isBase64Encoded: false,
        });
      },
    };

    server.emit("request", request, response);
    queueMicrotask(() => {
      if (body.length > 0) {
        request.emit("data", body);
      }
      request.emit("end");
    });
  });
}
