import assert from "node:assert/strict";
import test from "node:test";

import {
  clientFallbackTelemetry,
  evaluationTelemetry,
  requestTelemetry,
} from "../src/observability.mjs";

const commonEvent = {
  request_id: "request-1",
  endpoint: "/v1/public-training-coach",
  mode: "live",
  provider: "bedrock",
  audience: "public_learner",
};

test("request telemetry is CloudWatch-compatible and metadata-only", () => {
  const event = requestTelemetry({
    commonEvent,
    outcome: "live",
    statusCode: 200,
    latencyMs: 123,
    executionMode: "live",
    providerCall: true,
  });

  assert.equal(event._aws.CloudWatchMetrics[0].Namespace, "JulieElkins/AITrainingCoach");
  assert.equal(event.Service, "AITrainingCoach");
  assert.equal(event.RequestCount, 1);
  assert.equal(event.LiveRequestCount, 1);
  assert.equal(event.ProviderCallCount, 1);
  assert.equal(event.LiveLatencyMs, 123);
  assert.equal("question" in event, false);
  assert.equal("answer" in event, false);
  assert.equal("source_body" in event, false);
});

test("evaluation telemetry records aggregate evidence without case text", () => {
  const event = evaluationTelemetry({
    runId: "run-1",
    provider: "bedrock",
    model: "approved-model",
    caseCount: 13,
    passedCount: 12,
    failedCount: 1,
    providerErrorCount: 0,
    latencyMs: 2400,
  });

  assert.equal(event.EvaluationRunCount, 1);
  assert.equal(event.EvaluationCaseCount, 13);
  assert.equal(event.EvaluationFailedCount, 1);
  assert.equal(event.EvaluationLatencyMs, 2400);
  assert.equal("query" in event, false);
  assert.equal("response" in event, false);
  assert.equal("answer" in event, false);
});

test("client fallback telemetry emits only the bounded fallback signal", () => {
  const event = clientFallbackTelemetry({
    commonEvent,
    statusCode: 202,
  });

  assert.equal(event.event, "training_coach_client_fallback");
  assert.equal(event.ClientFallbackCount, 1);
  assert.equal(event.ProviderCallCount, 0);
  assert.equal(event.phase, "client_fallback");
  assert.equal("question" in event, false);
  assert.equal("answer" in event, false);
});
