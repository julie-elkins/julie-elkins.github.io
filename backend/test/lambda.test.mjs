import test from "node:test";
import assert from "node:assert/strict";

import { handler, networkDiagnosticResponse } from "../src/lambda.mjs";

test("Lambda adapter serves the protected health route in offline mode", async () => {
  const result = await handler({
    rawPath: "/healthz",
    requestContext: {
      http: {
        method: "GET",
        sourceIp: "203.0.113.10",
      },
    },
    headers: {},
  });

  assert.equal(result.statusCode, 200);
  assert.equal(JSON.parse(result.body).execution, undefined);
  assert.equal(JSON.parse(result.body).mode, "offline");
});

test("Lambda adapter forwards a bounded coach request", async () => {
  const result = await handler({
    rawPath: "/v1/training-coach",
    requestContext: {
      http: {
        method: "POST",
        sourceIp: "203.0.113.11",
      },
    },
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      question: "What should a useful OpenAI eval make visible?",
    }),
  });

  const payload = JSON.parse(result.body);
  assert.equal(result.statusCode, 200);
  assert.equal(payload.execution.mode, "offline");
  assert.equal(payload.execution.provider_call, false);
});

test("network diagnostic stays disabled unless explicitly enabled", async () => {
  const result = await networkDiagnosticResponse({
    enabled: false,
    region: "us-east-2",
    diagnosticImpl: async () => {
      throw new Error("must_not_run");
    },
  });

  assert.equal(result.statusCode, 403);
  assert.equal(JSON.parse(result.body).error, "network_diagnostic_disabled");
});

test("enabled network diagnostic returns only safe transport evidence", async () => {
  const result = await networkDiagnosticResponse({
    enabled: true,
    region: "us-east-2",
    diagnosticImpl: async () => ({
      ok: true,
      dns_addresses: 1,
      tls: "connected",
    }),
  });

  assert.equal(result.statusCode, 200);
  assert.deepEqual(JSON.parse(result.body), {
    diagnostic: "bedrock_private_transport",
    ok: true,
    dns_addresses: 1,
    tls: "connected",
  });
});
