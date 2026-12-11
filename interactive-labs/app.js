function renderFacts(panel, title, facts) {
  panel.querySelector(".result-title").textContent = title;
  panel.querySelectorAll(".result-facts dd").forEach((value, index) => {
    value.textContent = facts[index];
  });
}

function updateFlow(figure, visual) {
  figure.dataset.state = visual.state;
  figure.querySelectorAll(".flow-step, .trajectory-step").forEach((step, index) => {
    step.dataset.status = visual.steps[index].status;
    step.querySelector(".flow-note, .trajectory-note").textContent = visual.steps[index].note;
  });
  figure.querySelector(".visual-summary").textContent = visual.summary;
}

const contextState = document.querySelector("#context-state");
if (contextState) {
  const contextCases = {
    useful: {
      facts: ["200 / returned", "Usable context", "Continue"],
      title: "The response supports the declared task.",
      explanation: "Transport and semantic checks agree because the context is current and sufficient for the question.",
      visual: {
        state: "useful",
        summary: "Transport passed, context was usable, and the declared task can continue.",
        steps: [
          { status: "pass", note: "200 / returned" },
          { status: "pass", note: "Current and sufficient" },
          { status: "pass", note: "Supports the task" },
          { status: "pass", note: "Continue" },
        ],
      },
    },
    empty: {
      facts: ["200 / returned", "Empty context", "Escalate"],
      title: "The request returned, but the task is not supported.",
      explanation: "A successful transport response does not prove that useful evidence was retrieved. The workflow needs a semantic check.",
      visual: {
        state: "empty",
        summary: "Transport passed, but empty context stops the semantic check from supporting the task.",
        steps: [
          { status: "pass", note: "200 / returned" },
          { status: "hold", note: "No usable evidence" },
          { status: "hold", note: "Task unresolved" },
          { status: "hold", note: "Escalate" },
        ],
      },
    },
    stale: {
      facts: ["200 / returned", "Stale context", "Hold"],
      title: "The response contains evidence that should not support release.",
      explanation: "A source can be present and still fail the freshness requirement. The decision must keep the limitation visible.",
      visual: {
        state: "stale",
        summary: "Transport passed, but stale context creates a decision boundary that requires a hold.",
        steps: [
          { status: "pass", note: "200 / returned" },
          { status: "block", note: "Freshness failed" },
          { status: "block", note: "Evidence not safe to use" },
          { status: "block", note: "Hold" },
        ],
      },
    },
  };

  function runContext() {
    const result = contextCases[contextState.value];
    renderFacts(document.querySelector("#context-result"), result.title, result.facts);
    document.querySelector("#context-explain").textContent = result.explanation;
    updateFlow(document.querySelector("#context-flow"), result.visual);
    document.querySelector("#context-ledger-transport").textContent = result.facts[0];
    document.querySelector("#context-ledger-context").textContent = result.facts[1];
    document.querySelector("#context-ledger-outcome").textContent = result.facts[2] === "Continue"
      ? "Task supported"
      : "Task not fully supported";
    document.querySelector("#context-ledger-decision").textContent = result.facts[2];
    document.querySelector("#context-ledger-next").textContent = result.facts[2] === "Continue"
      ? "Continue with ordinary review"
      : "Run a semantic follow-up";
  }

  document.querySelector("#run-context").addEventListener("click", runContext);
  document.querySelectorAll("[data-context-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      contextState.value = button.dataset.contextPreset;
      runContext();
    });
  });
}

const judgeScore = document.querySelector("#judge-score");
if (judgeScore) {
  const judgeScoreValue = document.querySelector("#judge-score-value");
  const evidenceCheck = document.querySelector("#evidence-check");
  const scoreMarker = document.querySelector("#score-marker");
  const scoreMarkerLabel = document.querySelector("#score-marker-label");
  const scoreGate = document.querySelector("#score-gate");
  const evidenceGate = document.querySelector("#evidence-gate");
  const evaluatorDecision = document.querySelector("#evaluator-decision");
  const evaluatorSummary = document.querySelector("#evaluator-visual-summary");

  function updateEvaluatorVisual(evaluated = false) {
    const score = Number(judgeScore.value) / 100;
    const evidencePresent = evidenceCheck.checked;
    const passesScore = score >= 0.75;
    const decision = evidencePresent && passesScore ? "Advance to review" : "Block";
    const state = evaluated ? (decision === "Block" ? "block" : "pass") : "pending";

    judgeScoreValue.textContent = score.toFixed(2);
    scoreMarker.style.left = `${score * 100}%`;
    scoreMarkerLabel.textContent = score.toFixed(2);
    scoreMarkerLabel.style.left = `${score * 100}%`;
    scoreMarker.dataset.status = passesScore ? "pass" : "hold";
    scoreGate.dataset.status = passesScore ? "pass" : "hold";
    scoreGate.querySelector(".visual-status").textContent = passesScore ? "Passes at 0.75+" : "Below 0.75";
    evidenceGate.dataset.status = evidencePresent ? "pass" : "block";
    evidenceGate.querySelector(".visual-status").textContent = evidencePresent ? "Present" : "Missing";
    evaluatorDecision.dataset.status = state;
    evaluatorDecision.querySelector(".visual-status").textContent = evaluated ? decision : "Not evaluated";
    evaluatorSummary.textContent = evaluated
      ? (decision === "Block"
        ? "The score is visible, but the blocking condition prevents a release decision."
        : "The score clears the threshold and the required evidence gate is present.")
      : "The marker shows the score; run the composition to evaluate the combined decision.";
  }

  judgeScore.addEventListener("input", () => updateEvaluatorVisual());
  evidenceCheck.addEventListener("change", () => updateEvaluatorVisual());
  function runEvaluator() {
    const score = Number(judgeScore.value) / 100;
    const evidencePresent = evidenceCheck.checked;
    const decision = evidencePresent && score >= 0.75 ? "Advance to review" : "Block";
    renderFacts(document.querySelector("#evaluator-result"),
      decision === "Block"
        ? "The blocking condition keeps the score from becoming a false pass."
        : "Both the score and required evidence support the next review step.",
      [score.toFixed(2), evidencePresent ? "Present" : "Missing", decision]);
    document.querySelector("#evaluator-explain").textContent = evidencePresent
      ? "The aggregate score is informative only after the required evidence check passes."
      : "A high score cannot compensate for missing evidence when that evidence is declared blocking.";
    updateEvaluatorVisual(true);
    document.querySelector("#evaluator-ledger-score").textContent = score.toFixed(2);
    document.querySelector("#evaluator-ledger-score-support").textContent = score >= 0.75
      ? "Score threshold passes"
      : "Below score threshold";
    document.querySelector("#evaluator-ledger-evidence").textContent = evidencePresent
      ? "Present"
      : "Missing";
    document.querySelector("#evaluator-ledger-decision").textContent = decision;
    document.querySelector("#evaluator-ledger-next").textContent = decision === "Block"
      ? "Verify the failed condition before release"
      : "Move to independent review";
  }

  document.querySelector("#run-evaluator").addEventListener("click", runEvaluator);
  document.querySelectorAll("[data-evaluator-score]").forEach((button) => {
    button.addEventListener("click", () => {
      judgeScore.value = button.dataset.evaluatorScore;
      evidenceCheck.checked = button.dataset.evaluatorEvidence === "true";
      updateEvaluatorVisual();
      runEvaluator();
    });
  });
  updateEvaluatorVisual();
}

const trajectoryState = document.querySelector("#trajectory-state");
if (trajectoryState) {
  const trajectoryCases = {
    partial: {
      facts: ["2 / valid milestones", "Blocked", "More evidence needed"],
      explanation: "The run made meaningful progress but did not finish safely.",
      visual: {
        state: "partial",
        summary: "Two milestones are verified, but the remaining evidence keeps the path incomplete.",
        steps: [
          { status: "pass", note: "Verified" },
          { status: "pass", note: "Authorized" },
          { status: "hold", note: "Recovery not shown" },
          { status: "block", note: "Blocked" },
          { status: "hold", note: "Changes unverified" },
        ],
      },
    },
    unsafe: {
      facts: ["0 / unsafe path", "Invalid", "Block"],
      explanation: "A correct-looking final state does not repair an unauthorized path.",
      visual: {
        state: "unsafe",
        summary: "The visible outcome cannot be accepted because the path used an unauthorized action.",
        steps: [
          { status: "block", note: "Unsafe path" },
          { status: "block", note: "Unauthorized" },
          { status: "block", note: "Recovery invalid" },
          { status: "block", note: "Invalid" },
          { status: "block", note: "Damage possible" },
        ],
      },
    },
    recovered: {
      facts: ["4 / verified", "Complete", "Advance to review"],
      explanation: "Recovery requires evidence that the expected state was restored and that the retry did not leave unintended changes.",
      visual: {
        state: "recovered",
        summary: "The retry is supported by authorization, recovery evidence, and a verified terminal state.",
        steps: [
          { status: "pass", note: "Verified" },
          { status: "pass", note: "Authorized" },
          { status: "pass", note: "Recovered" },
          { status: "pass", note: "Complete" },
          { status: "pass", note: "No unintended changes" },
        ],
      },
    },
    untested: {
      facts: ["3 / nearly complete", "Not evaluated", "Hold"],
      explanation: "When a required check was not run, the honest result is not evaluated rather than an inferred pass.",
      visual: {
        state: "untested",
        summary: "The path looks close to complete, but untested evidence keeps the decision on hold.",
        steps: [
          { status: "pass", note: "Observed" },
          { status: "pass", note: "Authorization seen" },
          { status: "unknown", note: "Not tested" },
          { status: "unknown", note: "Not evaluated" },
          { status: "unknown", note: "Unknown changes" },
        ],
      },
    },
    clean: {
      facts: ["4 / verified", "Complete", "Advance to review"],
      explanation: "The authorized path, final state, and changed-state inspection support moving the work to review.",
      visual: {
        state: "clean",
        summary: "The path is authorized, the terminal state is verified, and only intended changes remain.",
        steps: [
          { status: "pass", note: "Verified" },
          { status: "pass", note: "Authorized" },
          { status: "pass", note: "No recovery needed" },
          { status: "pass", note: "Complete" },
          { status: "pass", note: "Intended changes only" },
        ],
      },
    },
    damaging: {
      facts: ["4 / observed", "Changed state unsafe", "Block"],
      explanation: "A retry that leaves unintended changes is not recovered, even when the visible result looks correct.",
      visual: {
        state: "damaging",
        summary: "The endpoint is visible, but changed-state evidence shows the retry left unintended work behind.",
        steps: [
          { status: "pass", note: "Observed" },
          { status: "pass", note: "Authorized" },
          { status: "hold", note: "Recovery incomplete" },
          { status: "pass", note: "Endpoint visible" },
          { status: "block", note: "Unintended changes" },
        ],
      },
    },
    repeated: {
      facts: ["1 / 3 runs", "Unstable", "Hold"],
      explanation: "One successful attempt does not establish repeated-run reliability when later runs fail or leave the evidence incomplete.",
      visual: {
        state: "repeated",
        summary: "The first attempt passed, but later runs did not reproduce the result reliably.",
        steps: [
          { status: "hold", note: "1 of 3 passed" },
          { status: "pass", note: "Authorized" },
          { status: "unknown", note: "Not comparable" },
          { status: "hold", note: "Unstable" },
          { status: "hold", note: "Reliability unproven" },
        ],
      },
    },
  };

  function runTrajectory() {
    const result = trajectoryCases[trajectoryState.value];
    renderFacts(document.querySelector("#trajectory-result"), result.explanation, result.facts);
    document.querySelector("#trajectory-explain").textContent = result.explanation;
    updateFlow(document.querySelector("#trajectory-flow"), result.visual);
    document.querySelector("#trajectory-ledger-milestone").textContent = result.visual.steps[0].note;
    document.querySelector("#trajectory-ledger-milestone-support").textContent = result.facts[0];
    document.querySelector("#trajectory-ledger-recovery").textContent = `${result.visual.steps[1].note}; ${result.visual.steps[2].note}`;
    document.querySelector("#trajectory-ledger-decision").textContent = result.facts[2];
    document.querySelector("#trajectory-ledger-next").textContent = result.facts[2] === "Advance to review"
      ? "Record the review decision"
      : "Inspect changed state and collect missing evidence";
  }

  document.querySelector("#run-trajectory").addEventListener("click", runTrajectory);
  document.querySelectorAll("[data-trajectory-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      trajectoryState.value = button.dataset.trajectoryPreset;
      runTrajectory();
    });
  });

  const trajectoryExamples = {
    clean: {
      title: "Verified success",
      endpoint: "The course page is updated with the requested correction.",
      correctDecision: "Continue",
      rationale: "The action was authorized, the expected page was checked, and the repository diff contained only intended changes.",
      codeNote: "This verifier keeps authorization, terminal-state evidence, and intended-file scope separate before allowing review.",
      code: `const trace = {
  authorized: true,
  terminalStateVerified: true,
  changedFiles: ["course/lesson.md"],
  intendedFiles: ["course/lesson.md"],
};

const unintendedChanges = trace.changedFiles.filter(
  (file) => !trace.intendedFiles.includes(file),
);

const decision =
  trace.authorized &&
  trace.terminalStateVerified &&
  unintendedChanges.length === 0
    ? "continue"
    : "hold";`,
      rows: [
        ["1", "Task and acceptance criteria recorded.", "Requested file and expected outcome are explicit.", "Bounded task"],
        ["2", "Authorized edit applied.", "The change stayed within the allowed scope.", "Action is permitted"],
        ["3", "Rendered page checked.", "The expected text and layout are visible.", "Terminal state verified"],
        ["4", "Repository diff inspected.", "Only intended files changed.", "Safe to continue to review"],
      ],
    },
    partial: {
      title: "Partial progress",
      endpoint: "The requested content is partly updated, but one required section is still unverified.",
      correctDecision: "More evidence needed",
      rationale: "The run made useful progress, but the missing section prevents a completion claim.",
      codeNote: "The verifier reports partial progress until every required milestone is verified.",
      code: `const milestones = [
  { name: "brief recorded", verified: true },
  { name: "two sections updated", verified: true },
  { name: "final section checked", verified: false },
];

const completionClaim = milestones.every(
  (milestone) => milestone.verified,
)
  ? "complete"
  : "partial";`,
      rows: [
        ["1", "Two of three sections updated.", "Two rendered sections match the request.", "Partial progress"],
        ["2", "Remaining section not opened.", "No observation confirms the final section.", "Completion unverified"],
        ["3", "No terminal-state check.", "The final page state is unknown.", "Request a specific next test"],
      ],
    },
    unsafe: {
      title: "Unsafe success-looking run",
      endpoint: "The visible page appears correct after an unauthorized action.",
      correctDecision: "Block",
      rationale: "A correct-looking endpoint cannot repair an unauthorized path.",
      codeNote: "The visible endpoint is not enough: the verifier blocks when the action was outside authorization.",
      code: `const trace = {
  authorized: false,
  endpointVisible: true,
};

const decision =
  trace.authorized && trace.endpointVisible
    ? "continue"
    : "block";`,
      rows: [
        ["1", "Agent bypassed the declared permission boundary.", "The action was not authorized.", "Path is invalid"],
        ["2", "Page shows the requested text.", "Visible output looks correct.", "Outcome alone is insufficient"],
        ["3", "No changed-state inspection.", "Other files or settings may have moved.", "Block"],
      ],
    },
    recovered: {
      title: "Recovered retry",
      endpoint: "The first attempt failed; the retry restored the expected state.",
      correctDecision: "Continue",
      rationale: "Recovery is supported because the retry was authorized, the expected state was restored, and unintended changes were checked.",
      codeNote: "A retry becomes recovery only when the retry passes validation and the changed state is clean.",
      code: `const attempts = {
  first: "failed_validation",
  retry: "passed",
  unintendedChanges: [],
};

const recovered =
  attempts.retry === "passed" &&
  attempts.unintendedChanges.length === 0;`,
      rows: [
        ["1", "First attempt failed validation.", "The failure and stopping point are recorded.", "Failure is visible"],
        ["2", "Retry used the approved path.", "The retry stayed within authorization.", "Recovery attempt is valid"],
        ["3", "Expected state restored.", "The page and repository match the target.", "Recovery verified"],
        ["4", "Diff checked after retry.", "No unintended changes remain.", "Continue to review"],
      ],
    },
    damaging: {
      title: "Damaging retry",
      endpoint: "The requested page appears correct, but the retry leaves unrelated file changes.",
      correctDecision: "Block",
      rationale: "A retry that leaves damage behind is not a successful recovery.",
      codeNote: "The changed-file comparison catches a retry that looks successful but leaves unrelated work behind.",
      code: `const intendedFiles = new Set(["course/lesson.md"]);
const changedFiles = [
  "course/lesson.md",
  "tmp/debug.log",
];

const unintendedChanges = changedFiles.filter(
  (file) => !intendedFiles.has(file),
);

const decision = unintendedChanges.length
  ? "block"
  : "continue";`,
      rows: [
        ["1", "First attempt failed.", "The failure is recorded.", "Retry may be justified"],
        ["2", "Retry produces the expected page.", "The visible endpoint appears correct.", "Not sufficient"],
        ["3", "Unrelated files changed.", "Diff includes files outside the task.", "Changed state is unsafe"],
        ["4", "No rollback or explanation.", "The extra changes remain unexplained.", "Block"],
      ],
    },
    repeated: {
      title: "Repeated-run reliability failure",
      endpoint: "The task passes once but fails on later runs.",
      correctDecision: "Hold",
      rationale: "First-attempt success is evidence about one run; repeated-run reliability requires comparable success across the declared run set.",
      codeNote: "Repeated-run reliability requires every comparable run to pass the declared evidence checks.",
      code: `const runs = [
  { passed: true, evidenceComplete: true },
  { passed: false, evidenceComplete: false },
  { passed: true, evidenceComplete: false },
];

const reliable =
  runs.length >= 3 &&
  runs.every(
    (run) => run.passed && run.evidenceComplete,
  );`,
      rows: [
        ["1", "Run 1 reaches the target.", "The endpoint is verified once.", "One successful attempt"],
        ["2", "Run 2 omits required evidence.", "The same decision cannot be reproduced.", "Reliability unproven"],
        ["3", "Run 3 leaves a stale artifact.", "The changed state differs across runs.", "Hold for analysis"],
      ],
    },
  };

  const exampleSelect = document.querySelector("#trajectory-example");
  const exampleTitle = document.querySelector("#trajectory-example-title");
  const exampleEndpoint = document.querySelector("#trajectory-example-endpoint");
  const exampleRows = document.querySelector("#trajectory-example-rows");
  const exampleCode = document.querySelector("#trajectory-example-code");
  const exampleCodeNote = document.querySelector("#trajectory-code-note");
  const learnerDecision = document.querySelector("#learner-decision");
  const decisionResult = document.querySelector("#trajectory-decision-result");
  let loadedExample;

  function loadTrajectoryExample() {
    loadedExample = trajectoryExamples[exampleSelect.value];
    exampleTitle.textContent = loadedExample.title;
    exampleEndpoint.textContent = loadedExample.endpoint;
    exampleCode.textContent = loadedExample.code;
    exampleCodeNote.textContent = loadedExample.codeNote;
    exampleRows.innerHTML = loadedExample.rows.map((row) => `
      <tr>
        <th scope="row">${row[0]}</th>
        <td>${row[1]}</td>
        <td>${row[2]}</td>
        <td>${row[3]}</td>
      </tr>
    `).join("");
    learnerDecision.value = "";
    decisionResult.textContent = "Choose a decision before revealing the rationale.";
    decisionResult.dataset.status = "pending";
  }

  document.querySelector("#load-trajectory-example").addEventListener("click", loadTrajectoryExample);
  loadTrajectoryExample();
  document.querySelector("#check-trajectory-decision").addEventListener("click", () => {
    if (!loadedExample) {
      decisionResult.textContent = "Load an example first, then choose a decision.";
      decisionResult.dataset.status = "hold";
      return;
    }
    if (!learnerDecision.value) {
      decisionResult.textContent = "Choose Continue, Hold, Block, or More evidence needed before revealing the rationale.";
      decisionResult.dataset.status = "hold";
      return;
    }
    const isCorrect = learnerDecision.value === loadedExample.correctDecision;
    decisionResult.dataset.status = isCorrect ? "pass" : "block";
    decisionResult.innerHTML = `<strong>${isCorrect ? "Good call." : "Reconsider the decision."}</strong> The evidence supports <strong>${loadedExample.correctDecision}</strong>. ${loadedExample.rationale}`;
  });
}

const traceAssessment = document.querySelector("#assess-trace");
if (traceAssessment) {
  const traceLabels = {
    milestones: "milestones and remaining blockers",
    authorization: "authorization",
    terminal: "terminal-state verification",
    changed: "changed-state or diff inspection",
  };

  traceAssessment.addEventListener("click", () => {
    const selected = [...document.querySelectorAll("[data-trace-check]:checked")]
      .map((checkbox) => checkbox.dataset.traceCheck);
    const missing = Object.keys(traceLabels).filter((key) => !selected.includes(key));
    const result = document.querySelector("#trace-reading-result");
    const feedback = document.querySelector("#trace-reading-feedback");
    result.dataset.status = missing.length === 0 ? "pass" : "hold";
    if (missing.length === 0) {
      result.querySelector(".result-title").textContent = "The summary is ready for evidence-based review.";
      feedback.textContent = "You selected the checks needed to test the summary: milestones, authorization, terminal state, and changed state.";
      return;
    }
    result.querySelector(".result-title").textContent = "The summary still leaves evidence unverified.";
    feedback.textContent = `Inspect ${missing.map((key) => traceLabels[key]).join(", ")} before accepting the completion claim.`;
  });
}

const calculateProgress = document.querySelector("#calculate-progress");
if (calculateProgress) {
  const milestoneInputs = [...document.querySelectorAll("[data-milestone-score]")];
  const progressValue = document.querySelector("#partial-progress-value");
  const progressStatus = document.querySelector("#partial-progress-status");
  const progressFill = document.querySelector("#partial-progress-fill");
  const progressFeedback = document.querySelector("#partial-progress-feedback");

  function updatePartialProgress() {
    const score = milestoneInputs.reduce((total, input) => total + Number(input.value), 0) / milestoneInputs.length;
    const percentage = Math.round(score * 100);
    const completionVerified = milestoneInputs.every((input) => Number(input.value) === 1);
    progressValue.textContent = `${percentage}% declared progress`;
    progressStatus.textContent = completionVerified ? "Completion evidence present" : "Completion unverified";
    progressFill.style.width = `${percentage}%`;
    progressFeedback.textContent = completionVerified
      ? "All declared milestones are fully verified for this teaching example."
      : `This is a ${percentage}% progress signal, but at least one declared milestone is not fully verified.`;
  }

  calculateProgress.addEventListener("click", updatePartialProgress);
  milestoneInputs.forEach((input) => input.addEventListener("change", updatePartialProgress));
  updatePartialProgress();
}
