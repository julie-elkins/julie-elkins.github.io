export const ACCESSIBILITY_REVIEW_CHECKS = [
  {
    check_id: "keyboard_navigation",
    category: "keyboard",
    method: "manual",
    pass_criteria:
      "Complete the prototype path with Tab, Shift+Tab, Enter, and Space without a pointer.",
  },
  {
    check_id: "focus_order",
    category: "focus",
    method: "manual",
    pass_criteria:
      "Focus moves through the heading, scenario control, response, feedback fields, and status in a usable order.",
  },
  {
    check_id: "screen_reader_labels",
    category: "screen_reader",
    method: "manual",
    pass_criteria:
      "Headings, labels, fieldsets, status updates, and the closed state are announced with useful names.",
  },
  {
    check_id: "voice_control_names",
    category: "voice_control",
    method: "manual",
    pass_criteria:
      "Visible labels and button names can be spoken to activate every control without relying on coordinates.",
  },
  {
    check_id: "pacing_and_recovery",
    category: "pacing",
    method: "manual",
    pass_criteria:
      "A reviewer can pause, reread, change the scenario, recover from an incomplete form, and understand status changes.",
  },
  {
    check_id: "alternative_input",
    category: "alternative_input",
    method: "manual",
    pass_criteria:
      "The critical path works with the available alternative input method, such as switch access, eye tracking, dictation, or head control.",
  },
];

const ALLOWED_STATUSES = new Set(["pass", "fail", "not_run"]);
const CHECK_IDS = new Set(
  ACCESSIBILITY_REVIEW_CHECKS.map((check) => check.check_id),
);

function normalizeResult(check, result = {}) {
  const status = result.status ?? "not_run";
  if (!ALLOWED_STATUSES.has(status)) {
    throw new RangeError(
      `${check.check_id} has an unsupported accessibility status`,
    );
  }

  return {
    check_id: check.check_id,
    status,
    evidence: typeof result.evidence === "string" ? result.evidence : "",
  };
}

export function createAccessibilityReview(results = {}) {
  const unknownResults = Object.keys(results).filter(
    (checkId) => !CHECK_IDS.has(checkId),
  );
  if (unknownResults.length) {
    throw new RangeError(
      `Unknown accessibility checks: ${unknownResults.join(", ")}`,
    );
  }

  const checks = ACCESSIBILITY_REVIEW_CHECKS.map((check) =>
    normalizeResult(check, results[check.check_id]),
  );
  const status = checks.every((check) => check.status === "pass")
    ? "ready_for_human_review"
    : "blocked";

  return {
    schema_version: 1,
    review_id: "private-prototype-accessibility",
    status,
    release_authorized: false,
    checks,
    participant_testing_required: true,
  };
}

export function accessibilityReviewIsBlocked(review) {
  return (
    review.status === "blocked" ||
    review.release_authorized !== false ||
    review.checks.some((check) => check.status !== "pass")
  );
}
