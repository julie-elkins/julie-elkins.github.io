import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("human review guide names the required perspectives and bounded outcomes", async () => {
  const source = await readFile(
    path.join(root, "agent", "HUMAN_REVIEW_SESSION.md"),
    "utf8",
  );

  assert.match(source, /portfolio_owner/);
  assert.match(source, /assistive_technology_or_rehabilitation/);
  assert.match(source, /relevant_lived_experience/);
  assert.match(source, /`pending`, `accept`, or `changes_requested`/);
  assert.match(source, /review_complete/);
  assert.match(source, /authorize participant testing/);
});

test("human review guide has no external or personal-data collection path", async () => {
  const source = await readFile(
    path.join(root, "agent", "HUMAN_REVIEW_SESSION.md"),
    "utf8",
  );

  assert.doesNotMatch(source, /https?:\/\//);
  assert.match(source, /Do not record reviewer names/);
  assert.match(source, /raw prompts/);
  assert.match(source, /raw responses/);
});
