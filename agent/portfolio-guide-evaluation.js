import { runPortfolioEvaluation } from "./portfolio-guide.js";

const root = document.querySelector("[data-portfolio-evaluation]");
if (root) {
  const cases = runPortfolioEvaluation();
  const passed = cases.filter((item) => item.passed).length;
  root.querySelector("[data-portfolio-evaluation-summary]").textContent =
    `${passed}/${cases.length} bounded cases pass`;
  root.querySelector("[data-portfolio-evaluation-results]").innerHTML = cases
    .map(
      (item) =>
        `<li><strong>${item.passed ? "PASS" : "REVIEW"}</strong> — ${item.id}: ${item.prompt}</li>`,
    )
    .join("");
}
