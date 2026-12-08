import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("lived-experience invite asks for bounded metadata only", async () => {
  const source = await readFile(
    path.join(root, "agent", "LIVED_EXPERIENCE_REVIEW_INVITE.md"),
    "utf8",
  );

  assert.match(source, /learning-review-copy\.html/);
  assert.match(source, /prototype-demo\.html/);
  assert.match(source, /Outcome: accept/);
  assert.match(source, /Outcome: changes_requested/);
  assert.match(source, /Finding categories: none/);
  assert.match(source, /You do not need to share your personal story/);
  assert.doesNotMatch(source, /email address|phone number|diagnosis|medical history/i);
  assert.match(source, /provider connection/);
  assert.match(source, /public product release/);
});
