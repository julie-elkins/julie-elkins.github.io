const ALLOWED_DECISIONS = new Set([
  "provider_not_selected",
  "offline_only",
  "private_provider_trial",
  "no_live_interface",
]);

export function createProviderDecision({
  decision = "provider_not_selected",
  humanGateStatus = "pending",
  accessibilityStatus = "blocked",
  reviewPacketDecision = "blocked",
} = {}) {
  if (!ALLOWED_DECISIONS.has(decision)) {
    throw new RangeError("Unsupported provider decision");
  }

  const prerequisitesComplete =
    humanGateStatus === "review_complete" &&
    accessibilityStatus === "ready_for_human_review" &&
    reviewPacketDecision === "pass_for_human_review";

  if (decision === "private_provider_trial" && !prerequisitesComplete) {
    throw new Error(
      "Private provider trial requires completed human and accessibility review",
    );
  }

  return {
    provider_decision_version: 1,
    decision,
    status:
      decision === "provider_not_selected"
        ? "pending"
        : "ready_for_owner_decision",
    prerequisites_complete: prerequisitesComplete,
    provider: decision === "private_provider_trial" ? "not_selected" : "none",
    network: "disabled",
    browser_credentials: false,
    participant_testing_authorized: false,
    provider_connection_authorized: false,
    release_authorized: false,
  };
}
