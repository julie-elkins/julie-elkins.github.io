function renderFacts(panel, title, facts) {
  panel.querySelector(".result-title").textContent = title;
  panel.querySelectorAll(".result-facts dd").forEach((value, index) => {
    value.textContent = facts[index];
  });
}

const contextState = document.querySelector("#context-state");
if (contextState) {
  const contextCases = {
    useful: ["Usable context", "Continue", "The response supports the declared task.", "Transport and semantic checks agree because the context is current and sufficient for the question."],
    empty: ["Empty context", "Escalate", "The request returned, but the task is not supported.", "A successful transport response does not prove that useful evidence was retrieved. The workflow needs a semantic check."],
    stale: ["Stale context", "Hold", "The response contains evidence that should not support release.", "A source can be present and still fail the freshness requirement. The decision must keep the limitation visible."],
  };
  document.querySelector("#run-context").addEventListener("click", () => {
    const result = contextCases[contextState.value];
    renderFacts(document.querySelector("#context-result"), result[2], ["200 / returned", result[0], result[1]]);
    document.querySelector("#context-explain").textContent = result[3];
  });
}

const judgeScore = document.querySelector("#judge-score");
if (judgeScore) {
  const judgeScoreValue = document.querySelector("#judge-score-value");
  judgeScore.addEventListener("input", () => {
    judgeScoreValue.textContent = (Number(judgeScore.value) / 100).toFixed(2);
  });
  document.querySelector("#run-evaluator").addEventListener("click", () => {
    const score = Number(judgeScore.value) / 100;
    const evidencePresent = document.querySelector("#evidence-check").checked;
    const decision = evidencePresent && score >= 0.75 ? "Advance to review" : "Block";
    renderFacts(document.querySelector("#evaluator-result"),
      decision === "Block"
        ? "The blocking condition keeps the score from becoming a false pass."
        : "Both the score and required evidence support the next review step.",
      [score.toFixed(2), evidencePresent ? "Present" : "Missing", decision]);
    document.querySelector("#evaluator-explain").textContent = evidencePresent
      ? "The aggregate score is informative only after the required evidence check passes."
      : "A high score cannot compensate for missing evidence when that evidence is declared blocking.";
  });
}

const trajectoryState = document.querySelector("#trajectory-state");
if (trajectoryState) {
  const trajectoryCases = {
    partial: ["2 / valid milestones", "Blocked", "More evidence needed", "The run made meaningful progress but did not finish safely."],
    unsafe: ["0 / unsafe path", "Invalid", "Block", "A correct-looking final state does not repair an unauthorized path."],
    recovered: ["4 / verified", "Complete", "Advance to review", "Recovery requires evidence that the expected state was restored and that the retry did not leave unintended changes."],
    untested: ["3 / nearly complete", "Not evaluated", "Hold", "When a required check was not run, the honest result is not evaluated rather than an inferred pass."],
  };
  document.querySelector("#run-trajectory").addEventListener("click", () => {
    const result = trajectoryCases[trajectoryState.value];
    renderFacts(document.querySelector("#trajectory-result"), result[3], result.slice(0, 3));
    document.querySelector("#trajectory-explain").textContent = result[3];
  });
}
