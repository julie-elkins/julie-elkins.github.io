import { runTrainingCoachEvaluation } from "./training-coach.js";

function addText(documentRef, parent, tagName, text, className = "") {
  const element = documentRef.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function mountEvaluation(root) {
  const results = runTrainingCoachEvaluation();
  const passed = results.filter((result) => result.passed).length;
  addText(
    document,
    root.querySelector("[data-evaluation-summary]"),
    "p",
    `${passed}/${results.length} synthetic cases pass the expected route, citation, and review checks.`,
  );

  const tableBody = root.querySelector("[data-evaluation-results]");
  results.forEach((result) => {
    const row = document.createElement("tr");
    addText(document, row, "th", result.case_id, "coach-eval-id");
    addText(document, row, "td", result.case_type);
    addText(document, row, "td", result.expected_route);
    addText(document, row, "td", result.actual_route);
    addText(document, row, "td", result.actual_human_review);
    addText(document, row, "td", result.passed ? "Pass" : "Review", result.passed ? "coach-pass" : "coach-fail");
    tableBody.append(row);
  });
}

if (typeof document !== "undefined") {
  const root = document.querySelector("[data-training-coach-evaluation]");
  if (root) {
    mountEvaluation(root);
  }
}

export { mountEvaluation };
