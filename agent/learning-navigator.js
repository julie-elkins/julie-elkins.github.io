import catalog from "./learning-catalog.json" with { type: "json" };

const ALLOWED_INPUT_KEYS = new Set([
  "focus_area",
  "starting_level",
  "constraints",
]);

const STARTING_LEVELS = new Set([
  "not_specified",
  "new_to_topic",
  "some_experience",
  "ready_to_apply",
]);

const FOCUS_LABELS = Object.freeze({
  accessibility_testing: "Accessibility testing",
  agent_systems: "Agent systems",
  ai_evaluation: "AI evaluation",
  assurance: "Assurance",
  cloud_architecture: "Cloud architecture",
  tool_boundaries: "Tool boundaries",
  trainer_development: "Trainer development",
});

const REVIEW_STATUS_LABEL =
  "Site-curated material; human currency and suitability review is still required.";

function assertStructuredInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("learning input must be a structured object");
  }

  const unsupportedKeys = Object.keys(input).filter(
    (key) => !ALLOWED_INPUT_KEYS.has(key),
  );
  if (unsupportedKeys.length) {
    throw new RangeError(
      `unsupported learning input fields: ${unsupportedKeys.join(", ")}`,
    );
  }

  if (
    typeof input.focus_area !== "string" ||
    !Object.prototype.hasOwnProperty.call(FOCUS_LABELS, input.focus_area)
  ) {
    throw new RangeError("focus_area must be a supported catalog focus area");
  }

  const startingLevel = input.starting_level ?? "not_specified";
  if (!STARTING_LEVELS.has(startingLevel)) {
    throw new RangeError("starting_level is not supported");
  }

  const constraints = input.constraints ?? [];
  if (
    !Array.isArray(constraints) ||
    constraints.length > 5 ||
    constraints.some(
      (constraint) =>
        typeof constraint !== "string" || constraint.length > 80,
    )
  ) {
    throw new RangeError(
      "constraints must contain at most five short text values",
    );
  }

  return { startingLevel, constraints };
}

function learningPathEntries(focusArea, resourceCatalog) {
  return resourceCatalog.entries
    .filter((entry) => entry.focus_areas.includes(focusArea))
    .sort(
      (left, right) =>
        left.sequence_order - right.sequence_order ||
        left.title.localeCompare(right.title),
    );
}

function nextQuestions(startingLevel, constraints) {
  const questions = [
    "Which first step can you complete before choosing a larger project?",
    "What evidence will show that the learning goal was met?",
  ];
  if (startingLevel === "not_specified") {
    questions.unshift("What experience should the first material assume?");
  }
  if (!constraints.length) {
    questions.push("Which format or pacing support would make this path usable?");
  }
  return questions;
}

export function buildLearningPath(input, { resourceCatalog = catalog } = {}) {
  const { startingLevel, constraints } = assertStructuredInput(input);
  const entries = learningPathEntries(input.focus_area, resourceCatalog);
  if (!entries.length) {
    throw new RangeError("focus_area has no catalog entries");
  }

  const focusLabel = FOCUS_LABELS[input.focus_area];
  return {
    status: "completed",
    route: {
      primary: "learning",
      selected: ["learning", input.focus_area],
    },
    what_was_heard: {
      summary: `Structured learning path requested for ${focusLabel}.`,
      goals: [`synthetic-goal-${input.focus_area}`],
      constraints,
    },
    possible_paths: entries.map((entry) => ({
      path_id: entry.resource_id,
      label: entry.title,
      first_step: entry.use_when,
      learning_outcome: entry.learning_outcome,
      prerequisites: entry.prerequisites,
      practical_artifact: entry.practical_artifact,
      accessibility_notes: entry.accessibility_notes,
      fit: "worth_exploring",
      sequence_order: entry.sequence_order,
      review_status: entry.review_status,
    })),
    next_questions: nextQuestions(startingLevel, constraints),
    professional_follow_up: {
      recommended: false,
      domains: ["none"],
      questions_to_bring: [],
    },
    resources: entries.map((entry) => ({
      resource_id: entry.resource_id,
      title: entry.title,
      review_status: entry.review_status,
      review_status_label: REVIEW_STATUS_LABEL,
    })),
    uncertainties: [
      "learning-catalog-currency-and-suitability-pending",
      "learner-fit-requires-human-review",
    ],
    boundaries: [
      "resource_availability_must_be_verified",
      "human_review_required",
    ],
    reason_codes: [],
  };
}

export { FOCUS_LABELS, REVIEW_STATUS_LABEL };
