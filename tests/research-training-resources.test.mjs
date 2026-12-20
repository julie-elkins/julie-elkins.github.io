import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

test("research page keeps paper-to-notebook work as a candidate source", async () => {
  const source = await readFile(path.join(root, "research.html"), "utf8");

  assert.match(source, /id="candidate-sources"/);
  assert.match(source, /Paper-to-notebook learning with marimo/);
  assert.match(source, /Candidate source \/ needs review/);
  assert.match(source, /automatically generated notebook/);
  assert.match(source, /class="resource-fact-status"><dt>Current status/);
  assert.match(source, /class="resource-fact-question"><dt>Review question/);
});

test("research page keeps agent delivery discussions as candidate sources", async () => {
  const source = await readFile(path.join(root, "research.html"), "utf8");

  assert.match(source, /From agent-assisted builds to durable delivery/);
  assert.match(source, /Company case studies of coding agents at scale/);
  assert.match(
    source,
    /no vendor or company claim is adopted as a portfolio benchmark/,
  );
  assert.match(source, /class="resource-fact-comparison"/);
  assert.match(source, /class="resource-fact-list"/);
});

test("research page keeps grounded simulation separate from human evidence", async () => {
  const source = await readFile(path.join(root, "research.html"), "utf8");

  assert.match(source, /Grounding is not simulation/);
  assert.match(source, /twin-litmus repository/);
  assert.match(source, /no claim about representative human behavior is adopted/);
  assert.match(source, /Matched passages versus the full transcript set/);
  assert.match(source, /leading follow-up and repeated pushback/);
});

test("research page names the current review, RIFT boundary, and paper watch", async () => {
  const source = await readFile(path.join(root, "research.html"), "utf8");
  assert.match(source, /Latest review · December 16, 2026/);
  assert.match(source, /RIFT v4 rubric diagnosis/);
  assert.match(source, /not an externally validated benchmark/);
  assert.match(source, /id="paper-watch"/);
  assert.match(source, /Paper candidate inbox/);
  assert.match(source, /does not copy abstracts/);
  assert.match(
    source,
    /agent-systems-design-guide\/blob\/main\/reports\/paper-candidate-review\.md/,
  );
});

test("research page separates Snorkel Research from official product documentation", async () => {
  const source = await readFile(path.join(root, "research.html"), "utf8");

  assert.match(source, /Snorkel Research/);
  assert.match(source, /research\.snorkel\.ai/);
  assert.match(source, /not official product documentation/);
  assert.match(source, /partial-credit review/);
});

test("trainer hub exposes learning-artifact and compiled-artifact workflows", async () => {
  const source = await readFile(path.join(root, "trainer-hub.html"), "utf8");

  assert.match(source, /id="resource-learning-artifact"/);
  assert.match(source, /Paper to learning artifact/);
  assert.match(source, /try, observe, explain, and verify/i);
  assert.match(source, /id="resource-compiled-artifact-qa"/);
  assert.match(source, /Verify the compiled artifact/);
  assert.match(source, /ACCESSIBILITY\.md/);
});
