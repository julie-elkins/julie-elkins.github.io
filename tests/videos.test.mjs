import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("video library presents curated recordings with text-first context", async () => {
  const source = await readFile(path.join(root, "videos.html"), "utf8");

  assert.match(source, /Videos &amp; Technical Walkthroughs/);
  assert.match(source, /application\/ld\+json/);
  assert.match(source, /Selected technical walkthroughs/);
  assert.match(source, /Text summary on this page/);
  assert.match(source, /verify captions and transcript availability/);
  assert.match(source, /agent\/learning-review-copy\.html/);
  assert.match(source, /agent\/site-navigator\.html/);
  assert.match(source, /github\.com\/julie-elkins\/agent-assurance-harness/);
  assert.match(source, /youtube\.com\/watch\?v=rbw_PRK8TVY/);
  assert.match(source, /youtube\.com\/watch\?v=165xhffOK_s/);
});

test("video library keeps sensitive or internal paths out of the public page", async () => {
  const source = await readFile(path.join(root, "videos.html"), "utf8");

  assert.doesNotMatch(source, /amazon\.sharepoint\.com/);
  assert.doesNotMatch(source, /private\/tmp/);
  assert.doesNotMatch(source, /medical details|personal identifiers/i);
});
