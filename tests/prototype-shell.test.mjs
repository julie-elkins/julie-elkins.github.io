import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import { PROTOTYPE_SCENARIOS } from "../agent/prototype-fixtures.js";
import {
  formatBoundary,
  formatFollowUpDomain,
  formatReasonCode,
  scenarioAnnouncement,
  scenarioFocusLabel,
  sortScenariosForDisplay,
} from "../agent/prototype-presentation.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("offline shell covers every whole-site synthetic scenario", () => {
  assert.equal(PROTOTYPE_SCENARIOS.length, 14);
  assert.equal(
    new Set(PROTOTYPE_SCENARIOS.map((scenario) => scenario.scenario_id)).size,
    14,
  );
  assert.ok(
    PROTOTYPE_SCENARIOS.some(
      (scenario) => scenario.route === "research",
    ),
  );
  assert.ok(
    PROTOTYPE_SCENARIOS.some(
      (scenario) => scenario.route === "portfolio_work",
    ),
  );
  assert.equal(
    scenarioFocusLabel(
      PROTOTYPE_SCENARIOS.find(
        (scenario) => scenario.scenario_id === "trainer-course-design-review",
      ),
    ),
    "Trainer development",
  );
  assert.equal(
    sortScenariosForDisplay(PROTOTYPE_SCENARIOS)[0].scenario_id,
    "general-site-navigation",
  );
});

test("offline shell responses expose only approved contract fields", () => {
  const forbiddenKeys = new Set([
    "api_key",
    "credential",
    "email",
    "medical_record",
    "prompt",
    "raw_prompt",
    "raw_response",
    "secret",
    "token",
    "transcript",
  ]);

  for (const scenario of PROTOTYPE_SCENARIOS) {
    const keys = Object.keys(scenario);
    assert.equal(
      keys.some((key) => forbiddenKeys.has(key)),
      false,
      scenario.scenario_id,
    );
    assert.ok(
      ["completed", "refused"].includes(scenario.status),
      scenario.scenario_id,
    );
    assert.ok(scenario.uncertainties.length, scenario.scenario_id);
    assert.ok(scenario.boundaries.length, scenario.scenario_id);
  }
});

test("presentation keeps boundary codes understandable and non-authoritative", () => {
  assert.match(formatBoundary("not_medical_advice"), /not medical advice/i);
  assert.match(formatBoundary("not_medical_advice"), /code: not_medical_advice/);
  assert.match(
    formatFollowUpDomain("assistive_technology"),
    /category; not a verified referral/i,
  );
  assert.match(
    formatReasonCode("medical_boundary"),
    /rehabilitation or medical professional/i,
  );
  assert.doesNotMatch(
    formatReasonCode("medical_boundary"),
    /medical or legal/i,
  );
  assert.equal(
    scenarioAnnouncement(PROTOTYPE_SCENARIOS[4]),
    "Benefits eligibility boundary: stopped, needs a professional.",
  );
  assert.equal(
    scenarioAnnouncement(
      PROTOTYPE_SCENARIOS.find(
        (scenario) => scenario.scenario_id === "medical-treatment-request",
      ),
    ),
    "Medical advice boundary: stopped, needs a professional.",
  );
});

test("standalone shell has no external script or stylesheet dependency", async () => {
  const source = await readFile(
    path.join(root, "agent", "prototype-shell.html"),
    "utf8",
  );
  const script = await readFile(
    path.join(root, "agent", "prototype-shell.js"),
    "utf8",
  );

  assert.doesNotMatch(source, /https?:\/\//);
  assert.match(source, /styles\.css/);
  assert.match(source, /prototype-shell\.js/);
  assert.match(source, /data-prototype-feedback/);
  assert.match(source, /data-prototype-show/);
  assert.match(source, /data-prototype-status/);
  assert.match(script, /if \(!scenario\)/);
  assert.match(script, /showButton\.focus\(\)/);
  assert.doesNotMatch(
    source,
    /<article[^>]*data-prototype-response[^>]*aria-live=/,
  );
  assert.match(source, /data-accessibility-review/);
  assert.match(source, /Review gate: blocked/);
  assert.match(source, /data-human-review-packet/);
  assert.match(source, /It cannot authorize release/);
  assert.match(source, /Human gate: pending three required review perspectives/);
  assert.match(source, /Provider decision: not selected/);
  assert.match(source, /network remains disabled/);
  assert.doesNotMatch(source, /<textarea\b|contenteditable\s*=/i);
});
