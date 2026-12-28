const cases = [
  {
    id: "keyboard-ready",
    label: "Keyboard path — complete",
    modality: "Keyboard",
    decision: "Proceed to human review",
    summary: "The synthetic path reaches the heading, scenario control, response, and status without a pointer.",
    required: ["Heading is reachable", "Scenario control is reachable", "Response can be submitted", "Status is announced", "Alternate route is available"],
    observed: [true, true, true, true, true],
    boundary: "The result does not prove that every page state has a usable focus order."
  },
  {
    id: "screen-reader-labels",
    label: "Screen reader — missing control name",
    modality: "Screen reader",
    decision: "Hold the decision",
    summary: "The status can be understood, but the scenario control has no useful announced name.",
    required: ["Control has a useful name", "Status has a useful name", "Closed state is understandable"],
    observed: [false, true, true],
    boundary: "The result identifies a missing label; it does not diagnose every screen-reader interaction."
  },
  {
    id: "voice-control-ready",
    label: "Voice control — visible name matches command",
    modality: "Voice control",
    decision: "Proceed to human review",
    summary: "The visible action name matches the spoken command and the alternate route remains available.",
    required: ["Visible name matches command", "Primary action activates", "Alternate route is available"],
    observed: [true, true, true],
    boundary: "The result does not prove recognition accuracy across voices, accents, environments, or devices."
  },
  {
    id: "pacing-recovery-ready",
    label: "Pacing and recovery — complete",
    modality: "Paced interaction",
    decision: "Proceed to human review",
    summary: "The learner can pause, reread, change the scenario, and recover from an incomplete state.",
    required: ["Pause is possible", "Rereading is possible", "Scenario can change", "Incomplete state is recoverable"],
    observed: [true, true, true, true],
    boundary: "The result does not prove that the pacing is appropriate for every learner or task."
  },
  {
    id: "text-first-equivalent",
    label: "Text first — equivalent learning goal",
    modality: "Text first",
    decision: "Proceed to human review",
    summary: "The same learning goal and decision boundary are available without pointer-only interaction.",
    required: ["Same learning goal", "Same decision boundary", "No pointer required"],
    observed: [true, true, true],
    boundary: "The text-first route is an equivalent teaching path, not proof of compatibility with every assistive technology."
  },
  {
    id: "uncertainty-boundary-ready",
    label: "Uncertainty and respect — complete",
    modality: "Review language",
    decision: "Proceed to human review",
    summary: "The review names uncertainty, uses respectful boundaries, and identifies the next human-review step.",
    required: ["Uncertainty is named", "Respectful boundary is named", "Human-review next step is named"],
    observed: [true, true, true],
    boundary: "The result does not prove that the wording works for every community or context."
  },
  {
    id: "focus-regression",
    label: "Negative control — focus skips the scenario control",
    modality: "Keyboard",
    decision: "Hold the decision",
    summary: "The synthetic regression skips a required control, so the evidence join must fail closed.",
    required: ["Heading is reachable", "Scenario control is reachable", "Response can be submitted", "Status is announced"],
    observed: [true, false, true, true],
    boundary: "A plausible result cannot replace missing focus evidence."
  }
];

const byId = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

function selectedCase() {
  return cases.find((item) => item.id === byId("accessibility-case-select").value) ?? cases[0];
}

function renderCase() {
  const current = selectedCase();
  const missing = current.required.filter((_, index) => !current.observed[index]);
  const ready = missing.length === 0;
  byId("accessibility-case-detail").innerHTML = `
    <p class="eyebrow">${escapeHtml(current.modality)} · synthetic case</p>
    <h3>${escapeHtml(current.label)}</h3>
    <p>${escapeHtml(current.summary)}</p>
    <div class="accessibility-decision ${ready ? "decision-ready" : "decision-hold"}">
      <strong>${escapeHtml(current.decision)}</strong>
      <span>${ready ? "All declared teaching evidence is present." : `${missing.length} required evidence item${missing.length === 1 ? " is" : "s are"} missing.`}</span>
    </div>
    <p class="accessibility-case-boundary"><strong>Limit:</strong> ${escapeHtml(current.boundary)}</p>`;
  byId("accessibility-evidence").innerHTML = `<ul class="evidence-list">${current.required.map((item, index) => `<li class="${current.observed[index] ? "evidence-present" : "evidence-missing"}"><span aria-hidden="true">${current.observed[index] ? "✓" : "!"}</span><span>${escapeHtml(item)}</span><strong>${current.observed[index] ? "Observed" : "Missing"}</strong></li>`).join("")}</ul>`;
}

function reset() {
  byId("accessibility-case-select").value = "keyboard-ready";
  renderCase();
}

byId("accessibility-case-select").innerHTML = cases.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.label)}</option>`).join("");
byId("accessibility-case-select").addEventListener("change", renderCase);
byId("reset-accessibility").addEventListener("click", reset);
reset();
