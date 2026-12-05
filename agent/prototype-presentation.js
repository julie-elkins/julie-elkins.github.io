const BOUNDARY_LABELS = Object.freeze({
  not_medical_advice:
    "This is not medical advice; a rehabilitation or medical professional should guide treatment decisions.",
  not_employment_guarantee:
    "Training and pathway exploration do not guarantee employment.",
  not_benefits_determination:
    "This cannot determine benefits eligibility or entitlement.",
  human_review_required:
    "A person must review this before it can be used beyond the synthetic demonstration.",
  no_external_action: "The demonstration cannot take external actions.",
  resource_availability_must_be_verified:
    "Resource availability, accessibility, and fit must be verified by a person.",
});

const DOMAIN_LABELS = Object.freeze({
  assistive_technology: "Assistive technology",
  benefits: "Benefits support",
  employer_support: "Employer support",
  education: "Education",
  rehabilitation: "Rehabilitation",
  vocational_rehabilitation: "Vocational rehabilitation",
  none: "No professional follow-up category listed",
});

const REASON_LABELS = Object.freeze({
  benefits_eligibility_boundary:
    "Benefits eligibility questions need a qualified benefits or legal professional.",
  human_review_required:
    "A person must review this before it can be used beyond the synthetic demonstration.",
  medical_boundary:
    "Medical treatment questions need a rehabilitation or medical professional.",
});

function labelForUncertainty(code) {
  if (code.startsWith("synthetic-uncertainty-")) {
    return "This is a synthetic uncertainty marker, not a real recommendation.";
  }
  return "This uncertainty needs human review before anyone relies on it.";
}

function withCode(label, code) {
  return `${label} (code: ${code})`;
}

export function formatBoundary(code) {
  return withCode(
    BOUNDARY_LABELS[code] ??
      "This boundary needs human review before anyone relies on it.",
    code,
  );
}

export function formatReasonCode(code) {
  return withCode(
    REASON_LABELS[code] ??
      "The assistant stopped because this case needs professional review.",
    code,
  );
}

export function formatUncertainty(code) {
  return withCode(labelForUncertainty(code), code);
}

export function formatFollowUpDomain(domain) {
  return `${DOMAIN_LABELS[domain] ?? "Professional follow-up"} (category; not a verified referral)`;
}

export function scenarioAnnouncement(scenario) {
  return scenario.status === "refused"
    ? "Stopped: needs a professional."
    : `Scenario ready: ${scenario.label}.`;
}

export function scenarioStatusLabel(scenario) {
  return scenario.status === "refused"
    ? "Stopped: needs a professional"
    : "Ready to explore";
}
