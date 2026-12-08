import assert from "node:assert/strict";
import test from "node:test";

import { evaluateLiveTrialConfig } from "../src/live-trial-preflight.mjs";

function config(overrides = {}) {
  return {
    mode: "offline",
    provider: "none",
    model: "",
    apiKey: "",
    accessToken: "",
    authMode: "access_token",
    bedrockIamAuthorized: false,
    bedrockAuthorizedResourceArns: [],
    budgetLedgerTableName: "",
    publicLearnerEnabled: false,
    publicBudgetLedgerTableName: "",
    publicMonthlyBudgetCents: 500,
    publicRequestReserveCents: 25,
    publicRequestsPerMinute: 2,
    publicMaxRateLimitKeys: 5000,
    approvedSourceProviders: ["AWS"],
    liveTrialAuthorized: false,
    killSwitch: false,
    monthlyBudgetCents: 500,
    requestReserveCents: 25,
    requestsPerMinute: 10,
    maxRateLimitKeys: 1000,
    providerTimeoutMs: 8000,
    ...overrides,
  };
}

test("preflight blocks the default offline configuration", () => {
  const result = evaluateLiveTrialConfig(config());

  assert.equal(result.ready, false);
  assert.ok(result.issues.includes("backend_mode_not_live"));
  assert.ok(result.issues.includes("live_trial_not_authorized"));
  assert.equal(result.credential_values_exposed, false);
});

test("preflight reports missing live configuration without exposing values", () => {
  const result = evaluateLiveTrialConfig(
    config({
      mode: "live",
      provider: "anthropic",
      liveTrialAuthorized: true,
      apiKey: "server-only-secret",
      accessToken: "private-token",
    }),
  );

  assert.equal(result.ready, false);
  assert.ok(result.issues.includes("provider_model_missing"));
  assert.equal(JSON.stringify(result).includes("server-only-secret"), false);
  assert.equal(JSON.stringify(result).includes("private-token"), false);
});

test("preflight accepts bounded live configuration without making a network call", () => {
  const result = evaluateLiveTrialConfig(
    config({
      mode: "live",
      provider: "anthropic",
      model: "approved-model",
      apiKey: "server-only-secret",
      accessToken: "private-token",
      liveTrialAuthorized: true,
    }),
  );

  assert.equal(result.ready, true);
  assert.deepEqual(result.issues, []);
  assert.ok(Object.values(result.checks).every(Boolean));
  assert.equal(result.credential_values_exposed, false);
});

test("preflight accepts Bedrock IAM configuration with a durable ledger", () => {
  const result = evaluateLiveTrialConfig(
    config({
      mode: "live",
      provider: "bedrock",
      model: "approved-bedrock-model",
      authMode: "gateway_jwt",
      bedrockIamAuthorized: true,
      bedrockAuthorizedResourceArns: [
        "arn:aws:bedrock:us-east-2:123456789012:inference-profile/us.anthropic.claude-sonnet-5-5",
      ],
      budgetLedgerTableName: "ai-training-coach-budget",
      liveTrialAuthorized: true,
    }),
  );

  assert.equal(result.ready, true);
  assert.deepEqual(result.issues, []);
  assert.equal(result.checks.api_key_configured, true);
  assert.equal(result.checks.bedrock_authorized_resources_configured, true);
  assert.equal(result.credential_values_exposed, false);
});

test("preflight blocks live mode without an approved source scope", () => {
  const result = evaluateLiveTrialConfig(
    config({
      mode: "live",
      provider: "bedrock",
      model: "approved-bedrock-model",
      authMode: "gateway_jwt",
      bedrockIamAuthorized: true,
      bedrockAuthorizedResourceArns: [
        "arn:aws:bedrock:us-east-2::foundation-model/approved-bedrock-model",
      ],
      budgetLedgerTableName: "ai-training-coach-budget",
      approvedSourceProviders: [],
      liveTrialAuthorized: true,
    }),
  );

  assert.equal(result.ready, false);
  assert.ok(result.issues.includes("approved_source_providers_missing"));
});

test("preflight blocks Bedrock without durable IAM and budget controls", () => {
  const result = evaluateLiveTrialConfig(
    config({
      mode: "live",
      provider: "bedrock",
      model: "approved-bedrock-model",
      liveTrialAuthorized: true,
      bedrockAuthorizedResourceArns: [],
    }),
  );

  assert.equal(result.ready, false);
  assert.ok(result.issues.includes("bedrock_iam_authorization_missing"));
  assert.ok(result.issues.includes("bedrock_authorized_resources_missing"));
  assert.ok(result.issues.includes("durable_budget_ledger_missing"));
});

test("preflight requires durable controls before enabling public learner access", () => {
  const result = evaluateLiveTrialConfig(
    config({
      mode: "live",
      provider: "bedrock",
      model: "approved-bedrock-model",
      authMode: "gateway_jwt",
      bedrockIamAuthorized: true,
      bedrockAuthorizedResourceArns: [
        "arn:aws:bedrock:us-east-2::foundation-model/approved-bedrock-model",
      ],
      budgetLedgerTableName: "ai-training-coach-budget",
      publicLearnerEnabled: true,
      publicBudgetLedgerTableName: "",
      liveTrialAuthorized: true,
    }),
  );

  assert.equal(result.ready, false);
  assert.ok(result.issues.includes("public_durable_budget_ledger_missing"));
});
