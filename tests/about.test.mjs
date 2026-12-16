import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("About page gives the portfolio a concise professional identity", async () => {
  const source = await readFile(path.join(root, "about.html"), "utf8");

  assert.match(
    source,
    /<title>About Julie Elkins — AI evaluation, assurance, and learning<\/title>/,
  );
  assert.match(source, /<h1 id="page-title">Building evidence before confidence\.<\/h1>/);
  assert.match(source, /assets\/julie-headshot\.jpeg/);
  assert.match(source, /ProfilePage/);
  assert.match(source, /id="the-work"/);
  assert.match(source, /id="professional-throughline"/);
  assert.match(source, /id="trust-practice"/);
  assert.match(source, /id="what-i-build"/);
  assert.match(source, /id="evidence"/);
  assert.match(source, /id="boundaries"/);
  assert.match(source, /Trust is earned by making the work inspectable/);
  assert.match(source, /Evaluation, agent assurance, learning, and accessibility/);
  assert.match(source, /Ask Elkins/);
  assert.match(source, /AI Training Coach/);
  assert.match(source, /Learning Intervention Navigator/);
  assert.match(source, /Training Builder/);
  assert.match(source, /assets\/ask-elkins-mark\.svg/);
  assert.match(source, /assets\/training-coach-mark\.svg/);
  assert.match(source, /assets\/intervention-navigator-mark\.svg/);
  assert.match(source, /assets\/training-builder-mark\.svg/);
  assert.match(source, /do not diagnose medical\s+conditions/);
  assert.doesNotMatch(source, /amazon\.sharepoint\.com|\/Users\/|private-prototype/);
});

test("About page is connected to the public site navigation", async () => {
  const source = await readFile(path.join(root, "about.html"), "utf8");
  assert.match(source, /href="about\.html">About Julie<\/a>/);

  for (const page of [
    "index.html",
    "learn.html",
    "trainer-hub.html",
    "videos.html",
    "disability-ai.html",
    "research.html",
    "work.html",
  ]) {
    const pageSource = await readFile(path.join(root, page), "utf8");
    assert.match(pageSource, /href="about\.html">About Julie<\/a>/);
  }
});
