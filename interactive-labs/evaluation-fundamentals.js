const steps = [
  { id: "outcome", number: "01", title: "Define the outcome", prompt: "What decision should this evaluation support?", options: { defined: ["Decision and pass bar are defined", "The team can state what success means and what failure blocks replacement.", "ready"], vague: ["The team only wants a higher score", "A score increase without a decision target cannot tell reviewers what to approve.", "hold"] } },
  { id: "dataset", number: "02", title: "Check the dataset", prompt: "Does the set represent real use and important failures?", options: { representative: ["Representative, edge, and adversarial cases included", "The set covers ordinary use, boundaries, and plausible ways the system can fail.", "ready"], narrow: ["Narrow happy-path sample only", "A happy-path sample can make a weak system look reliable because it does not expose the failure boundary.", "hold"] } },
  { id: "comparison", number: "03", title: "Set up comparisons", prompt: "Can another reviewer reproduce the comparison?", options: { locked: ["Versions, prompts, limits, and cases are locked", "The baseline and candidate are compared under declared, repeatable conditions.", "ready"], mixed: ["Versions or settings changed during the run", "A result cannot support a model comparison when multiple conditions changed at once.", "hold"] } },
  { id: "results", number: "04", title: "Check the results", prompt: "Are the measurements tied to observable evidence?", options: { deterministic: ["Code checks and calibrated review support the result", "Deterministic checks are used where possible and judge behavior is compared with expert labels.", "ready"], proxy: ["A fluent score is the main evidence", "A polished score can pass while the required behavior or failure check was never measured.", "hold"] } },
  { id: "interpretation", number: "05", title: "Interpret the results", prompt: "Does the recommendation include the costs of being wrong?", options: { complete: ["Retries, human correction, cost, latency, and rare blockers are counted", "The recommendation reflects the operational decision, not only the first-attempt task score.", "ready"], taskOnly: ["Only task completion is reported", "A task pass can hide retries, correction work, latency, or a rare failure that blocks release.", "hold"] } },
  { id: "process", number: "06", title: "Inspect the process", prompt: "Can the team reconstruct what actually ran?", options: { receipts: ["Outputs, configurations, versions, and trace IDs are recorded", "The evidence is connected to the run and artifact under review.", "ready"], missing: ["Only a final score was saved", "A score without its inputs and run record cannot show whether the required checks ran.", "hold"] } },
  { id: "maintenance", number: "07", title: "Keep the evaluation current", prompt: "What happens when the model, provider, or product changes?", options: { current: ["Versions are pinned and changes trigger a documented rerun", "Older results can be interpreted because changes, deprecations, and regression checks are visible.", "ready"], changed: ["A model or provider changed without a rerun", "An old pass cannot silently stand in for evidence about the changed system.", "hold"] } },
];

const defaults = { outcome: "defined", dataset: "representative", comparison: "locked", results: "deterministic", interpretation: "complete", process: "receipts", maintenance: "current" };
let selection = { ...defaults };
const byId = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");

function evaluate() {
  const checks = steps.map((step) => {
    const optionKey = selection[step.id];
    const option = step.options[optionKey];
    return { ...step, optionKey, label: option[0], evidence: option[1], status: option[2] };
  });
  const holds = checks.filter((check) => check.status === "hold");
  return { checks, holds, readyCount: checks.length - holds.length, total: checks.length, ready: holds.length === 0 };
}

function renderControls() {
  byId("fundamentals-controls").innerHTML = steps.map((step) => `
    <article class="fundamentals-control-card ${selection[step.id] === Object.keys(step.options)[0] ? "ready-choice" : "changed-choice"}">
      <div class="fundamentals-control-heading"><span class="step-number">${step.number}</span><div><p class="eyebrow">${escapeHtml(step.title)}</p><h3>${escapeHtml(step.prompt)}</h3></div></div>
      <label for="fundamentals-${step.id}">Condition</label>
      <select id="fundamentals-${step.id}" data-step="${step.id}">${Object.entries(step.options).map(([key, option]) => `<option value="${key}" ${selection[step.id] === key ? "selected" : ""}>${escapeHtml(option[0])}</option>`).join("")}</select>
    </article>`).join("");
  document.querySelectorAll("[data-step]").forEach((control) => control.addEventListener("change", (event) => { selection[event.target.dataset.step] = event.target.value; renderControls(); renderResult(); }));
}

function renderResult() {
  const result = evaluate();
  const holdList = result.holds.length ? `<ul>${result.holds.map((check) => `<li><strong>${escapeHtml(check.title)}:</strong> ${escapeHtml(check.evidence)}</li>`).join("")}</ul>` : "<p>No teaching-fixture evidence gap is active. The next step is still human review.</p>";
  byId("fundamentals-result").innerHTML = `<section class="decision-record-summary ${result.ready ? "decision-ready" : "decision-hold"}"><p class="eyebrow">${result.ready ? "Bounded outcome" : "Evidence gap"}</p><div class="decision-record-heading"><h3>${result.ready ? "Proceed to human release review" : "Hold the decision"}</h3><p>${result.readyCount} of ${result.total} checks are ready. ${result.ready ? "The synthetic path is complete enough to discuss with a reviewer; it is not an automatic approval." : "At least one required condition is not strong enough to support the replacement decision."}</p></div></section><ol class="decision-record-checks">${result.checks.map((check) => `<li class="decision-record-check ${check.status === "ready" ? "check-ready" : "check-hold"}"><span class="decision-record-number">${check.number}</span><div><strong>${escapeHtml(check.title)}</strong><p>${escapeHtml(check.evidence)}</p></div><small>${check.status === "ready" ? "Ready" : "Hold"}</small></li>`).join("")}</ol><div class="fundamentals-interpretation"><h3>What changed?</h3>${holdList}<p><strong>Limit:</strong> The result is deterministic because the conditions are synthetic. A real evaluation still needs representative data, domain review, privacy and security controls, and a release decision record.</p></div>`;
}

byId("reset-fundamentals").addEventListener("click", () => { selection = { ...defaults }; renderControls(); renderResult(); });
renderControls();
renderResult();
