import boundary from "./intervention-navigator-boundary.json" with {
  type: "json",
};

const ROUTES = Object.freeze({
  training: {
    label: "Training or guided practice",
    summary:
      "The signal looks like a repeatable capability or knowledge gap that can be practiced and checked.",
    next:
      "Draft a small training artifact with observable evidence, a deliberate practice case, and a review boundary.",
  },
  job_aid: {
    label: "Job aid or documentation",
    summary:
      "The need may be immediate recall or decision support rather than a course.",
    next:
      "Create a concise, searchable reference with the decision, steps, exceptions, and source revision visible.",
  },
  workflow_change: {
    label: "Workflow, tool, or product change",
    summary:
      "The barrier appears to be in the environment, process, permissions, or product—not learner capability alone.",
    next:
      "Inspect the workflow and remove or redesign the blocking condition before assigning training.",
  },
  coaching: {
    label: "Coaching or supervised practice",
    summary:
      "A bounded performance issue may need feedback, rehearsal, or context-specific support.",
    next:
      "Use a short practice-and-feedback loop, then check whether the same issue recurs.",
  },
  more_evidence: {
    label: "More evidence before choosing an intervention",
    summary:
      "The request does not yet show enough about the performance gap, context, or cause.",
    next:
      "Observe a representative task or collect a small evidence set before choosing training or another intervention.",
  },
});

const PERFORMANCE_GOALS = Object.freeze({
  repeatable_behavior: "Change a repeatable behavior",
  knowledge_gap: "Understand a concept or procedure",
  workflow_barrier: "Remove a workflow or tool barrier",
  one_off_support: "Support one immediate situation",
  unclear: "Clarify the desired change",
});

const CONTEXTS = Object.freeze({
  repeated_error: "The issue repeats across attempts or people",
  changed_system: "A tool, policy, or workflow recently changed",
  high_stakes: "The decision has meaningful consequences",
  isolated_case: "The signal comes from one case or request",
  unknown: "The context is not yet known",
});

const EVIDENCE_STATUSES = Object.freeze({
  observed_gap: "A representative gap was observed",
  request_only: "The signal is mainly a request or opinion",
  mixed: "Some evidence exists, but the cause is uncertain",
  none: "No usable evidence is available yet",
});

function requireChoice(value, choices, label) {
  if (typeof value !== "string" || !Object.hasOwn(choices, value)) {
    throw new RangeError(`${label} must be a supported choice`);
  }
  return value;
}

function validateInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("navigator input must be a structured object");
  }

  const constraints = input.constraints ?? [];
  if (
    !Array.isArray(constraints) ||
    constraints.length > 5 ||
    constraints.some(
      (constraint) => typeof constraint !== "string" || constraint.length > 80,
    )
  ) {
    throw new RangeError("constraints must contain at most five short values");
  }

  return {
    performanceGoal: requireChoice(
      input.performance_goal,
      PERFORMANCE_GOALS,
      "performance_goal",
    ),
    context: requireChoice(input.context, CONTEXTS, "context"),
    evidenceStatus: requireChoice(
      input.evidence_status,
      EVIDENCE_STATUSES,
      "evidence_status",
    ),
    constraints,
  };
}

function chooseRoute({ performanceGoal, context, evidenceStatus }) {
  if (
    evidenceStatus === "none" ||
    evidenceStatus === "request_only" ||
    performanceGoal === "unclear" ||
    context === "unknown"
  ) {
    return "more_evidence";
  }
  if (performanceGoal === "workflow_barrier" || context === "changed_system") {
    return "workflow_change";
  }
  if (performanceGoal === "one_off_support" || context === "isolated_case") {
    return "coaching";
  }
  if (performanceGoal === "knowledge_gap" || performanceGoal === "repeatable_behavior") {
    return evidenceStatus === "observed_gap" || evidenceStatus === "mixed"
      ? "training"
      : "more_evidence";
  }
  return "more_evidence";
}

function reviewQuestions(route, context) {
  const questions = [
    "What observable behavior or decision should change?",
    "What evidence would show that the change happened?",
    "What would count as a related but insufficient result?",
    "What must remain a human decision?",
  ];
  if (route === "training") {
    questions.push(
      "Could a job aid, workflow change, or supervised practice solve this with less learner effort?",
    );
  }
  if (context === "high_stakes") {
    questions.push(
      "Which safety, accessibility, approval, and escalation controls must be checked before use?",
    );
  }
  return questions;
}

export function routeIntervention(input) {
  const normalized = validateInput(input);
  const routeId = chooseRoute(normalized);
  const route = ROUTES[routeId];
  const trainingHandoff =
    routeId === "training"
      ? {
          available: true,
          href: "./training-builder.html",
          reason:
            "The route is compatible with a draft course, lab, workshop, or guided-practice artifact.",
          required_before_generation: [
            "name the observable outcome",
            "identify learner evidence",
            "declare sources and revision",
            "choose an accessibility path",
            "state what the artifact does not prove",
          ],
        }
      : {
          available: false,
          href: "./training-builder.html",
          reason:
            "Training should not be generated until the intervention route is reviewed.",
          required_before_generation: [
            "confirm that training is the right intervention",
          ],
        };

  return {
    status: "completed",
    route: routeId,
    route_label: route.label,
    summary: route.summary,
    next_step: route.next,
    decision_record: {
      performance_goal: PERFORMANCE_GOALS[normalized.performanceGoal],
      context: CONTEXTS[normalized.context],
      evidence_status: EVIDENCE_STATUSES[normalized.evidenceStatus],
      constraints: normalized.constraints,
      human_review: "required",
    },
    review_questions: reviewQuestions(routeId, normalized.context),
    training_handoff: trainingHandoff,
    boundaries: [
      "The route is a planning recommendation, not a diagnosis.",
      "The prototype does not score a learner, employee, or team.",
      "The prototype does not publish or enroll anyone.",
      boundary.release_claim,
    ],
  };
}

export { CONTEXTS, EVIDENCE_STATUSES, PERFORMANCE_GOALS, ROUTES };

function appendText(documentRef, parent, elementName, text, className) {
  const element = documentRef.createElement(elementName);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function addOptions(documentRef, select, choices) {
  Object.entries(choices).forEach(([value, label]) => {
    const option = documentRef.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
}

function renderResult(container, response) {
  const documentRef = container.ownerDocument;
  container.replaceChildren();
  const heading = appendText(documentRef, container, "h2", "Intervention route");
  heading.id = "intervention-result-title";
  appendText(documentRef, container, "p", response.route_label, "intervention-route");
  appendText(documentRef, container, "p", response.summary);
  appendText(documentRef, container, "p", `Next useful step: ${response.next_step}`);
  appendText(documentRef, container, "h3", "Decision record");
  const record = documentRef.createElement("dl");
  Object.entries(response.decision_record).forEach(([key, value]) => {
    appendText(documentRef, record, "dt", key.replaceAll("_", " "));
    appendText(
      documentRef,
      record,
      "dd",
      Array.isArray(value) ? value.join(", ") || "none selected" : value,
    );
  });
  container.append(record);
  const review = documentRef.createElement("details");
  const reviewSummary = appendText(
    documentRef,
    review,
    "summary",
    "Questions for human review",
  );
  reviewSummary.className = "intervention-result-summary";
  const questions = documentRef.createElement("ul");
  response.review_questions.forEach((question) =>
    appendText(documentRef, questions, "li", question),
  );
  review.append(questions);
  container.append(review);
  appendText(documentRef, container, "h3", "Next step");
  appendText(documentRef, container, "p", response.training_handoff.reason);
  if (response.training_handoff.available) {
    const link = documentRef.createElement("a");
    link.href = `${response.training_handoff.href}?route=training`;
    link.textContent = "Open the Training Builder ↗";
    container.append(link);
  }
  const boundaryDetails = documentRef.createElement("details");
  appendText(
    documentRef,
    boundaryDetails,
    "summary",
    "Limits of this recommendation",
  );
  const boundaries = documentRef.createElement("ul");
  response.boundaries.forEach((boundaryText) =>
    appendText(documentRef, boundaries, "li", boundaryText),
  );
  boundaryDetails.append(boundaries);
  container.append(boundaryDetails);
}

const root = document.querySelector("[data-intervention-form]");
if (root) {
  const form = root;
  const result = document.querySelector("[data-intervention-result]");
  const status = document.querySelector("[data-intervention-status]");
  addOptions(document, form.elements.performance_goal, PERFORMANCE_GOALS);
  addOptions(document, form.elements.context, CONTEXTS);
  addOptions(document, form.elements.evidence_status, EVIDENCE_STATUSES);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const response = routeIntervention({
        performance_goal: form.elements.performance_goal.value,
        context: form.elements.context.value,
        evidence_status: form.elements.evidence_status.value,
        constraints: Array.from(
          form.querySelectorAll('input[name="constraints"]:checked'),
        ).map((input) => input.value),
      });
      renderResult(result, response);
      result.hidden = false;
      status.textContent = "Route ready for human review.";
      result.focus();
    } catch (error) {
      status.textContent = error.message;
      result.hidden = true;
    }
  });
}
