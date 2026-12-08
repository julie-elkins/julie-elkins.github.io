import assert from "node:assert/strict";
import test from "node:test";

import { createProviderDecision } from "../agent/provider-decision.js";

test("provider decision defaults to pending and offline", () => {
  const decision = createProviderDecision();

  assert.deepEqual(decision, {
    provider_decision_version: 1,
    decision: "provider_not_selected",
    status: "pending",
    prerequisites_complete: false,
    provider: "none",
    network: "disabled",
    browser_credentials: false,
    participant_testing_authorized: false,
    provider_connection_authorized: false,
    release_authorized: false,
  });
});

test("offline-only and no-live-interface decisions remain unauthorized", () => {
  for (const requestedDecision of ["offline_only", "no_live_interface"]) {
    const decision = createProviderDecision({
      decision: requestedDecision,
    });

    assert.equal(decision.status, "ready_for_owner_decision");
    assert.equal(decision.provider, "none");
    assert.equal(decision.provider_connection_authorized, false);
    assert.equal(decision.release_authorized, false);
  }
});

test("provider trial is blocked until every prerequisite is complete", () => {
  assert.throws(
    () =>
      createProviderDecision({
        decision: "private_provider_trial",
        humanGateStatus: "pending",
        accessibilityStatus: "ready_for_human_review",
        reviewPacketDecision: "pass_for_human_review",
      }),
    /requires completed human and accessibility review/,
  );
});

test("provider trial remains a decision for the owner after prerequisites", () => {
  const decision = createProviderDecision({
    decision: "private_provider_trial",
    humanGateStatus: "review_complete",
    accessibilityStatus: "ready_for_human_review",
    reviewPacketDecision: "pass_for_human_review",
  });

  assert.equal(decision.prerequisites_complete, true);
  assert.equal(decision.status, "ready_for_owner_decision");
  assert.equal(decision.provider, "not_selected");
  assert.equal(decision.provider_connection_authorized, false);
  assert.equal(decision.release_authorized, false);
});

test("provider decision rejects unsupported choices", () => {
  assert.throws(
    () => createProviderDecision({ decision: "connect_now" }),
    /Unsupported provider decision/,
  );
});
