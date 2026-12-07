import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Home stays focused on orientation and entry points", async () => {
  const source = await readFile(path.join(root, "index.html"), "utf8");

  assert.doesNotMatch(source, /class="hero-profile"/);
  assert.doesNotMatch(source, /About this work/);
  assert.doesNotMatch(source, /home-purpose-section|id="purpose"/);
  assert.doesNotMatch(source, /id="principles"/);
  assert.doesNotMatch(
    source,
    /class="home-route-card" href="about\.html"/,
  );
  assert.match(source, /href="about\.html">About<\/a>/);
  assert.match(source, /href="agent\/learning-review-copy\.html"/);
  assert.match(source, /id="audiences"/);
  assert.match(source, /id="explore"/);
});

test("Principles navigation points to the authoritative About section", async () => {
  for (const page of [
    "index.html",
    "learn.html",
    "trainer-hub.html",
    "videos.html",
    "disability-ai.html",
    "research.html",
    "work.html",
  ]) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /about\.html#trust-practice/);
  }

  const aboutSource = await readFile(path.join(root, "about.html"), "utf8");
  assert.match(aboutSource, /href="#trust-practice">Principles<\/a>/);
});
