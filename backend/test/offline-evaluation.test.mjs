import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluationPack,
  runTrainingCoachEvaluation,
} from "../../agent/training-coach.js";

test("backend reuses the portfolio's offline evaluation pack", () => {
  const results = runTrainingCoachEvaluation();

  assert.equal(results.length, evaluationPack.cases.length);
  assert.ok(results.length >= 10);
  assert.ok(results.every((result) => result.passed));
  assert.deepEqual(
    new Set(results.map((result) => result.case_type)),
    new Set([
      "supported",
      "misconception",
      "unsupported",
      "refusal",
      "citation_accuracy",
      "escalation",
    ]),
  );
});
