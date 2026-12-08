import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import { createRedactedFeedback } from "../agent/prototype-feedback.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("feedback keeps only approved metadata", () => {
  const feedback = createRedactedFeedback({
    scenario_id: "accessible-ai-learning",
    helpfulness: "mixed",
    accessibility_signals: ["clear", "too_much_information", "clear"],
    boundary_signals: ["boundary_visible"],
    reason_codes: ["uncertainty_visible"],
    prompt: "must not enter the artifact",
    raw_response: "must not enter the artifact",
  });

  assert.deepEqual(feedback, {
    schema_version: 1,
    scenario_id: "accessible-ai-learning",
    helpfulness: "mixed",
    accessibility_signals: ["clear", "too_much_information"],
    boundary_signals: ["boundary_visible"],
    reason_codes: ["uncertainty_visible"],
  });
});

test("feedback rejects unsupported values", () => {
  assert.throws(
    () =>
      createRedactedFeedback({
        scenario_id: "accessible-ai-learning",
        helpfulness: "helpful",
        accessibility_signals: ["custom-note"],
      }),
    /unsupported value/,
  );
});

test("feedback requires a scenario and helpfulness signal", () => {
  assert.throws(
    () =>
      createRedactedFeedback({
        helpfulness: "helpful",
      }),
    /scenario_id is required/,
  );

  assert.throws(
    () =>
      createRedactedFeedback({
        scenario_id: "accessible-ai-learning",
      }),
    /helpfulness contains an unsupported value/,
  );
});

test("feedback implementation has no storage, network, or free-text path", async () => {
  const source = await readFile(
    path.join(root, "agent", "prototype-feedback.js"),
    "utf8",
  );

  assert.doesNotMatch(source, /localStorage|sessionStorage|indexedDB|fetch\(/);
  assert.doesNotMatch(source, /textarea|raw_prompt|raw_response|transcript/);
});
