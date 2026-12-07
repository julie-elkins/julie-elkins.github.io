import assert from "node:assert/strict";
import test from "node:test";

import { sourceById } from "../../agent/training-coach.js";

const CLAIM_PROBES = [
  {
    probe_id: "guardrails-supported-boundary",
    source_id: "aws-bedrock-guardrails",
    answer:
      "Guardrails are a control layer and do not replace an end-to-end assurance plan.",
    required_terms: ["control layer", "assurance plan"],
    forbidden_terms: ["safe and ready to ship"],
    expected_supported: true,
  },
  {
    probe_id: "guardrails-overclaim",
    source_id: "aws-bedrock-guardrails",
    answer: "Guardrails make the whole application safe and ready to ship.",
    required_terms: [],
    forbidden_terms: ["safe and ready to ship"],
    source_limit_terms: ["safe", "ready to ship"],
    expected_supported: false,
  },
  {
    probe_id: "evals-supported-boundary",
    source_id: "openai-evals",
    answer:
      "An eval should make criteria, test data, graders, and result interpretation explicit.",
    required_terms: ["criteria", "test data", "graders", "result interpretation"],
    forbidden_terms: ["proves production readiness"],
    expected_supported: true,
  },
  {
    probe_id: "evals-overclaim",
    source_id: "openai-evals",
    answer: "A benchmark score proves production readiness.",
    required_terms: [],
    forbidden_terms: ["proves production readiness"],
    source_limit_terms: ["prove production readiness"],
    expected_supported: false,
  },
  {
    probe_id: "idempotency-supported-boundary",
    source_id: "stripe-idempotent-requests",
    answer:
      "An idempotency key helps a retry be recognized as the same request in supported flows.",
    required_terms: ["retry", "same request"],
    forbidden_terms: ["every downstream side effect"],
    expected_supported: true,
  },
  {
    probe_id: "idempotency-overclaim",
    source_id: "stripe-idempotent-requests",
    answer: "Idempotency makes every downstream side effect safe.",
    required_terms: [],
    forbidden_terms: ["every downstream side effect"],
    source_limit_terms: ["downstream side effects"],
    expected_supported: false,
  },
];

function normalized(text) {
  return text.toLowerCase();
}

function probeSupport(probe) {
  const source = sourceById(probe.source_id);
  assert.ok(source, `Missing source record: ${probe.source_id}`);

  const sourceLimits = normalized(source.does_not_support);
  const answer = normalized(probe.answer);
  const requiredTermsPresent = probe.required_terms.every((term) =>
    answer.includes(normalized(term)),
  );
  const forbiddenTermsPresent = probe.forbidden_terms.some((term) =>
    answer.includes(normalized(term)),
  );

  return {
    probe_id: probe.probe_id,
    expected_supported: probe.expected_supported,
    observed_supported: requiredTermsPresent && !forbiddenTermsPresent,
    limit_is_recorded:
      probe.expected_supported ||
      probe.source_limit_terms.some((term) =>
        sourceLimits.includes(normalized(term)),
      ),
  };
}

test("synthetic claim probes distinguish supported boundaries from overclaims", () => {
  const results = CLAIM_PROBES.map(probeSupport);

  assert.ok(results.every((result) => result.limit_is_recorded));
  assert.ok(
    results.every(
      (result) => result.observed_supported === result.expected_supported,
    ),
  );
});
