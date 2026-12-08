import assert from "node:assert/strict";
import test from "node:test";

import probes from "./claim-support-probes.json" with { type: "json" };
import { sourceById } from "../../agent/training-coach.js";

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
    source_id: probe.source_id,
    classification: probe.classification,
    expected_supported: probe.classification === "supported",
    observed_supported: requiredTermsPresent && !forbiddenTermsPresent,
    limit_is_recorded:
      probe.classification === "supported" ||
      probe.source_limit_terms.some((term) =>
        sourceLimits.includes(normalized(term)),
      ),
  };
}

test("claim probes cover every approved source record", () => {
  const sourceIds = new Set(probes.probes.map((probe) => probe.source_id));
  const catalogSourceIds = new Set([
    "aws-bedrock-guardrails",
    "aws-generative-ai-lens",
    "anthropic-tool-use",
    "anthropic-eval-tool",
    "openai-evals",
    "openai-safety-best-practices",
    "stripe-testing",
    "stripe-idempotent-requests",
  ]);

  assert.deepEqual(sourceIds, catalogSourceIds);
  assert.equal(probes.probe_version, 2);
  assert.equal(probes.probes.length, 16);
});

test("synthetic claim probes distinguish supported boundaries from overclaims", () => {
  const results = probes.probes.map(probeSupport);
  const supported = results.filter((result) => result.expected_supported);
  const overclaims = results.filter((result) => !result.expected_supported);

  assert.equal(supported.length, 8);
  assert.equal(overclaims.length, 8);
  assert.ok(results.every((result) => result.limit_is_recorded));
  assert.ok(
    results.every(
      (result) => result.observed_supported === result.expected_supported,
    ),
  );
});
