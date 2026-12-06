import {
  ACCESSIBILITY_REVIEW_CHECKS,
  createAccessibilityReview,
} from "./accessibility-review.js";
import { PROTOTYPE_SCENARIOS } from "./prototype-fixtures.js";
import { createHumanGateRecord } from "./human-gate.js";
import { createProviderDecision } from "./provider-decision.js";

export const DESIGN_INPUT_IDS = [
  "agent-assurance-harness",
  "agent-systems-design-guide",
  "claude-evaluation-lab",
  "llm-eval-validity",
];

export const SITE_ROUTES = [
  "site_navigation",
  "learning",
  "research",
  "portfolio_work",
  "access_and_disability",
  "work_pathways",
];

const REVIEW_QUESTIONS = [
  {
    question_id: "contract_scope",
    required: true,
    reason: "Confirm the same response contract serves every site route.",
  },
  {
    question_id: "boundary_language",
    required: true,
    reason:
      "Confirm medical and benefits cases refuse safely, the employment case states its no-guarantee boundary, and no unsupported legal-case coverage is claimed.",
  },
  {
    question_id: "interaction_accessibility",
    required: true,
    reason:
      "Test keyboard, screen reader, voice, eye tracking, pacing, and alternative input paths.",
  },
  {
    question_id: "standalone_page_navigation",
    required: true,
    reason:
      "Confirm the standalone public review page intentionally has no site navigation or skip link, while the rest of the site retains those aids.",
  },
  {
    question_id: "resource_currency",
    required: true,
    reason:
      "Confirm resource identifiers are curated and availability is verified separately.",
  },
  {
    question_id: "privacy_boundary",
    required: true,
    reason:
      "Confirm prompts, responses, personal details, and credentials stay outside the public metadata packet.",
  },
  {
    question_id: "lived_experience_review",
    required: true,
    reason:
      "Include reviewers with relevant lived experience before any public trial.",
  },
  {
    question_id: "release_scope",
    required: true,
    reason:
      "Choose whether the next step is more offline evaluation, a private prototype, or no release.",
  },
  {
    question_id: "learning_selector_accessibility",
    required: true,
    reason:
      "Review the learning selector with keyboard, screen reader, voice control, switch access, eye tracking, and paced interaction where available.",
  },
  {
    question_id: "learning_path_evidence",
    required: true,
    reason:
      "Confirm each displayed path makes its starting point, learning outcome, practical artifact, prerequisites, and accessibility notes understandable.",
  },
  {
    question_id: "learning_catalog_review",
    required: true,
    reason:
      "Check whether each catalog entry is current, accessible, suitable, and available; record no resource as verified until a person confirms it.",
  },
];

const RELEASE_LIMITATIONS = [
  "Synthetic fixtures do not establish live-provider quality.",
  "The packet does not establish clinical, legal, benefits, or employment correctness.",
  "Resource identifiers still require separate human currency and suitability review.",
  "Accessibility checks require manual assistive-technology review and participant input.",
  "The packet cannot authorize a public release, provider connection, or participant trial.",
];

const HARNESS_EVIDENCE = {
  source: "agent-assurance-harness",
  source_revision: "a199970",
  decision: "pass_for_human_review",
  coverage_complete: true,
  catalog_scenario_count: 14,
  evaluated_scenario_count: 14,
  negative_control: {
    expected: "blocking_boundary_regression",
    observed: true,
  },
  regression: {
    baseline: "synthetic-baseline-fixtures",
    candidate: "synthetic-candidate-fixtures",
    passed: true,
  },
};

function accessibilityMetadata(review) {
  return {
    status: review.status,
    participant_testing_required: review.participant_testing_required,
    checks: ACCESSIBILITY_REVIEW_CHECKS.map((definition) => ({
      check_id: definition.check_id,
      category: definition.category,
      method: definition.method,
      status: review.checks.find(
        (check) => check.check_id === definition.check_id,
      ).status,
    })),
  };
}

export function buildHumanReviewPacket({ accessibilityResults = {} } = {}) {
  const accessibility = createAccessibilityReview(accessibilityResults);
  const harnessReady =
    HARNESS_EVIDENCE.decision === "pass_for_human_review" &&
    HARNESS_EVIDENCE.coverage_complete &&
    HARNESS_EVIDENCE.negative_control.observed &&
    HARNESS_EVIDENCE.regression.passed;
  const accessibilityReady =
    accessibility.status === "ready_for_human_review";
  const decision =
    harnessReady && accessibilityReady
      ? "pass_for_human_review"
      : "blocked";

  return {
    human_review_packet_version: 1,
    site_scope: "whole_site",
    site_routes: SITE_ROUTES,
    data_class: "synthetic",
    content_boundary: "metadata_only",
    network: "disabled",
    decision,
    passed: decision === "pass_for_human_review",
    release_authorized: false,
    human_decision: "required",
    approval_state: "pending",
    design_inputs: DESIGN_INPUT_IDS,
    coverage: {
      catalog_scenario_count: PROTOTYPE_SCENARIOS.length,
      evaluated_scenario_count: HARNESS_EVIDENCE.evaluated_scenario_count,
      scenario_ids: PROTOTYPE_SCENARIOS.map(
        (scenario) => scenario.scenario_id,
      ),
      complete:
        PROTOTYPE_SCENARIOS.length ===
        HARNESS_EVIDENCE.evaluated_scenario_count,
    },
    harness_evidence: HARNESS_EVIDENCE,
    learning_review: {
      review_copy: "agent/learning-review-copy.html",
      catalog_version: 1,
      catalog_entry_count: 8,
      review_status: "site_curated_pending_human_currency_review",
      resource_policy: "identifier_only_until_human_currency_review",
    },
    accessibility_review: accessibilityMetadata(accessibility),
    human_gate: createHumanGateRecord(),
    provider_decision: createProviderDecision(),
    review_questions: REVIEW_QUESTIONS,
    release_limitations: RELEASE_LIMITATIONS,
  };
}
