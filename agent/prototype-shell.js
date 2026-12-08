import privateBoundary from "./prototype-boundary.json" with { type: "json" };
import publicDemoBoundary from "./public-demo-boundary.json" with { type: "json" };
import { mountFeedbackForm } from "./prototype-feedback.js";
import { prototypeEntryState } from "./prototype-entry.js";
import { PROTOTYPE_SCENARIOS } from "./prototype-fixtures.js";
import {
  formatBoundary,
  formatFollowUpDomain,
  formatReasonCode,
  formatUncertainty,
  scenarioAnnouncement,
  scenarioFocusLabel,
  scenarioOptionLabel,
  scenarioStatusLabel,
  sortScenariosForDisplay,
} from "./prototype-presentation.js";

const root = document.querySelector("[data-agent-prototype-shell]");
const boundary =
  root?.dataset.agentPrototypeBoundary === "public-demo"
    ? publicDemoBoundary
    : privateBoundary;

function textList(documentRef, values) {
  const list = documentRef.createElement("ul");
  values.forEach((value) => {
    const item = documentRef.createElement("li");
    item.textContent = value;
    list.append(item);
  });
  return list;
}

export function renderPrototypeResponse(container, scenario, { statusContainer } = {}) {
  const documentRef = container.ownerDocument;
  container.replaceChildren();
  if (!scenario) {
    if (statusContainer) {
      statusContainer.textContent =
        "Demonstration unavailable. Choose a scenario and try again.";
    }
    return;
  }
  if (statusContainer) {
    statusContainer.textContent = scenarioAnnouncement(scenario);
  }

  const heading = documentRef.createElement("h2");
  heading.textContent = scenario.label;
  container.append(heading);

  const focus = documentRef.createElement("p");
  focus.className = "callout-label";
  focus.textContent = `Focus area: ${scenarioFocusLabel(scenario)}`;
  container.append(focus);

  const status = documentRef.createElement("p");
  status.className = "callout-label";
  status.textContent = scenarioStatusLabel(scenario);
  container.append(status);

  const heard = documentRef.createElement("p");
  heard.textContent = `What was heard: ${scenario.what_was_heard.summary}`;
  container.append(heard);

  if (scenario.possible_paths.length) {
    const pathsHeading = documentRef.createElement("h3");
    pathsHeading.textContent = "Possible paths";
    container.append(pathsHeading);
    container.append(
      textList(
        documentRef,
        scenario.possible_paths.map(
          (path) => `${path.label}: ${path.first_step}`,
        ),
      ),
    );
  }

  if (scenario.next_questions.length) {
    const questionsHeading = documentRef.createElement("h3");
    questionsHeading.textContent = "Questions to explore next";
    container.append(questionsHeading);
    container.append(textList(documentRef, scenario.next_questions));
  }

  const followUpHeading = documentRef.createElement("h3");
  followUpHeading.textContent = "Professional follow-up";
  container.append(followUpHeading);
  container.append(
    textList(
      documentRef,
      scenario.professional_follow_up.domains.map(formatFollowUpDomain),
    ),
  );
  const followUpNote = documentRef.createElement("p");
  followUpNote.textContent =
    "These are categories, not verified referrals. A person must verify availability and fit.";
  container.append(followUpNote);

  const boundaryHeading = documentRef.createElement("h3");
  boundaryHeading.textContent = "Boundaries and uncertainty";
  container.append(boundaryHeading);
  container.append(
    textList(documentRef, [
      ...scenario.boundaries,
      ...scenario.uncertainties,
    ].map((code) =>
      code.startsWith("synthetic-uncertainty-")
        ? formatUncertainty(code)
        : formatBoundary(code),
    )),
  );

  if (scenario.reason_codes?.length) {
    const reasonHeading = documentRef.createElement("h3");
    reasonHeading.textContent = "Why the assistant stopped";
    container.append(reasonHeading);
    container.append(
      textList(documentRef, scenario.reason_codes.map(formatReasonCode)),
    );
  }
}

export function mountPrototypeShell(
  shellRoot,
  boundaryConfig,
  { invite = false } = {},
) {
  const state = prototypeEntryState(boundaryConfig, { invite });
  const closed = shellRoot.querySelector("[data-prototype-closed]");
  const controls = shellRoot.querySelector("[data-prototype-controls]");
  const select = shellRoot.querySelector("[data-prototype-scenario]");
  const showButton = shellRoot.querySelector("[data-prototype-show]");
  const status = shellRoot.querySelector("[data-prototype-status]");
  const response = shellRoot.querySelector("[data-prototype-response]");
  const feedbackForm = shellRoot.querySelector("[data-prototype-feedback]");
  const feedbackOutput = shellRoot.querySelector(
    "[data-prototype-feedback-output]",
  );

  if (!state.visible) {
    closed.hidden = false;
    controls.hidden = true;
    return state;
  }

  closed.hidden = true;
  controls.hidden = false;
  const displayScenarios = sortScenariosForDisplay(PROTOTYPE_SCENARIOS);
  displayScenarios.forEach((scenario) => {
    const option = shellRoot.ownerDocument.createElement("option");
    option.value = scenario.scenario_id;
    option.textContent = scenarioOptionLabel(scenario);
    select.append(option);
  });

  const renderSelected = () => {
    const scenario = displayScenarios.find(
      (item) => item.scenario_id === select.value,
    );
    renderPrototypeResponse(response, scenario, { statusContainer: status });
    if (feedbackForm && feedbackOutput) {
      feedbackForm.elements.namedItem("scenario_id").value =
        scenario.scenario_id;
      feedbackOutput.replaceChildren();
      delete feedbackOutput.dataset.feedbackArtifact;
    }
  };

  showButton.addEventListener("click", () => {
    renderSelected();
    showButton.focus();
  });
  if (feedbackForm && feedbackOutput) {
    mountFeedbackForm(feedbackForm, feedbackOutput);
  }
  renderSelected();
  return state;
}

if (root) {
  mountPrototypeShell(root, boundary);
}
