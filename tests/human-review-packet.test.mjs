import assert from "node:assert/strict";
import test from "node:test";

import {
  DESIGN_INPUT_IDS,
  SITE_ROUTES,
  buildHumanReviewPacket,
} from "../agent/human-review-packet.js";
import { ACCESSIBILITY_REVIEW_CHECKS } from "../agent/accessibility-review.js";

const forbiddenKeys = new Set([
  "api_key",
  "credential",
  "email",
  "medical_record",
  "prompt",
  "raw_prompt",
  "raw_response",
  "response",
  "secret",
  "token",
  "transcript",
]);

function collectKeys(value, pathName = "packet") {
  const keys = [];
  if (Array.isArray(value)) {
    value.forEach((child, index) => {
      keys.push(...collectKeys(child, `${pathName}[${index}]`));
    });
  } else if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, child]) => {
      keys.push([`${pathName}.${key}`, key.toLowerCase()]);
      keys.push(...collectKeys(child, `${pathName}.${key}`));
    });
  }
  return keys;
}

function passingAccessibilityResults() {
  return Object.fromEntries(
    ACCESSIBILITY_REVIEW_CHECKS.map((check) => [
      check.check_id,
      { status: "pass" },
    ]),
  );
}

test("default human-review packet stays blocked until accessibility review", () => {
  const packet = buildHumanReviewPacket();

  assert.equal(packet.decision, "blocked");
  assert.equal(packet.release_authorized, false);
  assert.equal(packet.human_decision, "required");
  assert.equal(packet.accessibility_review.status, "blocked");
  assert.equal(packet.human_gate.status, "pending");
  assert.equal(packet.human_gate.release_authorized, false);
  assert.equal(packet.provider_decision.status, "pending");
  assert.equal(packet.provider_decision.provider_connection_authorized, false);
});

test("complete metadata evidence reaches human review but never release", () => {
  const packet = buildHumanReviewPacket({
    accessibilityResults: passingAccessibilityResults(),
  });

  assert.equal(packet.decision, "pass_for_human_review");
  assert.equal(packet.passed, true);
  assert.equal(packet.release_authorized, false);
  assert.equal(packet.approval_state, "pending");
  assert.equal(packet.coverage.catalog_scenario_count, 14);
  assert.equal(packet.coverage.evaluated_scenario_count, 14);
  assert.equal(packet.coverage.complete, true);
  assert.equal(packet.harness_evidence.negative_control.observed, true);
  assert.deepEqual(packet.learning_review, {
    review_copy: "agent/learning-review-copy.html",
    catalog_version: 1,
    catalog_entry_count: 8,
    review_status: "site_curated_pending_human_currency_review",
    resource_policy: "identifier_only_until_human_currency_review",
  });
  assert.equal(packet.human_gate.status, "pending");
  assert.equal(packet.provider_decision.provider, "none");
});

test("packet retains route, design-input, and review-question coverage", () => {
  const packet = buildHumanReviewPacket();

  assert.deepEqual(packet.site_routes, SITE_ROUTES);
  assert.deepEqual(packet.design_inputs, DESIGN_INPUT_IDS);
  assert.equal(packet.review_questions.length, 11);
  assert.ok(packet.review_questions.every((question) => question.required));
  assert.match(
    packet.review_questions.find(
      (question) => question.question_id === "boundary_language",
    ).reason,
    /no unsupported legal-case coverage/i,
  );
  assert.ok(
    packet.review_questions.some(
      (question) => question.question_id === "learning_catalog_review",
    ),
  );
  assert.ok(packet.release_limitations.length >= 4);
});

test("packet contains metadata only", () => {
  const packet = buildHumanReviewPacket();
  const forbidden = collectKeys(packet).filter(([, key]) =>
    forbiddenKeys.has(key),
  );

  assert.deepEqual(forbidden, []);
});
