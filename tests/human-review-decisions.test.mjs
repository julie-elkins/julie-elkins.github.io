import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import { createHumanGateRecord } from "../agent/human-gate.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("human review decisions record owner and assistive-technology accepts", async () => {
  const decisions = JSON.parse(
    await readFile(
      path.join(root, "agent", "human-review-decisions.json"),
      "utf8",
    ),
  );
  const gate = createHumanGateRecord(decisions.decisions);

  assert.equal(decisions.data_class, "metadata_only");
  assert.equal(gate.status, "pending");
  assert.equal(
    gate.perspectives.find(
      (perspective) => perspective.role_id === "portfolio_owner",
    ).outcome,
    "accept",
  );
  assert.equal(
    gate.perspectives.find(
      (perspective) =>
        perspective.role_id === "assistive_technology_or_rehabilitation",
    ).outcome,
    "accept",
  );
  assert.equal(
    gate.perspectives.find(
      (perspective) => perspective.role_id === "relevant_lived_experience",
    ).outcome,
    "pending",
  );
});

test("human review decisions cannot authorize release", async () => {
  const decisions = JSON.parse(
    await readFile(
      path.join(root, "agent", "human-review-decisions.json"),
      "utf8",
    ),
  );

  assert.equal(decisions.human_gate.participant_testing_authorized, false);
  assert.equal(decisions.human_gate.provider_connection_authorized, false);
  assert.equal(decisions.human_gate.release_authorized, false);
});
