import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("shared palette uses the restrained navy, cream, and teal system", async () => {
  const source = await readFile(path.join(root, "styles.css"), "utf8");

  assert.match(source, /--paper-deep:\s*#f1f1eb/);
  assert.match(source, /--teal:\s*#2f707b/);
  assert.match(source, /--teal-bright:\s*#82d8ce/);
  assert.doesNotMatch(source, /#f18aa5|#9ecbf2|#346fae/);
});

test("public pages request the current palette stylesheet version", async () => {
  const pages = [
    "index.html",
    "about.html",
    "work.html",
    "learn.html",
    "videos.html",
    "trainer-hub.html",
    "research.html",
    "disability-ai.html",
    "blog/index.html",
    "agent/site-navigator.html",
    "agent/learning-review-copy.html",
  ];

  for (const page of pages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(
      source,
      /styles\.css\?v=ask-elkins-nav-20261207/,
      page,
    );
  }
});

test("section rhythm uses neutral surfaces and colored dividers", async () => {
  const source = await readFile(path.join(root, "styles.css"), "utf8");

  assert.match(source, /\.section-soft\s*\{[\s\S]*?background:\s*transparent;/);
  assert.match(source, /\.section-contact\s*\{[\s\S]*?background:\s*transparent;/);
  assert.match(source, /\.proof-strip-featured\s*\{[\s\S]*?linear-gradient/);
  assert.match(source, /\.hub-proof-strip\s*\{[\s\S]*?border-top:\s*2px solid var\(--teal\);/);
  assert.match(source, /\.hub-content-main > section \+ section,[\s\S]*?border-top:\s*1px solid var\(--teal\);/);
});
