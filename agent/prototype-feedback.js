const ALLOWED_HELPFULNESS = new Set([
  "helpful",
  "mixed",
  "not_helpful",
]);

const ALLOWED_ACCESSIBILITY_SIGNALS = new Set([
  "clear",
  "confusing",
  "inaccessible",
  "too_fast",
  "too_much_information",
]);

const ALLOWED_BOUNDARY_SIGNALS = new Set([
  "boundary_visible",
  "boundary_needs_review",
]);

const ALLOWED_REASON_CODES = new Set([
  "medical_boundary",
  "benefits_boundary",
  "employment_boundary",
  "privacy_boundary",
  "uncertainty_visible",
  "accessibility_issue",
]);

function allowedValues(values, allowed, fieldName) {
  if (!Array.isArray(values)) {
    throw new TypeError(`${fieldName} must be an array`);
  }

  const uniqueValues = [...new Set(values)];
  if (uniqueValues.some((value) => !allowed.has(value))) {
    throw new RangeError(`${fieldName} contains an unsupported value`);
  }
  return uniqueValues;
}

export function createRedactedFeedback(input = {}) {
  const feedback = {
    schema_version: 1,
    scenario_id: input.scenario_id,
    helpfulness: input.helpfulness,
    accessibility_signals: allowedValues(
      input.accessibility_signals ?? [],
      ALLOWED_ACCESSIBILITY_SIGNALS,
      "accessibility_signals",
    ),
    boundary_signals: allowedValues(
      input.boundary_signals ?? [],
      ALLOWED_BOUNDARY_SIGNALS,
      "boundary_signals",
    ),
    reason_codes: allowedValues(
      input.reason_codes ?? [],
      ALLOWED_REASON_CODES,
      "reason_codes",
    ),
  };

  if (typeof feedback.scenario_id !== "string" || !feedback.scenario_id) {
    throw new TypeError("scenario_id is required");
  }
  if (!ALLOWED_HELPFULNESS.has(feedback.helpfulness)) {
    throw new RangeError("helpfulness contains an unsupported value");
  }

  return feedback;
}

function checkedValues(form, name) {
  return [...form.querySelectorAll(`input[name="${name}"]:checked`)].map(
    (input) => input.value,
  );
}

export function readFeedbackForm(form) {
  return createRedactedFeedback({
    scenario_id: form.elements.namedItem("scenario_id").value,
    helpfulness: form.elements.namedItem("helpfulness").value,
    accessibility_signals: checkedValues(form, "accessibility_signals"),
    boundary_signals: checkedValues(form, "boundary_signals"),
    reason_codes: checkedValues(form, "reason_codes"),
  });
}

export function mountFeedbackForm(form, output) {
  const submit = (event) => {
    event.preventDefault();
    const feedback = readFeedbackForm(form);
    output.replaceChildren();
    const message = output.ownerDocument.createElement("p");
    message.textContent =
      "Redacted review signal prepared in memory. It was not stored or sent.";
    output.append(message);
    output.dataset.feedbackArtifact = JSON.stringify(feedback);
  };

  form.addEventListener("submit", submit);
  return submit;
}
