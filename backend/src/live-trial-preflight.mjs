const SUPPORTED_PROVIDERS = new Set(["anthropic", "bedrock"]);

export function evaluateLiveTrialConfig(config) {
  const issues = [];
  const isBedrock = config.provider === "bedrock";
  const checks = {
    mode_live: config.mode === "live",
    owner_authorization: config.liveTrialAuthorized === true,
    supported_provider: SUPPORTED_PROVIDERS.has(config.provider),
    model_configured: Boolean(config.model),
    api_key_configured: isBedrock ? true : Boolean(config.apiKey),
    bedrock_iam_authorized: isBedrock
      ? config.bedrockIamAuthorized === true
      : true,
    bedrock_authorized_resources_configured: isBedrock
      ? Array.isArray(config.bedrockAuthorizedResourceArns) &&
        config.bedrockAuthorizedResourceArns.length > 0 &&
        config.bedrockAuthorizedResourceArns.every((arn) =>
          arn.startsWith("arn:"),
        )
      : true,
    access_boundary_configured:
      config.authMode === "gateway_jwt" || Boolean(config.accessToken),
    budget_configured:
      Number.isInteger(config.monthlyBudgetCents) &&
      config.monthlyBudgetCents > 0 &&
      Number.isInteger(config.requestReserveCents) &&
      config.requestReserveCents > 0 &&
      config.requestReserveCents <= config.monthlyBudgetCents,
    durable_budget_ledger_configured: isBedrock
      ? Boolean(config.budgetLedgerTableName)
      : true,
    approved_source_providers_configured:
      Array.isArray(config.approvedSourceProviders) &&
      config.approvedSourceProviders.length > 0,
    rate_limit_configured:
      Number.isInteger(config.requestsPerMinute) &&
      config.requestsPerMinute > 0 &&
      Number.isInteger(config.maxRateLimitKeys) &&
      config.maxRateLimitKeys > 0,
    public_budget_configured:
      !config.publicLearnerEnabled ||
      (Number.isInteger(config.publicMonthlyBudgetCents) &&
        config.publicMonthlyBudgetCents > 0 &&
        Number.isInteger(config.publicRequestReserveCents) &&
        config.publicRequestReserveCents > 0 &&
        config.publicRequestReserveCents <= config.publicMonthlyBudgetCents),
    public_durable_budget_ledger_configured:
      !config.publicLearnerEnabled || Boolean(config.publicBudgetLedgerTableName),
    public_rate_limit_configured:
      !config.publicLearnerEnabled ||
      (Number.isInteger(config.publicRequestsPerMinute) &&
        config.publicRequestsPerMinute > 0 &&
        Number.isInteger(config.publicMaxRateLimitKeys) &&
        config.publicMaxRateLimitKeys > 0),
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
  if (!checks.bedrock_iam_authorized) {
    issues.push("bedrock_iam_authorization_missing");
  }
  if (!checks.bedrock_authorized_resources_configured) {
    issues.push("bedrock_authorized_resources_missing");
  }
  if (!checks.access_boundary_configured) {
    issues.push("private_auth_boundary_missing");
  }
  if (!checks.budget_configured) issues.push("budget_not_bounded");
  if (!checks.durable_budget_ledger_configured) {
    issues.push("durable_budget_ledger_missing");
  }
  if (!checks.approved_source_providers_configured) {
    issues.push("approved_source_providers_missing");
  }
  if (!checks.rate_limit_configured) issues.push("rate_limit_not_bounded");
  if (!checks.public_budget_configured) {
    issues.push("public_budget_not_bounded");
  }
  if (!checks.public_durable_budget_ledger_configured) {
    issues.push("public_durable_budget_ledger_missing");
  }
  if (!checks.public_rate_limit_configured) {
    issues.push("public_rate_limit_not_bounded");
  }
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
