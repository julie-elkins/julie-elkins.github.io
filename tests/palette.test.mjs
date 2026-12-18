import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("shared palette uses the restrained navy, cream, and teal system", async () => {
  const source = await readFile(path.join(root, "styles.css"), "utf8");

  assert.match(source, /--paper-deep:\s*#f3f6f8/);
  assert.match(source, /--teal:\s*#1f5f91/);
  assert.match(source, /--teal-bright:\s*#c9dced/);
  assert.doesNotMatch(source, /#f18aa5|#9ecbf2|#346fae/);
});

test("public pages request the current palette stylesheet version", async () => {
  const pages = [
    "index.html",
    "about.html",
    "work.html",
    "videos.html",
    "research.html",
    "disability-ai.html",
    "blog/index.html",
  ];

  for (const page of pages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /styles\.css\?v=editorial-20261212a/, page);
  }

  const cambridgePages = [
    "about.html",
    "work.html",
    "videos.html",
    "disability-ai.html",
    "roles.html",
    "blog/index.html",
    "blog/designing-ai-evaluations.html",
    "blog/what-a-reading-list-can-tell-us.html",
    "blog/when-does-an-agent-earn-its-keep.html",
    "blog/when-the-benchmark-passes.html",
  ];

  for (const page of cambridgePages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /cambridge\.css\?v=cambridge-20261213d/, page);
  }

  const trainerHub = await readFile(path.join(root, "trainer-hub.html"), "utf8");
  assert.match(trainerHub, /cambridge\.css\?v=cambridge-20261218c/, "trainer-hub.html");

  const learnerHub = await readFile(path.join(root, "learn.html"), "utf8");
  assert.match(learnerHub, /cambridge\.css\?v=cambridge-20261218c/, "learn.html");

  const researchHub = await readFile(path.join(root, "research.html"), "utf8");
  assert.match(researchHub, /cambridge\.css\?v=cambridge-20261218c/, "research.html");

  for (const page of [
    "workshops/agent-reliability/index.html",
    "workshops/rubric-evaluation/index.html",
  ]) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /cambridge\.css\?v=cambridge-20261218c/, page);
  }

  const siteNavigator = await readFile(
    path.join(root, "agent/site-navigator.html"),
    "utf8",
  );
  assert.match(siteNavigator, /styles\.css\?v=editorial-20261212a/);

  const learningGuide = await readFile(
    path.join(root, "agent/learning-review-copy.html"),
    "utf8",
  );
  assert.match(learningGuide, /styles\.css\?v=ask-elkins-controls-20261212a/);
});

test("section rhythm uses neutral surfaces and colored dividers", async () => {
  const source = await readFile(path.join(root, "styles.css"), "utf8");

  assert.match(source, /\.section-soft\s*\{[\s\S]*?background:\s*transparent;/);
  assert.match(source, /\.section-contact\s*\{[\s\S]*?background:\s*transparent;/);
  assert.match(source, /\.proof-strip-featured\s*\{[\s\S]*?linear-gradient/);
  assert.match(source, /\.hub-proof-strip\s*\{[\s\S]*?border-top:\s*2px solid var\(--teal\);/);
  assert.match(source, /\.hub-content-main > section \+ section,[\s\S]*?border-top:\s*1px solid var\(--teal\);/);
});
