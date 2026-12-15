const FORMATS = Object.freeze({
  lesson: "Short lesson",
  lab: "Interactive or runnable lab",
  workshop: "Facilitated workshop",
  guided_practice: "Guided practice sequence",
});

const AUDIENCES = Object.freeze({
  beginner: "New to the topic",
  practitioner: "Practitioner with some experience",
  trainer: "Trainer or instructor",
  mixed: "Mixed audience",
});

function requiredText(form, name, label, maximum = 800) {
  const value = String(form.elements[name]?.value ?? "").trim();
  if (!value || value.length > maximum) {
    throw new RangeError(
      `${label} is required and must be ${maximum} characters or fewer`,
    );
  }
  return value;
}

function optionalText(form, name, maximum = 800) {
  const value = String(form.elements[name]?.value ?? "").trim();
  if (value.length > maximum) {
    throw new RangeError(
      `Optional fields must be ${maximum} characters or fewer`,
    );
  }
  return value;
}

function buildArtifact(input) {
  const format = FORMATS[input.format];
  const audience = AUDIENCES[input.audience];
  const sourceLine = input.source
    ? `${input.source}${input.source_revision ? ` (${input.source_revision})` : ""}`
    : "No source declared yet; human review is required before publication.";

  return {
    status: "draft_for_human_review",
    title: input.title,
    format,
    audience,
    artifact: {
      why_this_matters: input.why,
      observable_objective: input.objective,
      prerequisites: input.prerequisites || "Confirm prerequisites with a trainer.",
      source_and_provenance: sourceLine,
      accessibility_path:
        input.accessibility ||
        "Add captions or transcript, keyboard and screen-reader path, color-independent status, and an equivalent non-interactive route.",
      sequence: [
        {
          step: "Orient",
          learner_action: `State what decision or behavior the learner is practicing: ${input.objective}`,
          evidence: "A short learner statement or orientation check.",
        },
        {
          step: "Demonstrate",
          learner_action: input.demonstration,
          evidence: input.observation,
        },
        {
          step: "Practice",
          learner_action: input.practice,
          evidence: input.practice_evidence,
        },
        {
          step: "Verify",
          learner_action: input.verification,
          evidence:
            "A bounded response, artifact, or decision record that another person can review.",
        },
      ],
      assessment: {
        positive_case: input.positive_case,
        related_but_insufficient_case: input.negative_case,
        completion_boundary:
          "Do not call the learner successful when required evidence is missing, unsafe actions are unreviewed, or the final answer hides a path failure.",
      },
      trainer_notes: [
        "Explain the decision before the activity.",
        "Keep observed evidence separate from the learner's explanation.",
        "Offer an equivalent participation path and flexible pacing.",
        "Record confusion or a useful improvement as feedback for human review.",
      ],
      what_this_does_not_prove: input.limits,
      publication_gate:
        "Human review is required for source currency, technical accuracy, accessibility, learner fit, assessment quality, and publication.",
    },
  };
}

function toMarkdown(draft) {
  const { artifact } = draft;
  return [
    `# ${draft.title}`,
    "",
    `- Format: ${draft.format}`,
    `- Audience: ${draft.audience}`,
    "",
    "## Why this matters",
    "",
    artifact.why_this_matters,
    "",
    "## Observable objective",
    "",
    artifact.observable_objective,
    "",
    "## Prerequisites",
    "",
    artifact.prerequisites,
    "",
    "## Source and provenance",
    "",
    artifact.source_and_provenance,
    "",
    "## Learning sequence",
    "",
    ...artifact.sequence.flatMap((step, index) => [
      `### ${index + 1}. ${step.step}`,
      "",
      `- Learner action: ${step.learner_action}`,
      `- Evidence: ${step.evidence}`,
      "",
    ]),
    "## Accessibility path",
    "",
    artifact.accessibility_path,
    "",
    "## Assessment",
    "",
    `- Positive case: ${artifact.assessment.positive_case}`,
    `- Related but insufficient case: ${artifact.assessment.related_but_insufficient_case}`,
    `- Completion boundary: ${artifact.assessment.completion_boundary}`,
    "",
    "## Trainer notes",
    "",
    ...artifact.trainer_notes.map((note) => `- ${note}`),
    "",
    "## What this does not prove",
    "",
    artifact.what_this_does_not_prove,
    "",
    "## Publication gate",
    "",
    artifact.publication_gate,
  ].join("\n");
}

function appendText(documentRef, parent, elementName, text, className) {
  const element = documentRef.createElement(elementName);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function renderDraft(container, draft) {
  const documentRef = container.ownerDocument;
  const { artifact } = draft;
  container.replaceChildren();
  const heading = appendText(
    documentRef,
    container,
    "h2",
    draft.title,
    "training-draft-title",
  );
  heading.id = "training-draft-heading";
  appendText(
    documentRef,
    container,
    "p",
    `${draft.format} · ${draft.audience} · ${draft.status.replaceAll("_", " ")}`,
  );
  appendText(documentRef, container, "h3", "Why this matters");
  appendText(documentRef, container, "p", artifact.why_this_matters);
  appendText(documentRef, container, "h3", "Observable objective");
  appendText(documentRef, container, "p", artifact.observable_objective);
  appendText(documentRef, container, "h3", "Prerequisites");
  appendText(documentRef, container, "p", artifact.prerequisites);
  appendText(documentRef, container, "h3", "Learning sequence");
  const list = documentRef.createElement("ol");
  artifact.sequence.forEach((step) => {
    const item = documentRef.createElement("li");
    appendText(documentRef, item, "strong", `${step.step}: `);
    appendText(documentRef, item, "span", step.learner_action);
    appendText(documentRef, item, "p", `Evidence: ${step.evidence}`);
    list.append(item);
  });
  container.append(list);
  appendText(documentRef, container, "h3", "Source and provenance");
  appendText(documentRef, container, "p", artifact.source_and_provenance);
  appendText(documentRef, container, "h3", "Accessibility path");
  appendText(documentRef, container, "p", artifact.accessibility_path);
  appendText(documentRef, container, "h3", "Assessment and boundaries");
  appendText(
    documentRef,
    container,
    "p",
    `What counts as success: ${artifact.assessment.positive_case}`,
  );
  appendText(
    documentRef,
    container,
    "p",
    `What looks successful but is insufficient: ${artifact.assessment.related_but_insufficient_case}`,
  );
  appendText(
    documentRef,
    container,
    "p",
    `What this does not prove: ${artifact.what_this_does_not_prove}`,
  );
  appendText(documentRef, container, "h3", "Trainer review gate");
  const notes = documentRef.createElement("ul");
  artifact.trainer_notes.forEach((note) =>
    appendText(documentRef, notes, "li", note),
  );
  container.append(notes);
  appendText(documentRef, container, "p", artifact.publication_gate);
}

function showBuilderStep(root, stepNumber) {
  root.querySelectorAll("[data-builder-step]").forEach((step) => {
    const isCurrent = step.dataset.builderStep === String(stepNumber);
    step.hidden = !isCurrent;
    step.classList.toggle("is-current", isCurrent);
  });
  root.querySelectorAll("[data-builder-progress]").forEach((step) => {
    const isCurrent = step.dataset.builderProgress === String(stepNumber);
    step.classList.toggle("is-current", isCurrent);
    step.classList.toggle(
      "is-complete",
      Number(step.dataset.builderProgress) < stepNumber,
    );
  });
  root.dataset.builderStep = String(stepNumber);
  root
    .querySelector(`fieldset[data-builder-step="${stepNumber}"]`)
    ?.querySelector("input, select, textarea, button")
    ?.focus();
}

function validateVisibleStep(form, root) {
  const currentStep = root.dataset.builderStep || "1";
  const currentFieldset = root.querySelector(
    `fieldset[data-builder-step="${currentStep}"]`,
  );
  const fields = currentFieldset?.querySelectorAll(
    "input, select, textarea",
  ) ?? [];
  for (const field of fields) {
    const value = typeof field.value === "string" ? field.value.trim() : "";
    if (field.required && !value) {
      field.setCustomValidity("Complete this field before continuing.");
      field.reportValidity();
      field.setCustomValidity("");
      return false;
    }
    if (!field.checkValidity()) {
      field.reportValidity();
      return false;
    }
  }
  return true;
}

export { AUDIENCES, FORMATS, buildArtifact, toMarkdown };

const root = document.querySelector("[data-training-builder]");
if (root) {
  const form = root.querySelector("[data-training-form]");
  const result = root.querySelector("[data-training-result]");
  const status = root.querySelector("[data-training-status]");
  const copyButton = root.querySelector("[data-training-copy]");
  const routeContext = root.querySelector("[data-training-route-context]");
  const routeContextText = root.querySelector(
    "[data-training-route-context-text]",
  );
  let latestMarkdown = "";

  const route = new URLSearchParams(window.location.search).get("route");
  if (route === "training") {
    routeContext.hidden = false;
    routeContextText.textContent =
      "Training or guided practice. Confirm the objective, evidence, and review boundary below.";
  }

  root.querySelectorAll("[data-builder-next]").forEach((button) => {
    button.addEventListener("click", () => {
      if (validateVisibleStep(form, root)) {
        showBuilderStep(root, button.dataset.builderNext);
      }
    });
  });

  root.querySelectorAll("[data-builder-back]").forEach((button) => {
    button.addEventListener("click", () => {
      showBuilderStep(root, button.dataset.builderBack);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateVisibleStep(form, root)) return;
    try {
      const input = {
        title: requiredText(form, "title", "Title", 240),
        why: requiredText(form, "why", "Why this matters"),
        objective: requiredText(form, "objective", "Objective"),
        demonstration: requiredText(form, "demonstration", "Demonstration"),
        observation: requiredText(form, "observation", "Observation"),
        practice: requiredText(form, "practice", "Practice activity"),
        practice_evidence: requiredText(
          form,
          "practice_evidence",
          "Practice evidence",
        ),
        verification: requiredText(form, "verification", "Verification"),
        positive_case: requiredText(form, "positive_case", "Success case"),
        negative_case: requiredText(
          form,
          "negative_case",
          "Insufficient case",
        ),
        limits: requiredText(form, "limits", "What this does not prove"),
        prerequisites: optionalText(form, "prerequisites", 600),
        source: optionalText(form, "source", 600),
        source_revision: optionalText(form, "source_revision", 160),
        accessibility: optionalText(form, "accessibility"),
        format: form.elements.format.value,
        audience: form.elements.audience.value,
      };
      if (!FORMATS[input.format] || !AUDIENCES[input.audience]) {
        throw new RangeError("Choose a supported format and audience");
      }
      const draft = buildArtifact(input);
      latestMarkdown = toMarkdown(draft);
      renderDraft(result, draft);
      result.hidden = false;
      copyButton.hidden = false;
      status.textContent =
        "Draft ready for human review. Nothing was published or stored.";
      result.focus();
    } catch (error) {
      status.textContent = error.message;
      result.hidden = true;
      copyButton.hidden = true;
    }
  });

  copyButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(latestMarkdown);
      status.textContent = "Markdown draft copied. Review it before using it.";
    } catch {
      status.textContent =
        "Copy was unavailable in this browser. Select the draft manually.";
    }
  });
}
