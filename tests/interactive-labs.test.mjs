import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = path.resolve(".");

async function readSiteFile(filename) {
  return readFile(path.join(root, filename), "utf8");
}

test("interactive lab catalog exposes trace granularity lab", async () => {
  const catalog = await readSiteFile("interactive-labs/index.html");

  assert.match(catalog, /class="lab-hero"/);
  assert.match(catalog, /class="catalog-sections"/);
  assert.match(catalog, /class="catalog-section"/);
  assert.doesNotMatch(catalog, /<details class="catalog-group"/);
  assert.match(catalog, /href="https:\/\/julie-elkins\.github\.io\/learn\.html#interactive-labs"/);
  assert.match(catalog, /href="trace-granularity\.html"/);
  assert.match(catalog, /A summary trace can hide the evidence/);
});

test("learn page surfaces the trace granularity lab", async () => {
  const learn = await readSiteFile("learn.html");

  assert.match(learn, /class="interactive-lab-index"/);
  assert.doesNotMatch(learn, /interactive-highlight-facts/);
  assert.match(learn, /interactive-labs\/trace-granularity\.html/);
  assert.match(learn, /Trace granularity/);
});

test("learn page keeps agent artifacts out of the interactive lab list", async () => {
  const learn = await readSiteFile("learn.html");

  const interactiveList = learn.match(
    /<ul class="interactive-lab-links"[\s\S]*?<\/ul>/,
  )?.[0];
  assert.ok(interactiveList);
  assert.doesNotMatch(interactiveList, /agent\/release-to-learning-lab\.html/);
  assert.doesNotMatch(interactiveList, /agent\/intervention-navigator-evaluation\.html/);
  assert.doesNotMatch(
    learn.slice(learn.indexOf('<section class="section shell" id="design-guides">')),
    /<h3>Release-to-Learning Lab<\/h3>/,
  );
});

test("trace granularity lab compares trace detail and partial progress", async () => {
  const page = await readSiteFile("interactive-labs/trace-granularity.html");

  assert.match(page, /href="https:\/\/julie-elkins\.github\.io\/learn\.html#interactive-labs">← Learn: interactive labs/);
  assert.match(page, /Summary trace/);
  assert.match(page, /Evidence-rich trace/);
  assert.match(page, /class="method-strip compact-method-strip"/);
  assert.match(page, /Make the trace reviewable/);
  assert.match(page, /Name the completion claim/);
  assert.match(page, /Check the result against the target/);
  assert.match(page, /What should you inspect before accepting the summary/);
  assert.match(page, /Rate partial progress/);
  assert.match(page, /data-milestone-score/);
  assert.match(page, /completionVerified/);
  assert.match(page, /Teaching boundary/);
});

test("trace granularity interactions have bounded client-side behavior", async () => {
  const app = await readSiteFile("interactive-labs/app.js");

  assert.match(app, /#assess-trace/);
  assert.match(app, /#calculate-progress/);
  assert.match(app, /Completion unverified/);
  assert.doesNotMatch(app, /fetch\(/);
});
