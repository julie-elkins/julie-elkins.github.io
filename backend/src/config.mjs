function integerFromEnv(env, name, fallback, minimum = 0) {
  const value = Number.parseInt(env[name] ?? "", 10);
  return Number.isInteger(value) && value >= minimum ? value : fallback;
}

function booleanFromEnv(env, name, fallback = false) {
  if (!(name in env)) {
    return fallback;
  }
  return env[name] === "true" || env[name] === "1";
}

export function readConfig(env = process.env) {
  const mode = env.COACH_BACKEND_MODE ?? "offline";
  const provider = env.MODEL_PROVIDER ?? "none";
  const accessToken = env.COACH_ACCESS_TOKEN ?? "";
  const authMode = env.COACH_AUTH_MODE ?? "access_token";
  const approvedSourceProviders = (env.COACH_APPROVED_SOURCE_PROVIDERS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const bedrockAuthorizedResourceArns = (
    env.COACH_BEDROCK_AUTHORIZED_RESOURCE_ARNS ?? ""
  )
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .filter((value) => value !== "NONE");

  return {
    host: env.HOST ?? "127.0.0.1",
    port: integerFromEnv(env, "PORT", 8787, 1),
    region: env.AWS_REGION ?? "us-east-2",
    mode: mode === "live" ? "live" : "offline",
    provider,
    model: env.BEDROCK_MODEL_ID || env.ANTHROPIC_MODEL || "",
    bedrockAuthorizedResourceArns,
    approvedSourceProviders,
    apiKey: env.ANTHROPIC_API_KEY ?? "",
    accessToken,
    authMode,
    originVerifySecret: env.COACH_EDGE_ORIGIN_VERIFY_SECRET ?? "",
    bedrockIamAuthorized: booleanFromEnv(env, "COACH_BEDROCK_IAM_AUTHORIZED"),
    budgetLedgerTableName: env.COACH_BUDGET_LEDGER_TABLE_NAME ?? "",
    publicBudgetLedgerTableName:
      env.COACH_PUBLIC_BUDGET_LEDGER_TABLE_NAME ?? "",
    liveTrialAuthorized: booleanFromEnv(env, "COACH_LIVE_TRIAL_AUTHORIZED"),
    publicLearnerEnabled: booleanFromEnv(env, "COACH_PUBLIC_LEARNER_ENABLED"),
    killSwitch: booleanFromEnv(env, "COACH_KILL_SWITCH"),
    maxBodyBytes: integerFromEnv(env, "COACH_MAX_BODY_BYTES", 4096, 256),
    maxQuestionCharacters: integerFromEnv(
      env,
      "COACH_MAX_QUESTION_CHARACTERS",
      280,
      1,
    ),
    requestsPerMinute: integerFromEnv(
      env,
      "COACH_REQUESTS_PER_MINUTE",
      10,
      1,
    ),
    maxRateLimitKeys: integerFromEnv(
      env,
      "COACH_MAX_RATE_LIMIT_KEYS",
      1000,
      1,
    ),
    monthlyBudgetCents: integerFromEnv(
      env,
      "COACH_MONTHLY_BUDGET_CENTS",
      500,
      1,
    ),
    requestReserveCents: integerFromEnv(
      env,
      "COACH_REQUEST_RESERVE_CENTS",
      25,
      1,
    ),
    publicMonthlyBudgetCents: integerFromEnv(
      env,
      "COACH_PUBLIC_MONTHLY_BUDGET_CENTS",
      4000,
      1,
    ),
    publicRequestReserveCents: integerFromEnv(
      env,
      "COACH_PUBLIC_REQUEST_RESERVE_CENTS",
      25,
      1,
    ),
    publicRequestsPerMinute: integerFromEnv(
      env,
      "COACH_PUBLIC_REQUESTS_PER_MINUTE",
      2,
      1,
    ),
    publicTelemetryRequestsPerMinute: integerFromEnv(
      env,
      "COACH_PUBLIC_TELEMETRY_REQUESTS_PER_MINUTE",
      10,
      1,
    ),
    publicMaxRateLimitKeys: integerFromEnv(
      env,
      "COACH_PUBLIC_MAX_RATE_LIMIT_KEYS",
      5000,
      1,
    ),
    publicTelemetryMaxRateLimitKeys: integerFromEnv(
      env,
      "COACH_PUBLIC_TELEMETRY_MAX_RATE_LIMIT_KEYS",
      5000,
      1,
    ),
    providerTimeoutMs: integerFromEnv(
      env,
      "COACH_PROVIDER_TIMEOUT_MS",
      8000,
      100,
    ),
    providerConnectionTimeoutMs: integerFromEnv(
      env,
      "COACH_PROVIDER_CONNECTION_TIMEOUT_MS",
      3000,
      100,
    ),
    networkDiagnosticEnabled: booleanFromEnv(
      env,
      "COACH_NETWORK_DIAGNOSTIC_ENABLED",
    ),
  };
}

export function publicConfig(config) {
  const providerCredentialsConfigured =
    config.mode === "live" &&
    config.liveTrialAuthorized &&
    Boolean(config.model) &&
    (config.provider === "bedrock"
      ? config.bedrockIamAuthorized
      : Boolean(config.apiKey));

  return {
    mode: config.mode,
    provider: config.mode === "live" ? config.provider : "none",
    live_trial_authorized:
      config.mode === "live" && config.liveTrialAuthorized,
    kill_switch: config.killSwitch,
    provider_credentials_configured: providerCredentialsConfigured,
    public_learner_enabled: config.publicLearnerEnabled,
  };
}
