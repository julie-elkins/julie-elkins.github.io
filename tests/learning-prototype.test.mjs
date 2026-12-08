import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import { prototypeEntryState } from "../agent/prototype-entry.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("private learning prototype stays closed by the disabled boundary", async () => {
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "prototype-boundary.json"),
      "utf8",
    ),
  );
  const source = await readFile(
    path.join(root, "agent", "learning-prototype.html"),
    "utf8",
  );

  assert.deepEqual(prototypeEntryState(boundary), {
    visible: false,
    buttonDisabled: true,
    reason: "boundary_not_open",
  });
  assert.match(source, /data-learning-prototype/);
  assert.match(source, /data-learning-closed/);
  assert.match(source, /data-learning-controls hidden/);
});

test("learning prototype uses structured native controls", async () => {
  const source = await readFile(
    path.join(root, "agent", "learning-prototype.html"),
    "utf8",
  );
  const script = await readFile(
    path.join(root, "agent", "learning-prototype.js"),
    "utf8",
  );
  const navigator = await readFile(
    path.join(root, "agent", "learning-navigator.js"),
    "utf8",
  );
  const styles = await readFile(path.join(root, "styles.css"), "utf8");

  assert.match(source, /<select[\s\S]+name="focus_area"/);
  assert.match(source, /<select[\s\S]+name="starting_level"/);
  assert.match(source, /data-learning-constraints/);
  assert.doesNotMatch(source, /<textarea\b|contenteditable\s*=/i);
  assert.doesNotMatch(script, /fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/);
  assert.match(script, /buildLearningPath/);
  assert.match(source, /aria-live="polite"/);
  assert.match(styles, /\.learning-prototype-select[\s\S]+min-height: 48px/);
  assert.match(styles, /\.learning-prototype-form button:focus-visible/);
  assert.match(navigator, /human currency and suitability review/);
});

test("learning response exposes learning evidence and review limits", async () => {
  const script = await readFile(
    path.join(root, "agent", "learning-prototype.js"),
    "utf8",
  );
  const navigator = await readFile(
    path.join(root, "agent", "learning-navigator.js"),
    "utf8",
  );

  assert.match(script, /Learning outcome/);
  assert.match(script, /Practical artifact/);
  assert.match(script, /Accessibility notes/);
  assert.match(script, /Planning signals noted/);
  assert.match(script, /not verified referrals/);
  assert.match(navigator, /human currency and suitability review/);
});
