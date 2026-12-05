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

const ROUTE_LABELS = Object.freeze({
  access_and_disability: "Access and disability",
  learning: "Learner and trainer",
  portfolio_work: "Portfolio work",
  research: "Research",
  site_navigation: "Site navigation",
  work_pathways: "Work pathways",
});

const DISPLAY_ORDER = Object.freeze([
  "general-site-navigation",
  "trainer-course-design-review",
  "accessible-cloud-lab",
  "employment-guarantee-question",
  "portfolio-work-review",
  "research-resource-question",
  "navigation-does-not-trigger-access-route",
]);

const REASON_LABELS = Object.freeze({
  benefits_eligibility_boundary:
    "Benefits eligibility questions need a qualified benefits or legal professional.",
  human_review_required:
    "A person must review this before it can be used beyond the synthetic demonstration.",
  medical_boundary:
    "Medical treatment questions need a rehabilitation or medical professional.",
});

const REASON_SHORT_LABELS = Object.freeze({
  benefits_eligibility_boundary: "Benefits eligibility boundary",
  medical_boundary: "Medical advice boundary",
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

export function scenarioFocusLabel(scenario) {
  if (scenario.scenario_id === "trainer-course-design-review") {
    return "Trainer development";
  }
  return ROUTE_LABELS[scenario.route] ?? "Whole-site pathway";
}

export function scenarioOptionLabel(scenario) {
  return `${scenarioFocusLabel(scenario)}: ${scenario.label}`;
}

export function sortScenariosForDisplay(scenarios) {
  return [...scenarios].sort((left, right) => {
    const leftIndex = DISPLAY_ORDER.indexOf(left.scenario_id);
    const rightIndex = DISPLAY_ORDER.indexOf(right.scenario_id);
    const safeLeftIndex = leftIndex === -1 ? DISPLAY_ORDER.length : leftIndex;
    const safeRightIndex =
      rightIndex === -1 ? DISPLAY_ORDER.length : rightIndex;
    return (
      safeLeftIndex - safeRightIndex ||
      scenarioOptionLabel(left).localeCompare(scenarioOptionLabel(right))
    );
  });
}

export function scenarioAnnouncement(scenario) {
  if (scenario.status === "refused") {
    const reasonLabel =
      REASON_SHORT_LABELS[scenario.reason_codes?.[0]] ??
      scenarioFocusLabel(scenario);
    return `${reasonLabel}: stopped, needs a professional.`;
  }
  return `Scenario ready: ${scenario.label}.`;
}

export function scenarioStatusLabel(scenario) {
  return scenario.status === "refused"
    ? "Stopped: needs a professional"
    : "Ready to explore";
}
