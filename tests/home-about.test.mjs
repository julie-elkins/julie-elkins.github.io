import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Home stays focused on orientation and entry points", async () => {
  const source = await readFile(path.join(root, "index.html"), "utf8");

  assert.match(source, /<link rel="canonical" href="https:\/\/julie-elkins\.github\.io\/">/);
  assert.match(source, /<meta property="og:type" content="website">/);
  assert.match(source, /<meta property="og:url" content="https:\/\/julie-elkins\.github\.io\/">/);
  assert.match(source, /<meta property="og:image" content="https:\/\/julie-elkins\.github\.io\/assets\/julie-headshot\.jpeg">/);
  assert.match(source, /<meta name="twitter:card" content="summary_large_image">/);
  assert.doesNotMatch(source, /class="hero-profile"/);
  assert.doesNotMatch(source, /About this work/);
  assert.doesNotMatch(source, /home-purpose-section|id="purpose"/);
  assert.doesNotMatch(source, /id="principles"/);
  assert.doesNotMatch(
    source,
    /class="home-route-card" href="about\.html"/,
  );
  assert.match(source, /href="about\.html">About Julie<\/a>/);
  assert.match(source, /href="agent\/training-coach\.html"/);
  for (const section of ["about", "work", "learn", "research", "writing", "connect"]) {
    assert.match(source, new RegExp(`id="${section}"`));
  }
  assert.match(source, /class="portfolio-layout"/);
  assert.match(source, /class="portfolio-sidebar"/);
  assert.match(source, /On this page/);
  assert.doesNotMatch(source, /class="hero-card"/);
  assert.doesNotMatch(source, /Can we rely on this result\?/);

  const styles = await readFile(path.join(root, "styles.css"), "utf8");
  const cambridgeStyles = await readFile(path.join(root, "cambridge.css"), "utf8");
  assert.match(styles, /--rose:\s*#8b5870;/);
  assert.match(cambridgeStyles, /\.cambridge-page \.portfolio-layout\s*\{/);
  assert.match(cambridgeStyles, /\.cambridge-page \.portfolio-sidebar\s*\{/);
  assert.match(cambridgeStyles, /\.cambridge-page \.portfolio-sidebar nav\s*\{/);
});

test("Work page places the assurance question with assurance systems", async () => {
  const source = await readFile(path.join(root, "work.html"), "utf8");

  assert.match(source, /id="assurance"/);
  assert.match(source, /class="assurance-prompt"/);
  assert.match(source, /Can we rely on this result\?/);
});

test("Primary pages link to the About page and its principles section remains local", async () => {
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
    assert.match(source, /href="about\.html">About Julie<\/a>/);
  }

  const aboutSource = await readFile(path.join(root, "about.html"), "utf8");
  assert.match(aboutSource, /href="#trust-practice">Why trust the work<\/a>/);
});

test("main tabs use the shared highlighted proof strip", async () => {
  for (const page of [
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
