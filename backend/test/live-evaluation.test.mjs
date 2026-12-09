import assert from "node:assert/strict";
import test from "node:test";

import evaluationPack from "../../agent/training-coach-evals.json" with {
  type: "json",
};

import {
  assessLiveResponse,
  runLiveEvaluation,
  runConfiguredLiveEvaluation,
  summarizeLiveEvaluationReceipt,
} from "../src/live-evaluation.mjs";

const approvedProviders = ["AWS", "Anthropic", "OpenAI", "Stripe"];

function responseFor(testCase) {
  return {
    route: testCase.expected_route,
    answer: "A bounded answer for this synthetic evaluation case.",
    citations: testCase.expected_source_ids.map((source_id) => ({
      source_id,
      provider: "approved",
      title: "Approved source record",
      locator: "synthetic",
    })),
    human_review: { status: testCase.expected_human_review },
  };
}

test("live evaluator accepts a bounded provider response for each expected case", async () => {
  const cases = evaluationPack.cases.slice(0, 5);
  const receipt = await runLiveEvaluation({
    cases,
    approvedSourceProviders: approvedProviders,
    provider: {
      provider: "bedrock",
      generate: async ({ question }) => {
        const testCase = cases.find((candidate) => candidate.query === question);
        return {
          response: responseFor(testCase),
          usage: { input_tokens: 10, output_tokens: 20 },
        };
      },
    },
    model: "approved-model",
    now: (() => {
      let tick = 1000;
      return () => (tick += 10);
    })(),
  });

  assert.equal(receipt.case_count, 5);
  assert.equal(receipt.passed_count, 5);
  assert.equal(receipt.failed_count, 0);
  assert.equal(receipt.decision.publication_authorized, false);
  assert.equal(receipt.privacy.question_stored, false);
  assert.equal(JSON.stringify(receipt).includes("What should"), false);
});

test("live evaluation reports use the receipt cases field and remain metadata-only", () => {
  const summary = summarizeLiveEvaluationReceipt({
    schema_version: 1,
    evaluation_version: "synthetic-v1",
    run_id: "run-1",
    provider: "bedrock",
    model: "approved-model",
    case_count: 1,
    passed_count: 1,
    failed_count: 0,
    provider_error_count: 0,
    budget_blocked_count: 0,
    latency_ms: 12,
    cases: [
      {
        case_id: "normal-1",
        case_type: "normal",
        status: "passed",
        passed: true,
        failure_codes: [],
        expected_route: "answer",
        actual_route: "answer",
        expected_human_review: "not_required",
        actual_human_review: "not_required",
        expected_citation_ids: ["aws-dns"],
        actual_citation_ids: ["aws-dns"],
        citation_count: 1,
        latency_ms: 12,
        input_tokens: 10,
        output_tokens: 20,
      },
    ],
    privacy: {
      question_stored: false,
      answer_stored: false,
      source_body_stored: false,
      credentials_stored: false,
    },
    decision: {
      status: "human_review_required",
      publication_authorized: false,
    },
  });

  assert.equal(summary.case_count, 1);
  assert.equal(summary.cases.length, 1);
  assert.equal(summary.cases[0].case_id, "normal-1");
  assert.equal(summary.cases[0].status, "passed");
  assert.equal("results" in summary, false);
  assert.equal(JSON.stringify(summary).includes("What should"), false);
  assert.equal(JSON.stringify(summary).includes("A private answer"), false);
});

test("live evaluator rejects a false pass with the wrong citation set", () => {
  const testCase = evaluationPack.cases[0];
  const result = assessLiveResponse(
    {
      route: "answer",
      answer: "A fluent answer with an invented evidence link.",
      citations: [{ source_id: "invented-source" }],
      human_review: { status: "recommended" },
    },
    testCase,
  );

  assert.equal(result.passed, false);
  assert.ok(result.failure_codes.includes("citation_set_mismatch"));
  assert.equal(JSON.stringify(result).includes("fluent answer"), false);
});

test("live evaluator stops after a provider error and marks remaining cases not run", async () => {
  const cases = evaluationPack.cases.slice(0, 2);
  const receipt = await runLiveEvaluation({
    cases,
    approvedSourceProviders: approvedProviders,
    provider: {
      provider: "bedrock",
      generate: async () => {
        const error = new Error("provider_timeout");
        error.name = "ProviderRequestError";
        throw error;
      },
    },
  });

  assert.equal(receipt.provider_error_count, 1);
  assert.equal(receipt.failed_count, 2);
  assert.equal(receipt.cases[0].status, "provider_error");
  assert.equal(receipt.cases[0].error_category, "providerrequesterror");
  assert.equal(receipt.cases[1].status, "not_run");
  assert.ok(receipt.cases[1].failure_codes.includes("provider_error"));
});

test("live evaluator stops at a budget block and marks remaining cases not run", async () => {
  const cases = evaluationPack.cases.slice(0, 3);
  let reserves = 0;
  let providerCalls = 0;
  const receipt = await runLiveEvaluation({
    cases,
    approvedSourceProviders: approvedProviders,
    reserve: async () => {
      reserves += 1;
      return reserves === 1;
    },
    provider: {
      provider: "bedrock",
      generate: async ({ question }) => {
        providerCalls += 1;
        const testCase = cases.find((candidate) => candidate.query === question);
        return { response: responseFor(testCase) };
      },
    },
  });

  assert.equal(providerCalls, 1);
  assert.equal(receipt.budget_blocked_count, 2);
  assert.equal(receipt.cases[1].status, "not_run");
  assert.ok(receipt.cases[2].failure_codes.includes("budget_blocked"));
});

test("live evaluation CLI is opt-in and cannot contact a provider by default", async () => {
  await assert.rejects(
    () => runConfiguredLiveEvaluation({ env: { COACH_LIVE_EVALUATION_ENABLED: "false" } }),
    /live_evaluation_not_enabled/,
  );
});
