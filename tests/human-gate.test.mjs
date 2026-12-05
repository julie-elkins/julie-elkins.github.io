import assert from "node:assert/strict";
import test from "node:test";

import {
  createHumanGateRecord,
  REQUIRED_HUMAN_PERSPECTIVES,
} from "../agent/human-gate.js";

const passingDecisions = Object.fromEntries(
  REQUIRED_HUMAN_PERSPECTIVES.map((roleId) => [
    roleId,
    { outcome: "accept", finding_codes: [] },
  ]),
);

test("human gate starts pending with all three required perspectives", () => {
  const record = createHumanGateRecord();

  assert.equal(record.status, "pending");
  assert.deepEqual(
    record.perspectives.map((perspective) => perspective.role_id),
    REQUIRED_HUMAN_PERSPECTIVES,
  );
  assert.ok(record.perspectives.every((perspective) => perspective.required));
  assert.equal(record.participant_testing_authorized, false);
  assert.equal(record.provider_connection_authorized, false);
  assert.equal(record.release_authorized, false);
});

test("complete perspectives produce review completion but not authorization", () => {
  const record = createHumanGateRecord(passingDecisions);

  assert.equal(record.status, "review_complete");
  assert.equal(record.participant_testing_authorized, false);
  assert.equal(record.provider_connection_authorized, false);
  assert.equal(record.release_authorized, false);
});

test("one requested change blocks the gate", () => {
  const record = createHumanGateRecord({
    ...passingDecisions,
    assistive_technology_or_rehabilitation: {
      outcome: "changes_requested",
      finding_codes: ["accessibility", "interaction"],
    },
  });

  assert.equal(record.status, "blocked");
  assert.deepEqual(
    record.perspectives[1].finding_codes,
    ["accessibility", "interaction"],
  );
});

test("gate rejects unknown roles, fields, and finding codes", () => {
  assert.throws(
    () =>
      createHumanGateRecord({
        unknown_role: { outcome: "accept" },
      }),
    /Unknown human-gate perspectives/,
  );
  assert.throws(
    () =>
      createHumanGateRecord({
        portfolio_owner: {
          outcome: "accept",
          personal_note: "must not enter the record",
        },
      }),
    /unsupported human-gate fields/,
  );
  assert.throws(
    () =>
      createHumanGateRecord({
        portfolio_owner: {
          outcome: "accept",
          finding_codes: ["free_text"],
        },
      }),
    /unsupported finding code/,
  );
});
