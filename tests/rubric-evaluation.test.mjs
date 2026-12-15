import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = path.resolve(".");

async function readSiteFile(filename) {
  return readFile(path.join(root, filename), "utf8");
}

test("learn hub exposes the rubric evaluation course and lab", async () => {
  const learn = await readSiteFile("learn.html");
  assert.match(learn, /From Rubric to Reliable Evaluation/);
  assert.match(learn, /workshops\/rubric-evaluation\//);
  assert.match(learn, /https:\/\/github\.com\/julie-elkins\/rubric-evaluation-course/);
  assert.match(learn, /interactive-labs\/rubric-evaluation\.html/);
});

test("interactive lab catalog exposes the rubric evaluation lab", async () => {
  const catalog = await readSiteFile("interactive-labs/index.html");
  assert.match(catalog, /href="rubric-evaluation\.html"/);
  assert.match(catalog, /inspect expert disagreement/);
});

test("course overview states the evaluation lifecycle and public boundary", async () => {
  const page = await readSiteFile("workshops/rubric-evaluation/index.html");
  assert.match(page, /Define the target/);
  assert.match(page, /Create quality data/);
  assert.match(page, /Diagnose with RIFT/);
  assert.match(page, /Evaluate the evaluator/);
  assert.match(page, /Validate the fix/);
  assert.match(page, /synthetic and browser-based/);
  assert.match(page, /rubric-evaluation-course/);
});

test("rubric lab exposes expert calibration, held-out validation, and a visible limit", async () => {
  const page = await readSiteFile("interactive-labs/rubric-evaluation.html");
  const script = await readSiteFile("interactive-labs/rubric-evaluation.js");
  assert.match(page, /aria-label="Select a synthetic rubric evaluation case"/);
  assert.match(page, /Expert calibration/);
  assert.match(page, /does not validate a live evaluator/);
  assert.match(script, /development/);
  assert.match(script, /frozen/);
  assert.match(script, /fresh/);
  assert.match(script, /Weak versus fixed rubric decisions/);
  assert.doesNotMatch(script, /fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/);
});
