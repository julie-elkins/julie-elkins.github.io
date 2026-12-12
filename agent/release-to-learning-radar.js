export const SYNTHETIC_QUEUE = Object.freeze([
  {
    origin: "aws-official-docs",
    tier: "confirmed",
    state: "review_required",
    target: "AWS AI course",
    action: "Verify the official source and affected claims.",
  },
  {
    origin: "anthropic-official-docs",
    tier: "confirmed",
    state: "not_evaluated",
    target: "Agent evaluation guide",
    action: "Obtain sufficient metadata before deciding whether anything changed.",
  },
  {
    origin: "linkedin-lead-001",
    tier: "lead",
    state: "review_required",
    target: "Agent evaluation guide",
    action: "Use the post only to find and verify the authoritative source.",
  },
]);

function addText(documentRef, parent, tagName, text, className = "") {
  const element = documentRef.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

export function renderSyntheticQueue(documentRef, output) {
  output.replaceChildren();

  addText(documentRef, output, "p", "Synthetic review queue", "callout-label");
  addText(
    documentRef,
    output,
    "p",
    "This fixture contains metadata only. The queue stops before any learning content is edited or published.",
  );

  const list = documentRef.createElement("div");
  list.className = "release-learning-queue";
  list.setAttribute("role", "list");
  for (const item of SYNTHETIC_QUEUE) {
    const card = documentRef.createElement("article");
    card.className = "release-learning-item";
    card.setAttribute("role", "listitem");
    addText(documentRef, card, "h3", item.origin);
    const facts = documentRef.createElement("dl");
    facts.className = "release-learning-facts";
    for (const [label, value] of [
      ["Evidence tier", item.tier],
      ["State", item.state],
      ["Affected target", item.target],
      ["Next human action", item.action],
    ]) {
      const wrapper = documentRef.createElement("div");
      addText(documentRef, wrapper, "dt", label);
      addText(documentRef, wrapper, "dd", value);
      facts.append(wrapper);
    }
    card.append(facts);
    list.append(card);
  }
  output.append(list);
  addText(
    documentRef,
    output,
    "p",
    "Decision: REVIEW_REQUIRED · human checkpoint required · publication authorized: false",
    "release-learning-decision",
  );
}

export function mountReleaseToLearningRadar(documentRef = document) {
  const button = documentRef.querySelector("[data-release-learning-run]");
  const output = documentRef.querySelector("[data-release-learning-output]");
  if (!button || !output) return;

  button.addEventListener("click", () => {
    renderSyntheticQueue(documentRef, output);
    output.hidden = false;
    button.setAttribute("aria-expanded", "true");
  });
}

if (typeof document !== "undefined") {
  mountReleaseToLearningRadar();
}
