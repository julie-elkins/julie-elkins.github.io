import privateBoundary from "./prototype-boundary.json" with { type: "json" };
import publicLearningBoundary from "./public-learning-boundary.json" with {
  type: "json",
};
import {
  buildLearningPath,
  FOCUS_LABELS,
  REVIEW_STATUS_LABEL,
} from "./learning-navigator.js";
import {
  classifySiteQuestion,
  renderSiteNavigatorResult,
} from "./site-navigator.js";
import {
  trackLearningEvent,
  trackSiteEvent,
} from "./learning-analytics.js";
import { prototypeEntryState } from "./prototype-entry.js";

const STARTING_LEVELS = [
  ["not_specified", "I am not sure yet"],
  ["new_to_topic", "I am new to this topic"],
  ["some_experience", "I have some experience"],
  ["ready_to_apply", "I am ready to apply it"],
];

const CONSTRAINTS = [
  ["paced", "Paced sessions"],
  ["keyboard-first", "Keyboard-first interaction"],
  ["screen-reader-friendly", "Screen-reader-friendly materials"],
  ["low-bandwidth", "Low-bandwidth option"],
  ["short-sessions", "Short sessions"],
];

function appendText(documentRef, parent, elementName, text, className) {
  const element = documentRef.createElement(elementName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function appendList(documentRef, parent, values) {
  const list = documentRef.createElement("ul");
  values.forEach((value) => appendText(documentRef, list, "li", value));
  parent.append(list);
}

export function renderLearningResponse(
  container,
  response,
  { statusContainer } = {},
) {
  const documentRef = container.ownerDocument;
  container.replaceChildren();
  if (!response) {
    if (statusContainer) {
      statusContainer.textContent =
        "Learning guide unavailable. Choose the required options and try again.";
    }
    return;
  }

  if (statusContainer) {
    statusContainer.textContent = `Learning path ready: ${response.what_was_heard.summary}`;
  }

  const responseTitle = appendText(
    documentRef,
    container,
    "h2",
    "Your exploratory learning path",
  );
  responseTitle.id = "learning-response-title";
  appendText(
    documentRef,
    container,
    "p",
    "These materials are a site-curated starting point, not verified referrals or a promise of an employment outcome.",
  );
  const planningSignals = response.what_was_heard.constraints.length
    ? response.what_was_heard.constraints
        .map(
          (constraint) =>
            CONSTRAINTS.find(([value]) => value === constraint)?.[1] ??
            constraint,
        )
        .join(", ")
    : "none selected";
  appendText(
    documentRef,
    container,
    "p",
    `Planning signals noted: ${planningSignals}.`,
    "learning-planning-signals",
  );

  const pathHeading = appendText(
    documentRef,
    container,
    "h3",
    "Possible sequence",
  );
  pathHeading.id = "learning-response-paths";
  const pathList = documentRef.createElement("ol");
  pathList.className = "learning-prototype-paths";

  response.possible_paths.forEach((path) => {
    const item = documentRef.createElement("li");
    item.className = "learning-prototype-path";
    appendText(
      documentRef,
      item,
      "h4",
      `${path.sequence_order}. ${path.label}`,
    );
    appendText(documentRef, item, "p", `Start here when: ${path.first_step}`);
    appendText(documentRef, item, "p", `Learning outcome: ${path.learning_outcome}`);
    appendText(documentRef, item, "p", `Practical artifact: ${path.practical_artifact}`);
    appendText(documentRef, item, "p", "Prerequisites");
    appendList(documentRef, item, path.prerequisites);
    appendText(documentRef, item, "p", "Accessibility notes");
    appendList(documentRef, item, path.accessibility_notes);
    pathList.append(item);
  });
  container.append(pathList);

  appendText(documentRef, container, "h3", "Review status");
  appendText(documentRef, container, "p", REVIEW_STATUS_LABEL);
  appendText(
    documentRef,
    container,
    "p",
    "A person must confirm that each resource is current, accessible, suitable, and available before relying on it.",
  );

  appendText(documentRef, container, "h3", "Questions to explore next");
  appendList(documentRef, container, response.next_questions);
}

function addOptions(documentRef, select, options) {
  options.forEach(([value, label]) => {
    const option = documentRef.createElement("option");
    option.value = value;
    option.textContent = label;
    select.append(option);
  });
}

function addConstraintOptions(documentRef, container) {
  CONSTRAINTS.forEach(([value, label]) => {
    const wrapper = documentRef.createElement("label");
    const input = documentRef.createElement("input");
    input.type = "checkbox";
    input.name = "constraints";
    input.value = value;
    wrapper.append(input);
    wrapper.append(documentRef.createTextNode(` ${label}`));
    container.append(wrapper);
  });
}

export function mountLearningPrototype(
  root,
  boundaryConfig,
  { invite = false } = {},
) {
  const state = prototypeEntryState(boundaryConfig, { invite });
  const closed = root.querySelector("[data-learning-closed]");
  const controls = root.querySelector("[data-learning-controls]");
  const form = root.querySelector("[data-learning-form]");
  const focus = root.querySelector('[name="focus_area"]');
  const level = root.querySelector('[name="starting_level"]');
  const constraints = root.querySelector("[data-learning-constraints]");
  const status = root.querySelector("[data-learning-status]");
  const response = root.querySelector("[data-learning-response]");
  const feedback = root.querySelector("[data-learning-feedback]");
  const feedbackOutput = root.querySelector("[data-learning-feedback-output]");
  const followUp = root.querySelector("[data-learning-follow-up]");
  const followUpForm = root.querySelector("[data-learning-follow-up-form]");
  const followUpInput = root.querySelector("[data-learning-follow-up-input]");
  const followUpStatus = root.querySelector("[data-learning-follow-up-status]");
  const followUpResult = root.querySelector("[data-learning-follow-up-result]");

  if (!state.visible) {
    closed.hidden = false;
    controls.hidden = true;
    return state;
  }

  closed.hidden = true;
  controls.hidden = false;
  addOptions(
    root.ownerDocument,
    focus,
    Object.entries(FOCUS_LABELS),
  );
  addOptions(root.ownerDocument, level, STARTING_LEVELS);
  addConstraintOptions(root.ownerDocument, constraints);

  focus.addEventListener("change", () => {
    trackLearningEvent("Learning Guide: Focus Selected", {
      focus_area: focus.value,
    });
  });
  level.addEventListener("change", () => {
    trackLearningEvent("Learning Guide: Level Selected", {
      starting_level: level.value,
    });
  });
  feedback?.querySelectorAll('input[name="learning_feedback"]').forEach((input) => {
    input.addEventListener("change", () => {
      trackLearningEvent("Learning Guide: Feedback", { signal: input.value });
      if (feedbackOutput) {
        feedbackOutput.textContent =
          "Thank you. This anonymous signal is counted in aggregate.";
      }
    });
  });

  followUpForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = classifySiteQuestion(followUpInput.value);
    renderSiteNavigatorResult(followUpResult, result);
    followUpStatus.textContent =
      result.type === "boundary"
        ? "Follow-up stopped at a safety boundary."
        : "Follow-up route ready.";
    trackSiteEvent("Site Navigator: Question Submitted");
    if (result.type === "boundary") {
      trackSiteEvent("Site Navigator: Boundary Stopped", {
        boundary: result.boundary,
      });
    } else {
      trackSiteEvent("Site Navigator: Route Returned", { route: result.route });
    }
    followUpInput.focus();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const selectedConstraints = Array.from(
      form.querySelectorAll('input[name="constraints"]:checked'),
    ).map((input) => input.value);
    const result = buildLearningPath({
      focus_area: focus.value,
      starting_level: level.value,
      constraints: selectedConstraints,
    });
    response.hidden = false;
    renderLearningResponse(response, result, { statusContainer: status });
    trackLearningEvent("Learning Guide: Path Generated", {
      focus_area: focus.value,
      path_count: String(result.possible_paths.length),
    });
    trackLearningEvent("Learning Guide: Results Rendered");
    if (feedback) {
      feedback.hidden = false;
    }
    if (followUp) {
      followUp.hidden = false;
    }
    form.querySelector('[type="submit"]').focus();
  });

  return state;
}

const root = document.querySelector("[data-learning-prototype]");
if (root) {
  const boundary =
    root.dataset.learningBoundary === "public-demo"
      ? publicLearningBoundary
      : privateBoundary;
  mountLearningPrototype(root, boundary);
}
