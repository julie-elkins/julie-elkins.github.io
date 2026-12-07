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
  assert.match(source, /id="pathways-agent"/);
  assert.match(source, /class="proof-strip proof-strip-featured"/);
  assert.doesNotMatch(source, /class="hero-card"/);
  assert.doesNotMatch(source, /Can we rely on this result\?/);

  const audiencesPosition = source.indexOf('id="audiences"');
  const explorePosition = source.indexOf('id="explore"');
  const pathwaysPosition = source.indexOf('id="pathways-agent"');
  assert.ok(audiencesPosition < explorePosition);
  assert.ok(explorePosition < pathwaysPosition);

  const styles = await readFile(path.join(root, "styles.css"), "utf8");
  assert.match(styles, /font-size: 0\.64rem;/);
  assert.match(styles, /font-size: clamp\(1\.35rem, 2\.5vw, 2\.2rem\);/);
  assert.match(styles, /\.assurance-prompt\s*\{/);
  assert.match(styles, /--rose:\s*#e58ca8;/);
  assert.match(styles, /\.assurance-prompt \.card-topline\s*\{[\s\S]*?color:\s*var\(--rose\);/);
  assert.match(styles, /\.assurance-prompt \.status-dot\s*\{[\s\S]*?background:\s*var\(--rose\);/);
  assert.match(styles, /\.proof-strip-featured\s*\{/);
  assert.match(styles, /\.proof-number\s*\{[\s\S]*?border-radius:\s*50%;/);
});

test("Work page places the assurance question with assurance systems", async () => {
  const source = await readFile(path.join(root, "work.html"), "utf8");

  assert.match(source, /id="assurance"/);
  assert.match(source, /class="assurance-prompt"/);
  assert.match(source, /Can we rely on this result\?/);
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

test("main tabs use the shared highlighted proof strip", async () => {
  for (const page of [
    "index.html",
    "work.html",
    "learn.html",
    "videos.html",
    "disability-ai.html",
    "trainer-hub.html",
    "research.html",
  ]) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /proof-strip-featured/);
    assert.match(source, /class="proof-panel"/);
    assert.match(source, /class="proof-intro"/);
    assert.match(source, /class="proof-kicker-mark" aria-hidden="true">✦<\/span>/);
    assert.match(source, /class="proof-kicker-title">Design principles<\/span>/);
    assert.match(source, /class="proof-tip-label">Elkins tip:<\/span>/);
    assert.match(source, /class="proof-description"><span class="proof-tip-label">Elkins tip:<\/span>/);
    assert.match(source, /Design principles/);
  }
});
