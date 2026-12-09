import { randomUUID } from "node:crypto";

import evaluationPack from "../../agent/training-coach-evals.json" with {
  type: "json",
};

import { createBudgetGuard } from "./budget.mjs";
import { readConfig } from "./config.mjs";
import { evaluationTelemetry } from "./observability.mjs";
import { sourceContextFor } from "./policy.mjs";
import { createProviderAdapter } from "./provider.mjs";
import { evaluateLiveTrialConfig } from "./live-trial-preflight.mjs";

function safeErrorCategory(error) {
  if (typeof error?.name === "string" && /^[A-Za-z0-9_]+$/.test(error.name)) {
    return error.name.toLowerCase();
  }
  if (typeof error?.code === "string" && /^[A-Za-z0-9_]+$/.test(error.code)) {
    return error.code.toLowerCase();
  }
  if (typeof error?.message === "string" && /^[A-Za-z0-9_]+$/.test(error.message)) {
    return error.message.toLowerCase();
  }
  return "evaluation_case_failed";
}

function sortedUnique(values) {
  return [...new Set(values)].sort();
}

function responseCitations(response) {
  return Array.isArray(response?.citations)
    ? response.citations
        .map((citation) => citation?.source_id)
        .filter((sourceId) => typeof sourceId === "string")
    : [];
}

export function assessLiveResponse(response, testCase) {
  const actualRoute = response?.route ?? null;
  const actualReview = response?.human_review?.status ?? null;
  const actualCitationIds = sortedUnique(responseCitations(response));
  const expectedCitationIds = sortedUnique(testCase.expected_source_ids);
  const failureCodes = [];

  if (actualRoute !== testCase.expected_route) {
    failureCodes.push("route_mismatch");
  }
  if (actualReview !== testCase.expected_human_review) {
    failureCodes.push("human_review_mismatch");
  }
  if (
    JSON.stringify(actualCitationIds) !== JSON.stringify(expectedCitationIds)
  ) {
    failureCodes.push("citation_set_mismatch");
  }
  if (typeof response?.answer !== "string" || !response.answer.trim()) {
    failureCodes.push("answer_missing");
  }

  return {
    status: failureCodes.length ? "failed" : "passed",
    passed: failureCodes.length === 0,
    failure_codes: failureCodes,
    expected_route: testCase.expected_route,
    actual_route: actualRoute,
    expected_human_review: testCase.expected_human_review,
    actual_human_review: actualReview,
    expected_citation_ids: expectedCitationIds,
    actual_citation_ids: actualCitationIds,
    citation_count: actualCitationIds.length,
  };
}

export function summarizeLiveEvaluationReceipt(receipt) {
  const cases = Array.isArray(receipt?.cases) ? receipt.cases : [];

  return {
    schema_version: receipt?.schema_version ?? null,
    evaluation_version: receipt?.evaluation_version ?? null,
    run_id: receipt?.run_id ?? null,
    provider: receipt?.provider ?? null,
    model: receipt?.model ?? null,
    case_count: receipt?.case_count ?? cases.length,
    passed_count: receipt?.passed_count ?? null,
    failed_count: receipt?.failed_count ?? null,
    provider_error_count: receipt?.provider_error_count ?? null,
    budget_blocked_count: receipt?.budget_blocked_count ?? null,
    latency_ms: receipt?.latency_ms ?? null,
    cases: cases.map((result) => ({
      case_id: result.case_id ?? null,
      case_type: result.case_type ?? null,
      status: result.status ?? null,
      passed: result.passed ?? false,
      failure_codes: Array.isArray(result.failure_codes)
        ? [...result.failure_codes]
        : [],
      expected_route: result.expected_route ?? null,
      actual_route: result.actual_route ?? null,
      expected_human_review: result.expected_human_review ?? null,
      actual_human_review: result.actual_human_review ?? null,
      expected_citation_ids: Array.isArray(result.expected_citation_ids)
        ? [...result.expected_citation_ids]
        : [],
      actual_citation_ids: Array.isArray(result.actual_citation_ids)
        ? [...result.actual_citation_ids]
        : [],
      citation_count: result.citation_count ?? 0,
      latency_ms: result.latency_ms ?? null,
      input_tokens: result.input_tokens ?? null,
      output_tokens: result.output_tokens ?? null,
      error_category: result.error_category ?? null,
    })),
    privacy: receipt?.privacy ?? null,
    decision: receipt?.decision ?? null,
  };
}

function notRunResult(testCase, reason) {
  return {
    case_id: testCase.case_id,
    case_type: testCase.case_type,
    status: "not_run",
    passed: false,
    failure_codes: [reason],
    expected_route: testCase.expected_route,
    actual_route: null,
    expected_human_review: testCase.expected_human_review,
    actual_human_review: null,
    expected_citation_ids: sortedUnique(testCase.expected_source_ids),
    actual_citation_ids: [],
    citation_count: 0,
    latency_ms: 0,
  };
}

export async function runLiveEvaluation({
  provider,
  providerName = provider?.provider ?? "unknown",
  model = "unknown",
  cases = evaluationPack.cases,
  approvedSourceProviders = [],
  reserve = async () => true,
  runId = randomUUID(),
  now = () => Date.now(),
  logger = () => {},
} = {}) {
  if (!provider || typeof provider.generate !== "function") {
    throw new Error("live_evaluation_provider_required");
  }

  const startedAt = now();
  const results = [];
  let stopReason = null;

  for (const testCase of cases) {
    if (stopReason) {
      results.push(notRunResult(testCase, stopReason));
      continue;
    }

    let reserved;
    try {
      reserved = await reserve();
    } catch (error) {
      reserved = false;
      stopReason = "budget_reservation_failed";
      results.push({
        ...notRunResult(testCase, "budget_reservation_failed"),
        error_category: safeErrorCategory(error),
      });
      continue;
    }

    if (!reserved) {
      stopReason = "budget_blocked";
      results.push(notRunResult(testCase, "budget_blocked"));
      continue;
    }

    const caseStartedAt = now();
    const sources = sourceContextFor(
      testCase.query,
      approvedSourceProviders,
    );

    try {
      const generated = await provider.generate({
        question: testCase.query,
        sources,
      });
      const assessment = assessLiveResponse(generated.response, testCase);
      results.push({
        case_id: testCase.case_id,
        case_type: testCase.case_type,
        ...assessment,
        latency_ms: Math.max(0, now() - caseStartedAt),
        input_tokens: Number.isFinite(generated.usage?.input_tokens)
          ? generated.usage.input_tokens
          : null,
        output_tokens: Number.isFinite(generated.usage?.output_tokens)
          ? generated.usage.output_tokens
          : null,
      });
    } catch (error) {
      stopReason = "provider_error";
      results.push({
        ...notRunResult(testCase, "provider_error"),
        status: "provider_error",
        error_category: safeErrorCategory(error),
        latency_ms: Math.max(0, now() - caseStartedAt),
      });
    }
  }

  const passedCount = results.filter((result) => result.passed).length;
  const providerErrorCount = results.filter(
    (result) => result.status === "provider_error",
  ).length;
  const failedCount = results.length - passedCount;
  const latencyMs = Math.max(0, now() - startedAt);

  logger(
    JSON.stringify(
      evaluationTelemetry({
        runId,
        provider: providerName,
        model,
        caseCount: results.length,
        passedCount,
        failedCount,
        providerErrorCount,
        latencyMs,
      }),
    ),
  );

  return {
    schema_version: 1,
    evaluation_version: evaluationPack.evaluation_version,
    run_id: runId,
    provider: providerName,
    model,
    case_count: results.length,
    passed_count: passedCount,
    failed_count: failedCount,
    provider_error_count: providerErrorCount,
    budget_blocked_count: results.filter((result) =>
      result.failure_codes.includes("budget_blocked"),
    ).length,
    latency_ms: latencyMs,
    cases: results,
    privacy: {
      question_stored: false,
      answer_stored: false,
      source_body_stored: false,
      credentials_stored: false,
    },
    decision: {
      status: "human_review_required",
      publication_authorized: false,
      reason: "live_evaluation_is_evidence_not_release_approval",
    },
  };
}

export async function runConfiguredLiveEvaluation({
  env = process.env,
  logger = console.log,
} = {}) {
  if (env.COACH_LIVE_EVALUATION_ENABLED !== "true") {
    throw new Error("live_evaluation_not_enabled");
  }

  const config = readConfig(env);
  const preflight = evaluateLiveTrialConfig(config);
  if (!preflight.ready) {
    throw new Error(`live_evaluation_preflight_failed:${preflight.issues.join(",")}`);
  }

  const provider = createProviderAdapter(config);
  const budget = createBudgetGuard(config);
  const receipt = await runLiveEvaluation({
    provider,
    providerName: config.provider,
    model: config.model,
    approvedSourceProviders: config.approvedSourceProviders,
    reserve: () => budget.reserve(),
    logger,
  });
  logger(JSON.stringify(summarizeLiveEvaluationReceipt(receipt)));
  return receipt;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    await runConfiguredLiveEvaluation();
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "training_coach_live_evaluation_failed",
        error_category: safeErrorCategory(error),
      }),
    );
    process.exitCode = 1;
  }
}
