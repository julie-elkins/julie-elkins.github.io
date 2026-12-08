import assert from "node:assert/strict";
import test from "node:test";

import {
  analyticsPolicy,
  trackLearningEvent,
} from "../agent/learning-analytics.js";

test("analytics policy is bounded and capped", () => {
  assert.equal(analyticsPolicy.provider, "plausible");
  assert.equal(analyticsPolicy.monthly_spend_cap_usd, 25);
  assert.equal(analyticsPolicy.cookies, false);
  assert.equal(analyticsPolicy.persistent_identifiers, false);
  assert.equal(analyticsPolicy.raw_event_storage, false);
  assert.ok(analyticsPolicy.excluded_inputs.includes("free_text"));
  assert.ok(analyticsPolicy.excluded_inputs.includes("planning_constraint_values"));
  assert.ok(analyticsPolicy.excluded_inputs.includes("personal_identifiers"));
});

test("approved events forward only approved properties", () => {
  const calls = [];
  const previousWindow = globalThis.window;
  globalThis.window = {
    plausible(...args) {
      calls.push(args);
    },
  };

  try {
    assert.equal(
      trackLearningEvent("Learning Guide: Path Generated", {
        focus_area: "ai_evaluation",
        path_count: 3,
      }),
      true,
    );
    assert.deepEqual(calls, [
      [
        "Learning Guide: Path Generated",
        { props: { focus_area: "ai_evaluation", path_count: "3" } },
      ],
    ]);
  } finally {
    globalThis.window = previousWindow;
  }
});

test("unsupported analytics data is rejected", () => {
  assert.throws(
    () =>
      trackLearningEvent("Learning Guide: Focus Selected", {
        focus_area: "ai_evaluation",
        constraint_values: "screen-reader-friendly",
      }),
    /analytics properties not allowed/,
  );
  assert.throws(
    () =>
      trackLearningEvent("Learning Guide: Feedback", {
        signal: "medical_details",
      }),
    /analytics property value not allowed/,
  );
});
