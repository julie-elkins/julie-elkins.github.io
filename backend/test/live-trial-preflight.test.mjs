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
