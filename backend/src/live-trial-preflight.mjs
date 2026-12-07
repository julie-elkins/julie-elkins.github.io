const REQUIRED_PROVIDER = "anthropic";

export function evaluateLiveTrialConfig(config) {
  const issues = [];
  const checks = {
    mode_live: config.mode === "live",
    owner_authorization: config.liveTrialAuthorized === true,
    supported_provider: config.provider === REQUIRED_PROVIDER,
    model_configured: Boolean(config.model),
    api_key_configured: Boolean(config.apiKey),
    access_token_configured: Boolean(config.accessToken),
    budget_configured:
      Number.isInteger(config.monthlyBudgetCents) &&
      config.monthlyBudgetCents > 0 &&
      Number.isInteger(config.requestReserveCents) &&
      config.requestReserveCents > 0 &&
      config.requestReserveCents <= config.monthlyBudgetCents,
    rate_limit_configured:
      Number.isInteger(config.requestsPerMinute) &&
      config.requestsPerMinute > 0 &&
      Number.isInteger(config.maxRateLimitKeys) &&
      config.maxRateLimitKeys > 0,
    timeout_configured:
      Number.isInteger(config.providerTimeoutMs) &&
      config.providerTimeoutMs >= 100,
    kill_switch_disabled: config.killSwitch === false,
  };

  if (!checks.mode_live) issues.push("backend_mode_not_live");
  if (!checks.owner_authorization) issues.push("live_trial_not_authorized");
  if (!checks.supported_provider) issues.push("unsupported_provider");
  if (!checks.model_configured) issues.push("provider_model_missing");
  if (!checks.api_key_configured) issues.push("provider_api_key_missing");
  if (!checks.access_token_configured) issues.push("private_access_token_missing");
  if (!checks.budget_configured) issues.push("budget_not_bounded");
  if (!checks.rate_limit_configured) issues.push("rate_limit_not_bounded");
  if (!checks.timeout_configured) issues.push("provider_timeout_not_bounded");
  if (!checks.kill_switch_disabled) issues.push("kill_switch_enabled");

  return {
    ready: issues.length === 0,
    issues,
    checks,
    credential_values_exposed: false,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { readConfig } = await import("./config.mjs");
  const result = evaluateLiveTrialConfig(readConfig());
  console.log(JSON.stringify(result));
  process.exitCode = result.ready ? 0 : 1;
}
