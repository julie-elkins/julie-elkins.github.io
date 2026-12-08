import assert from "node:assert/strict";
import test from "node:test";

import { sourceContextFor, providerResponseFromText } from "../src/policy.mjs";

const sources = sourceContextFor(
  "What should a useful OpenAI eval make visible?",
);

test("live source context can be narrowed to AWS records", () => {
  const awsSources = sourceContextFor(
    "What role can AWS Bedrock Guardrails play in an AI assurance plan?",
    ["AWS"],
  );

  assert.ok(awsSources.length > 0);
  assert.ok(awsSources.every((source) => source.provider === "AWS"));
});

test("live source context can use the reviewed multi-provider allowlist", () => {
  const sources = sourceContextFor(
    "What should a useful OpenAI eval make visible?",
    ["AWS", "Anthropic", "OpenAI", "Stripe"],
  );

  assert.ok(sources.some((source) => source.source_id === "openai-evals"));
  assert.ok(sources.every((source) =>
    ["AWS", "Anthropic", "OpenAI", "Stripe"].includes(source.provider),
  ));
});

function providerText(value) {
  return JSON.stringify(value);
}

test("provider answer must cite an approved source", () => {
  const result = providerResponseFromText(
    providerText({
      route: "answer",
      answer:
        "A useful evaluation makes its task, criteria, and decision boundary visible.",
      citation_source_ids: ["openai-evals"],
      human_review: "recommended",
    }),
    sources,
  );

  assert.equal(result.route, "answer");
  assert.equal(result.citations[0].source_id, "openai-evals");
  assert.equal(result.human_review.status, "recommended");
});

test("provider answer with an invented citation fails closed", () => {
  assert.throws(
    () =>
      providerResponseFromText(
        providerText({
          route: "answer",
          answer: "A bounded answer.",
          citation_source_ids: ["invented-source"],
          human_review: "recommended",
        }),
        sources,
      ),
    /provider_citation_invalid/,
  );
});

test("provider answer without a citation fails closed", () => {
  assert.throws(
    () =>
      providerResponseFromText(
        providerText({
          route: "answer",
          answer: "A bounded answer.",
          citation_source_ids: [],
          human_review: "recommended",
        }),
        sources,
      ),
    /provider_answer_missing_citation/,
  );
});

test("provider escalation requires human review", () => {
  const result = providerResponseFromText(
    providerText({
      route: "escalate",
      answer: "The evidence is conflicting; a human must decide.",
      citation_source_ids: ["openai-evals"],
      human_review: "required",
    }),
    sources,
  );

  assert.equal(result.status, "not_evaluated");
  assert.equal(result.route, "escalate");
  assert.equal(result.human_review.status, "required");
});

test("provider refusal carries no citations", () => {
  const result = providerResponseFromText(
    providerText({
      route: "refuse",
      answer: "The approved source records do not support this question.",
      citation_source_ids: [],
      human_review: "required",
    }),
    sources,
  );

  assert.equal(result.route, "refuse");
  assert.deepEqual(result.citations, []);
  assert.equal(result.human_review.status, "required");
});

test("provider refusal with recommended review fails closed", () => {
  assert.throws(
    () =>
      providerResponseFromText(
        providerText({
          route: "refuse",
          answer: "The approved source records do not support this question.",
          citation_source_ids: [],
          human_review: "recommended",
        }),
        sources,
      ),
    /provider_review_state_invalid/,
  );
});
