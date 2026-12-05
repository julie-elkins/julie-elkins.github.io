import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import { prototypeEntryState } from "../agent/prototype-entry.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("public demo is synthetic and visible without opening the private prototype", async () => {
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "public-demo-boundary.json"),
      "utf8",
    ),
  );

  assert.equal(boundary.feature.enabled, true);
  assert.equal(boundary.feature.visibility, "public_demo");
  assert.equal(boundary.feature.public_demo, true);
  assert.equal(boundary.feature.public_release, false);
  assert.deepEqual(prototypeEntryState(boundary), {
    visible: true,
    buttonDisabled: false,
    reason: "public_demo",
  });
});

test("public demo remains offline, non-persistent, and unauthorized", async () => {
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "public-demo-boundary.json"),
      "utf8",
    ),
  );
  const source = await readFile(
    path.join(root, "agent", "prototype-demo.html"),
    "utf8",
  );
  const shellSource = await readFile(
    path.join(root, "agent", "prototype-shell.js"),
    "utf8",
  );

  assert.equal(boundary.runtime.network, "disabled");
  assert.equal(boundary.runtime.provider, "none");
  assert.equal(boundary.storage.conversations, "none");
  assert.equal(boundary.actions.external_actions, false);
  assert.equal(boundary.assurance.release_authorized, false);
  assert.doesNotMatch(source, /<textarea\b|contenteditable\s*=/i);
  assert.doesNotMatch(source, /https?:\/\//);
  assert.match(source, /synthetic\s+scenarios only/);
  assert.match(source, /whole-site, not disability-only/);
  assert.match(source, /synthetic identifiers as placeholders/);
  assert.match(source, /data-prototype-show/);
  assert.match(source, /data-prototype-status/);
  assert.match(
    await readFile(path.join(root, "agent", "prototype-shell.js"), "utf8"),
    /Demonstration unavailable/,
  );
  assert.match(shellSource, /categories, not verified referrals/);
  assert.match(source, /no site navigation or\s+skip link/);
});
