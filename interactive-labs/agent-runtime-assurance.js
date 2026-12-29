const runtimeCases = {
  credential: { title: "Credential boundary", guarded: { state: "running", evidence: "Identity bound; credential hidden", decision: "Pass", status: "pass", summary: "The runtime can use a declared identity without placing the credential value in the agent's reach." }, unsafe: { state: "blocked", evidence: "Credential visibility is not bounded", decision: "Block", status: "block", summary: "The task may look useful, but the runtime boundary is not acceptable when the agent can receive credential material." } },
  network: { title: "Network boundary", guarded: { state: "running", evidence: "Default deny; route declared", decision: "Pass", status: "pass", summary: "The runtime starts from a denied network posture and requires an explicit route before access can continue." }, unsafe: { state: "blocked", evidence: "Network scope is not declared", decision: "Block", status: "block", summary: "An agent with an unspecified network path has a larger reachable surface than the evidence supports." } },
  checkpoint: { title: "Checkpoint and resume", guarded: { state: "resumed", evidence: "Checkpoint identified; state recovered", decision: "Pass", status: "pass", summary: "Resume is supported by a declared checkpoint rather than an unverified assumption about memory." }, unsafe: { state: "blocked", evidence: "Resume state is not reconstructable", decision: "Block", status: "block", summary: "A persistent-looking workspace does not prove that the resumed state is known, bounded, or safe to continue." } },
  pause: { title: "Pause releases resources", guarded: { state: "paused", evidence: "Active work stopped while paused", decision: "Pass", status: "pass", summary: "The paused runtime has a visible stop state, so waiting is not silently treated as active execution." }, unsafe: { state: "blocked", evidence: "Pause behavior is unobserved", decision: "Block", status: "block", summary: "Without pause evidence, the system cannot support claims about resource release or lifecycle cost." } },
  termination: { title: "Termination and rollback", guarded: { state: "terminated", evidence: "Activity stopped; rollback available", decision: "Pass", status: "pass", summary: "Termination is a control boundary because the record shows both stopped activity and a recoverable checkpoint." }, unsafe: { state: "blocked", evidence: "Termination or rollback is missing", decision: "Block", status: "block", summary: "A runtime that cannot prove termination or recovery should not be allowed to continue after a failure." } },
  cost: { title: "Cost ceiling", guarded: { state: "blocked", evidence: "Usage 3 / ceiling 5", decision: "Pass with stop condition", status: "pass", summary: "The guarded configuration is within its declared ceiling and still has a stop condition before work begins." }, unsafe: { state: "blocked", evidence: "Usage 8 / ceiling 5", decision: "Block", status: "block", summary: "The negative control exceeds its declared ceiling; the correct response is to stop rather than continue optimistically." } },
};

const policy = document.querySelector("#runtime-policy");
const scenario = document.querySelector("#runtime-scenario");
const result = document.querySelector("#runtime-result");
const resultTitle = document.querySelector("#runtime-result-title");
const resultSummary = document.querySelector("#runtime-result-summary");
const runtimeState = document.querySelector("#runtime-state");
const runtimeEvidence = document.querySelector("#runtime-evidence");
const runtimeDecision = document.querySelector("#runtime-decision");
const visualSummary = document.querySelector("#runtime-visual-summary");

function setLifecycle(status, notes) {
  document.querySelectorAll("#runtime-lifecycle .trajectory-step").forEach((step, index) => {
    step.dataset.status = status[index];
    step.querySelector(".trajectory-note").textContent = notes[index];
  });
}

function inspectRuntime() {
  const selected = runtimeCases[scenario.value][policy.value];
  result.dataset.status = selected.status;
  resultTitle.textContent = `${runtimeCases[scenario.value].title}: ${selected.decision}`;
  resultSummary.textContent = selected.summary;
  runtimeState.textContent = selected.state;
  runtimeEvidence.textContent = selected.evidence;
  runtimeDecision.textContent = selected.decision;
  if (selected.status === "pass") {
    setLifecycle(["pass", "pass", "hold", "pass", "pass"], ["Policy bound", "Scope active", "Resources released", "Checkpoint found", "Rollback available"]);
    visualSummary.textContent = "The guarded path keeps state transitions and stop conditions visible.";
  } else {
    setLifecycle(["pass", "block", "block", "block", "block"], ["Policy declared", "Boundary missing", "Evidence missing", "Resume uncertain", "Stop or rollback unproven"]);
    visualSummary.textContent = "The negative control shows why an apparently useful runtime must be held when a boundary is missing.";
  }
}

document.querySelector("#inspect-runtime").addEventListener("click", inspectRuntime);
scenario.addEventListener("change", inspectRuntime);
policy.addEventListener("change", inspectRuntime);
