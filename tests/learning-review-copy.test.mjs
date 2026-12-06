import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("learning review copy is enabled only as an offline synthetic demo", async () => {
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "public-learning-boundary.json"),
      "utf8",
    ),
  );

  assert.equal(boundary.feature.enabled, true);
  assert.equal(boundary.feature.visibility, "public_demo");
  assert.equal(boundary.feature.public_release, false);
  assert.equal(boundary.runtime.network, "disabled");
  assert.equal(boundary.runtime.provider, "none");
  assert.equal(boundary.storage.conversations, "none");
  assert.equal(boundary.assurance.release_authorized, false);
});

test("learning review copy has no free-text or external-action path", async () => {
  const source = await readFile(
    path.join(root, "agent", "learning-review-copy.html"),
    "utf8",
  );
  const script = await readFile(
    path.join(root, "agent", "learning-prototype.js"),
    "utf8",
  );

  assert.match(source, /data-learning-boundary="public-demo"/);
  assert.match(source, /data-learning-status[^>]+aria-live="polite"/);
  assert.doesNotMatch(source, /<textarea\b|contenteditable\s*=/i);
  assert.doesNotMatch(source, /https?:\/\//);
  assert.doesNotMatch(
    script,
    /fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/,
  );
  assert.match(script, /publicLearningBoundary/);
});
