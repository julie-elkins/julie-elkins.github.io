import assert from "node:assert/strict";
import test from "node:test";

import {
  buildLearningPath,
  REVIEW_STATUS_LABEL,
} from "../agent/learning-navigator.js";

test("learning navigator builds an ordered AI evaluation path", () => {
  const response = buildLearningPath({
    focus_area: "ai_evaluation",
    starting_level: "new_to_topic",
  });

  assert.equal(response.status, "completed");
  assert.deepEqual(response.route, {
    primary: "learning",
    selected: ["learning", "ai_evaluation"],
  });
  assert.deepEqual(
    response.possible_paths.map((path) => path.path_id),
    [
      "agent-evaluation-learning-path",
      "ai-evaluation-engineer-start-here",
      "claude-evaluation-lab",
      "evaluation-engineer-capstone",
      "evaluation-evidence-card",
      "framework-adapter-conformance",
      "fde-customer-simulation",
    ],
  );
  assert.ok(
    response.resources.every(
      (resource) =>
        resource.review_status ===
        "site_curated_pending_human_currency_review",
    ),
  );
  assert.ok(response.boundaries.includes("human_review_required"));
});

test("learning navigator keeps access and pacing constraints in metadata", () => {
  const response = buildLearningPath({
    focus_area: "accessibility_testing",
    starting_level: "some_experience",
    constraints: ["paced", "keyboard-first"],
  });

  assert.deepEqual(response.what_was_heard.constraints, [
    "paced",
    "keyboard-first",
  ]);
  assert.match(response.resources[0].review_status_label, /human/i);
  assert.equal(
    response.next_questions.includes(
      "Which format or pacing support would make this path usable?",
    ),
    false,
  );
});

test("cloud architecture path connects first-party FDE practice to supplementary breadth", () => {
  const response = buildLearningPath({
    focus_area: "cloud_architecture",
    starting_level: "new_to_topic",
  });

  assert.ok(
    response.possible_paths.some(
      (path) => path.path_id === "fde-learning-path",
    ),
  );
  assert.ok(
    response.possible_paths.some(
      (path) => path.path_id === "external-ai-fde-learning",
    ),
  );
});

test("learning navigator rejects unsupported or free-text input fields", () => {
  assert.throws(
    () => buildLearningPath({ focus_area: "unknown" }),
    /supported catalog focus area/,
  );
  assert.throws(
    () =>
      buildLearningPath({
        focus_area: "ai_evaluation",
        prompt: "Tell me what job I should get.",
      }),
    /unsupported learning input fields/,
  );
  assert.throws(
    () =>
      buildLearningPath({
        focus_area: "ai_evaluation",
        constraints: Array.from({ length: 6 }, () => "constraint"),
      }),
    /at most five/,
  );
});

test("navigator exposes the catalog review warning as plain language", () => {
  assert.match(REVIEW_STATUS_LABEL, /currency and suitability review/i);
});

test("trainer development path includes the progression and intake resources", () => {
  const response = buildLearningPath({
    focus_area: "trainer_development",
    starting_level: "new_to_topic",
  });

  assert.deepEqual(
    response.possible_paths.map((path) => path.path_id),
    [
      "accessibility-standard",
      "ai-evaluation-engineer-start-here",
      "ai-teaching-strategies",
      "trainer-development-progression",
      "build-intake-worksheet",
      "fde-customer-simulation",
    ],
  );
  assert.ok(
    response.possible_paths.some((path) =>
      path.label.includes("Trainer Development Progression"),
    ),
  );
  assert.ok(
    response.possible_paths.some((path) =>
      path.label.includes("Build-intake Worksheet"),
    ),
  );
});
