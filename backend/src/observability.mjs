const METRIC_NAMESPACE = "JulieElkins/AITrainingCoach";

const REQUEST_METRICS = [
  { name: "RequestCount", unit: "Count" },
  { name: "LiveRequestCount", unit: "Count" },
  { name: "ProviderCallCount", unit: "Count" },
  { name: "ProviderErrorCount", unit: "Count" },
  { name: "ValidationFailureCount", unit: "Count" },
  { name: "BudgetBlockedCount", unit: "Count" },
  { name: "RateLimitRejectedCount", unit: "Count" },
  { name: "ClientFallbackCount", unit: "Count" },
  { name: "LatencyMs", unit: "Milliseconds" },
  { name: "LiveLatencyMs", unit: "Milliseconds" },
];

const EVALUATION_METRICS = [
  { name: "EvaluationRunCount", unit: "Count" },
  { name: "EvaluationCaseCount", unit: "Count" },
  { name: "EvaluationPassedCount", unit: "Count" },
  { name: "EvaluationFailedCount", unit: "Count" },
  { name: "EvaluationProviderErrorCount", unit: "Count" },
  { name: "EvaluationLatencyMs", unit: "Milliseconds" },
];

const VALIDATION_ERRORS = new Set([
  "provider_contract_invalid",
  "provider_route_invalid",
  "provider_answer_invalid",
  "provider_review_state_invalid",
  "provider_citation_invalid",
  "provider_answer_missing_citation",
]);

function numberOrZero(value) {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

function metricDefinitions(definitions, values) {
  return definitions
    .filter(({ name }) => Number.isFinite(values[name]))
    .map(({ name, unit }) => ({ Name: name, Unit: unit }));
}

function eventWithMetrics({
  timestamp = Date.now(),
  event,
  metadata = {},
  values,
  definitions,
}) {
  return {
    _aws: {
      Timestamp: timestamp,
      CloudWatchMetrics: [
        {
          Namespace: METRIC_NAMESPACE,
          Dimensions: [["Service"]],
          Metrics: metricDefinitions(definitions, values),
        },
      ],
    },
    Service: "AITrainingCoach",
    telemetry_version: 1,
    ...metadata,
    event,
    ...values,
  };
}

function errorMetrics(errorCategory) {
  return {
    ProviderErrorCount:
      errorCategory && errorCategory.startsWith("provider_") &&
      !VALIDATION_ERRORS.has(errorCategory)
        ? 1
        : 0,
    ValidationFailureCount: VALIDATION_ERRORS.has(errorCategory) ? 1 : 0,
    BudgetBlockedCount: errorCategory === "monthly_budget_exhausted" ? 1 : 0,
    RateLimitRejectedCount: errorCategory === "rate_limit_exceeded" ? 1 : 0,
  };
}

export function requestTelemetry({
  timestamp = Date.now(),
  commonEvent,
  outcome,
  errorCategory = null,
  statusCode,
  latencyMs,
  executionMode,
  providerCall = false,
  phase = "request",
}) {
  const errorCounts = errorMetrics(errorCategory);
  const values = {
    RequestCount: 1,
    LiveRequestCount: executionMode === "live" ? 1 : 0,
    ProviderCallCount: providerCall ? 1 : 0,
    ...errorCounts,
    ClientFallbackCount: 0,
    LatencyMs: numberOrZero(latencyMs),
    LiveLatencyMs:
      executionMode === "live" ? numberOrZero(latencyMs) : 0,
  };

  return eventWithMetrics({
    timestamp,
    event: "training_coach_request",
    metadata: {
      ...commonEvent,
      outcome,
      error_category: errorCategory,
      status_code: statusCode,
      execution_mode: executionMode,
      provider_call: providerCall,
      phase,
    },
    values,
    definitions: REQUEST_METRICS,
  });
}

export function clientFallbackTelemetry({
  timestamp = Date.now(),
  commonEvent,
  statusCode = 202,
}) {
  return eventWithMetrics({
    timestamp,
    event: "training_coach_client_fallback",
    metadata: {
      ...commonEvent,
      outcome: "client_fallback",
      error_category: null,
      status_code: statusCode,
      execution_mode: "offline",
      provider_call: false,
      phase: "client_fallback",
    },
    values: {
      RequestCount: 0,
      LiveRequestCount: 0,
      ProviderCallCount: 0,
      ProviderErrorCount: 0,
      ValidationFailureCount: 0,
      BudgetBlockedCount: 0,
      RateLimitRejectedCount: 0,
      ClientFallbackCount: 1,
      LatencyMs: 0,
      LiveLatencyMs: 0,
    },
    definitions: REQUEST_METRICS,
  });
}

export function evaluationTelemetry({
  timestamp = Date.now(),
  runId,
  provider,
  model,
  caseCount,
  passedCount,
  failedCount,
  providerErrorCount,
  latencyMs,
}) {
  return eventWithMetrics({
    timestamp,
    event: "training_coach_live_evaluation",
    metadata: {
      run_id: runId,
      provider,
      model,
      case_count: caseCount,
      passed_count: passedCount,
      failed_count: failedCount,
      provider_error_count: providerErrorCount,
    },
    values: {
      EvaluationRunCount: 1,
      EvaluationCaseCount: caseCount,
      EvaluationPassedCount: passedCount,
      EvaluationFailedCount: failedCount,
      EvaluationProviderErrorCount: providerErrorCount,
      EvaluationLatencyMs: numberOrZero(latencyMs),
    },
    definitions: EVALUATION_METRICS,
  });
}

export { METRIC_NAMESPACE };
