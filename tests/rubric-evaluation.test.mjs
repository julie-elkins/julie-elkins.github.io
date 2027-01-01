import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = path.resolve(".");

async function readSiteFile(filename) {
  return readFile(path.join(root, filename), "utf8");
}

test("main Learn navigation exposes the rubric evaluation course", async () => {
  const home = await readSiteFile("index.html");
  assert.match(home, /href="workshops\/rubric-evaluation\/">Rubric evaluation course/);
});

test("learn hub exposes the rubric evaluation course and lab", async () => {
  const learn = await readSiteFile("learn.html");
  assert.match(learn, /From Rubric to Reliable Evaluation/);
  assert.match(learn, /workshops\/rubric-evaluation\//);
  assert.match(learn, /https:\/\/github\.com\/julie-elkins\/rubric-evaluation-course/);
  assert.match(learn, /ai-in-assessment-decisions\.md/);
  assert.match(learn, /northwind-connect-ai/);
  assert.match(learn, /nl2sql-eval/);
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
  assert.match(page, /does not establish performance on a real customer population/);
  assert.match(page, /class="method-strip compact-method-strip"/);
  assert.match(page, /Make a rubric fix reviewable/);
  assert.match(page, /evidence that the fix transfers beyond the example/);
  assert.match(page, /Rubric as data/);
  assert.ok(page.indexOf("class=\"method-strip\"") < page.indexOf("05 · Teaching boundary"));
  assert.match(script, /development/);
  assert.match(script, /frozen/);
  assert.match(script, /fresh/);
  assert.match(script, /Weak versus fixed rubric decisions/);
  assert.match(script, /Selected-case result/);
  assert.match(page, /Compare this case and all cases/);
  assert.doesNotMatch(script, /fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/);
});

test("evaluation fundamentals course and lab are discoverable", async () => {
  const learn = await readSiteFile("learn.html");
  const catalog = await readSiteFile("interactive-labs/index.html");
  const workshop = await readSiteFile("workshops/rubric-evaluation/index.html");
  assert.match(learn, /interactive-labs\/evaluation-fundamentals\.html/);
  assert.match(learn, /Build the Evidence Before You Trust the Result/);
  assert.match(catalog, /Evaluation Fundamentals: build the evidence first/);
  assert.match(workshop, /id="fundamentals"/);
  assert.match(workshop, /explicit maintenance step/);
});

test("learner hub exposes the short front door, evidence card, adapter lab, and customer simulation", async () => {
  const learn = await readSiteFile("learn.html");
  assert.match(learn, /AI Evaluation Engineer: first evidence card/);
  assert.match(learn, /course\/START_HERE\.md/);
  assert.match(learn, /course\/EVIDENCE_CARD\.md/);
  assert.match(learn, /Framework Adapter Conformance/);
  assert.match(learn, /FDE practice/);
  assert.match(learn, /FDE_CUSTOMER_SCENARIO\.md/);
});

test("evaluation fundamentals lab keeps the browser-only boundary and seven checks visible", async () => {
  const page = await readSiteFile("interactive-labs/evaluation-fundamentals.html");
  const script = await readSiteFile("interactive-labs/evaluation-fundamentals.js");
  assert.match(page, /aria-live="polite"/);
  assert.match(page, /No live model, customer data, provider call, browser storage/);
  assert.match(page, /<ol class="fundamentals-method-list">/);
  assert.match(page, /Seven checks for deciding whether an evaluation is ready/);
  assert.match(page, /what the evidence supports/);
  assert.match(page, /State the decision, pass bar, blocking failures/);
  assert.match(page, /representative, edge, adversarial, and fresh cases/);
  assert.match(page, /<pre><code>/);
  assert.doesNotMatch(page, /type="module" src="evaluation-fundamentals\.js"/);
  assert.match(script, /Keep the evaluation current/);
  assert.match(script, /Proceed to human release review/);
  assert.doesNotMatch(script, /fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest|sendBeacon/);
});

test("related learning pages use the same teach-then-boundary rhythm", async () => {
  const trace = await readSiteFile("interactive-labs/trace-granularity.html");
  const workshop = await readSiteFile("workshops/agent-reliability/index.html");
  assert.match(trace, /class="method-strip compact-method-strip"/);
  assert.doesNotMatch(trace, /class="lab-provenance"/);
  assert.match(trace, /Teaching boundary/);
  assert.match(workshop, /class="workshop-method-strip"/);
  assert.match(workshop, /<strong>Teaching boundary:<\/strong>/);
});
