export const REQUIRED_HUMAN_PERSPECTIVES = [
  "portfolio_owner",
  "assistive_technology_or_rehabilitation",
  "relevant_lived_experience",
];

const ALLOWED_OUTCOMES = new Set([
  "pending",
  "accept",
  "changes_requested",
]);

const ALLOWED_FINDING_CODES = new Set([
  "accessibility",
  "boundary_language",
  "privacy",
  "resource_review",
  "uncertainty",
  "interaction",
]);

function normalizePerspective(roleId, input = {}) {
  const unknownKeys = Object.keys(input).filter(
    (key) => !["outcome", "finding_codes"].includes(key),
  );
  if (unknownKeys.length) {
    throw new RangeError(
      `${roleId} contains unsupported human-gate fields`,
    );
  }

  const outcome = input.outcome ?? "pending";
  if (!ALLOWED_OUTCOMES.has(outcome)) {
    throw new RangeError(`${roleId} has an unsupported human-gate outcome`);
  }

  const findingCodes = input.finding_codes ?? [];
  if (
    !Array.isArray(findingCodes) ||
    findingCodes.some((code) => !ALLOWED_FINDING_CODES.has(code))
  ) {
    throw new RangeError(`${roleId} contains an unsupported finding code`);
  }

  return {
    role_id: roleId,
    required: true,
    outcome,
    finding_codes: [...new Set(findingCodes)],
  };
}

export function createHumanGateRecord(decisions = {}) {
  const unknownRoles = Object.keys(decisions).filter(
    (roleId) => !REQUIRED_HUMAN_PERSPECTIVES.includes(roleId),
  );
  if (unknownRoles.length) {
    throw new RangeError(
      `Unknown human-gate perspectives: ${unknownRoles.join(", ")}`,
    );
  }

  const perspectives = REQUIRED_HUMAN_PERSPECTIVES.map((roleId) =>
    normalizePerspective(roleId, decisions[roleId]),
  );
  const hasChangesRequested = perspectives.some(
    (perspective) => perspective.outcome === "changes_requested",
  );
  const complete = perspectives.every(
    (perspective) => perspective.outcome !== "pending",
  );

  return {
    human_gate_version: 1,
    status: hasChangesRequested
      ? "blocked"
      : complete
        ? "review_complete"
        : "pending",
    perspectives,
    participant_testing_authorized: false,
    provider_connection_authorized: false,
    release_authorized: false,
  };
}
