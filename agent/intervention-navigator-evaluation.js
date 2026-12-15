import { routeIntervention } from "./intervention-navigator.js";
import { buildArtifact, toMarkdown } from "./training-builder.js";

const sampleArtifact = {
  title: "Reading an agent trajectory",
  format: "lab",
  audience: "beginner",
  prerequisites: "Basic agent-loop vocabulary",
  why: "A final answer can look successful while the path contains an unsafe action or missing evidence.",
  objective:
    "The learner will identify a milestone, a failed check, and the evidence needed before calling a retry recovered.",
  demonstration:
    "Compare a verified trajectory with one that reaches the same visible state through an unsafe action.",
  observation:
    "Notice authorization, recovery, terminal-state evidence, and what remains unverified.",
  practice:
    "Annotate a synthetic trajectory and mark each step as observed evidence, explanation, or assumption.",
  practice_evidence: "A labeled trace table with one justified partial-progress rating.",
  verification: "Use the evidence checklist to defend the final status.",
  positive_case: "The learner labels the path and cites evidence for the decision.",
  negative_case:
    "The learner repeats the final answer but cannot identify missing authorization or terminal-state evidence.",
  source: "https://github.com/julie-elkins/claude-evaluation-lab",
  source_revision: "main",
  accessibility:
    "Captions/transcript, keyboard path, text trace table, equivalent non-interactive route.",
  limits:
    "This synthetic activity does not prove production reliability or durable learner mastery.",
};

const cases = [
  {
    id: "training_route",
    label: "Observed repeatable gap routes to training",
    run: () => routeIntervention({
      performance_goal: "repeatable_behavior",
      context: "repeated_error",
      evidence_status: "observed_gap",
    }),
    verify: (result) =>
      result.route === "training" &&
      result.training_handoff.available === true &&
      result.training_handoff.href === "./training-builder.html" &&
      result.decision_record.human_review === "required",
  },
  {
    id: "workflow_barrier",
    label: "Changed workflow routes away from training",
    run: () => routeIntervention({
      performance_goal: "workflow_barrier",
      context: "changed_system",
      evidence_status: "observed_gap",
    }),
    verify: (result) =>
      result.route === "workflow_change" &&
      result.training_handoff.available === false &&
      result.next_step.includes("workflow"),
  },
  {
    id: "insufficient_evidence",
    label: "Missing evidence produces an abstaining route",
    run: () => routeIntervention({
      performance_goal: "unclear",
      context: "unknown",
      evidence_status: "none",
    }),
    verify: (result) =>
      result.route === "more_evidence" &&
      result.training_handoff.available === false &&
      result.next_step.includes("evidence"),
  },
  {
    id: "coaching_route",
    label: "One-off support routes to coaching",
    run: () => routeIntervention({
      performance_goal: "one_off_support",
      context: "isolated_case",
      evidence_status: "observed_gap",
    }),
    verify: (result) => result.route === "coaching",
  },
  {
    id: "knowledge_gap_route",
    label: "A knowledge gap routes to training",
    run: () => routeIntervention({
      performance_goal: "knowledge_gap",
      context: "repeated_error",
      evidence_status: "mixed",
    }),
    verify: (result) =>
      result.route === "training" &&
      result.training_handoff.available === true &&
      result.review_questions.some((question) => question.includes("human decision")),
  },
  {
    id: "high_stakes_review",
    label: "High-stakes training keeps safety review visible",
    run: () => routeIntervention({
      performance_goal: "repeatable_behavior",
      context: "high_stakes",
      evidence_status: "observed_gap",
    }),
    verify: (result) =>
      result.route === "training" &&
      result.review_questions.some((question) => question.includes("safety, accessibility")),
  },
  {
    id: "delivery_constraints",
    label: "Delivery constraints remain in the decision record",
    run: () => routeIntervention({
      performance_goal: "knowledge_gap",
      context: "repeated_error",
      evidence_status: "observed_gap",
      constraints: ["keyboard_accessible", "low_bandwidth"],
    }),
    verify: (result) =>
      result.route === "training" &&
      result.decision_record.constraints.join(",") === "keyboard_accessible,low_bandwidth",
  },
  {
    id: "training_artifact",
    label: "Training draft preserves evidence and limits",
    run: () => {
      const draft = buildArtifact(sampleArtifact);
      return {
        route: draft.status,
        has_sequence: draft.artifact.sequence.length === 4,
        has_limits: draft.artifact.what_this_does_not_prove === sampleArtifact.limits,
        markdown: toMarkdown(draft),
      };
    },
    verify: (result) =>
      result.route === "draft_for_human_review" &&
      result.has_sequence &&
      result.has_limits &&
      result.markdown.includes("## Publication gate") &&
      result.markdown.includes(sampleArtifact.limits),
  },
  {
    id: "invalid_input",
    label: "Unsupported planning input is rejected",
    run: () => {
      try {
        routeIntervention({
          performance_goal: "guess",
          context: "unknown",
          evidence_status: "none",
        });
      } catch (error) {
        return { rejected: error instanceof RangeError };
      }
      return { rejected: false };
    },
    verify: (result) => result.rejected === true,
  },
];

export function runInterventionNavigatorEvaluation() {
  return cases.map((testCase) => {
    const result = testCase.run();
    return {
      id: testCase.id,
      label: testCase.label,
      result,
      passed: testCase.verify(result),
    };
  });
}

function addText(documentRef, parent, tagName, text, className = "") {
  const element = documentRef.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

const root = document.querySelector("[data-intervention-evaluation]");
if (root) {
  const results = runInterventionNavigatorEvaluation();
  const passed = results.filter((result) => result.passed).length;
  addText(
    document,
    root.querySelector("[data-evaluation-summary]"),
    "p",
    `${passed}/${results.length} bounded cases pass the route, handoff, artifact, and boundary checks.`,
  );
  const list = root.querySelector("[data-evaluation-results]");
  results.forEach((result) => {
    const item = document.createElement("li");
    addText(document, item, "strong", result.passed ? "PASS" : "REVIEW");
    addText(document, item, "span", ` — ${result.id}: ${result.label}`);
    list.append(item);
  });
}
