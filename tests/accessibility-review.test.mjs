import assert from "node:assert/strict";
import test from "node:test";

import {
  ACCESSIBILITY_REVIEW_CHECKS,
  accessibilityReviewIsBlocked,
  createAccessibilityReview,
} from "../agent/accessibility-review.js";

test("accessibility review includes every required interaction check", () => {
  assert.deepEqual(
    ACCESSIBILITY_REVIEW_CHECKS.map((check) => check.check_id),
    [
      "keyboard_navigation",
      "focus_order",
      "screen_reader_labels",
      "voice_control_names",
      "pacing_and_recovery",
      "alternative_input",
    ],
  );
  assert.ok(
    ACCESSIBILITY_REVIEW_CHECKS.every(
      (check) => check.method === "manual" && check.pass_criteria,
    ),
  );
});

test("missing or failed checks block the review", () => {
  const missing = createAccessibilityReview();
  assert.equal(missing.status, "blocked");
  assert.equal(accessibilityReviewIsBlocked(missing), true);

  const failed = createAccessibilityReview({
    keyboard_navigation: {
      status: "fail",
      evidence: "Focus skipped the scenario control.",
    },
  });
  assert.equal(failed.status, "blocked");
  assert.equal(accessibilityReviewIsBlocked(failed), true);
});

test("all passing checks produce review-ready metadata without authorizing release", () => {
  const results = Object.fromEntries(
    ACCESSIBILITY_REVIEW_CHECKS.map((check) => [
      check.check_id,
      {
        status: "pass",
        evidence: `synthetic-evidence-${check.check_id}`,
      },
    ]),
  );
  const review = createAccessibilityReview(results);

  assert.equal(review.status, "ready_for_human_review");
  assert.equal(review.release_authorized, false);
  assert.equal(review.participant_testing_required, true);
  assert.equal(accessibilityReviewIsBlocked(review), false);
});

test("review rejects unknown checks and unsupported statuses", () => {
  assert.throws(
    () =>
      createAccessibilityReview({
        unexpected_check: { status: "pass" },
      }),
    /Unknown accessibility checks/,
  );

  assert.throws(
    () =>
      createAccessibilityReview({
        keyboard_navigation: { status: "approved" },
      }),
    /unsupported accessibility status/,
  );
});
