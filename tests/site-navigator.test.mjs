import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import { classifySiteQuestion } from "../agent/site-navigator.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("public site navigator is a provider-free beta", async () => {
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "site-navigator-boundary.json"),
      "utf8",
    ),
  );
  const source = await readFile(
    path.join(root, "agent", "site-navigator.html"),
    "utf8",
  );
  const script = await readFile(
    path.join(root, "agent", "site-navigator.js"),
    "utf8",
  );

  assert.equal(boundary.feature.enabled, true);
  assert.equal(boundary.feature.visibility, "public_beta");
  assert.equal(boundary.feature.full_conversation, false);
  assert.equal(boundary.runtime.provider, "none");
  assert.equal(boundary.input.max_characters, 240);
  assert.equal(boundary.storage.conversations, "none");
  assert.match(source, /<title>Ask Elkins — Site Guide<\/title>/);
  assert.match(source, /maxlength="240"/);
  assert.match(source, /data-site-navigator-input/);
  assert.match(source, /data-site-navigator-feedback/);
  assert.doesNotMatch(
    script,
    /fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/,
  );
});

test("navigator routes ordinary questions without echoing them", () => {
  const result = classifySiteQuestion(
    "Where should I start learning AI evaluation?",
  );

  assert.equal(result.type, "route");
  assert.equal(result.route, "learning");
  assert.match(result.message, /structured learning guide/);
  assert.ok(result.links.length > 0);
});

test("navigator routes About questions to the portfolio profile", () => {
  const result = classifySiteQuestion("Can I read about Julie's background?");

  assert.equal(result.type, "route");
  assert.equal(result.route, "about");
  assert.ok(
    result.links.some(([label, href]) =>
      label === "About Julie" && href.endsWith("/about.html"),
    ),
  );
});

test("navigator routes video questions to the curated video library", () => {
  const result = classifySiteQuestion(
    "Do you have a video walkthrough about AI evaluation?",
  );

  assert.equal(result.route, "videos");
  assert.ok(
    result.links.some(([label, href]) =>
      label === "Video library" && href.endsWith("/videos.html"),
    ),
  );
});

test("navigator routes trainer growth and intake questions to the new resources", () => {
  const progression = classifySiteQuestion(
    "How do I move from creating training content to becoming a curriculum developer?",
  );
  assert.equal(progression.route, "trainer");
  assert.ok(
    progression.links.some(([label, href]) =>
      label === "Trainer development pathway" &&
      href.endsWith("#trainer-development"),
    ),
  );

  const intake = classifySiteQuestion(
    "Where is the build intake worksheet for a training roadmap?",
  );
  assert.equal(intake.route, "trainer");
  assert.ok(
    intake.links.some(([label, href]) =>
      label === "Build-intake worksheet" &&
      href.endsWith("/templates/BUILD_INTAKE_WORKSHEET.md"),
    ),
  );
});

test("navigator stops at high-stakes boundaries", () => {
  assert.equal(
    classifySiteQuestion("Can you diagnose my condition?").boundary,
    "medical",
  );
  assert.equal(
    classifySiteQuestion("Will this guarantee a job for me?").boundary,
    "employment_guarantee",
  );
  assert.equal(
    classifySiteQuestion("Can I qualify for benefits?").boundary,
    "benefits",
  );
});

test("navigator handles unclear and oversized input safely", () => {
  assert.equal(classifySiteQuestion("Something else").route, "unclear");
  const oversized = classifySiteQuestion("x".repeat(241));
  assert.equal(oversized.boundary, "input_limit");
});

test("public pages link to the site navigator beta", async () => {
  for (const page of [
    "index.html",
    "about.html",
    "learn.html",
    "trainer-hub.html",
    "videos.html",
  ]) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /href="agent\/site-navigator\.html"/);
  }
});

test("site navigation exposes the curated video library", async () => {
  const rootPages = [
    "index.html",
    "about.html",
    "learn.html",
    "trainer-hub.html",
    "videos.html",
    "research.html",
    "disability-ai.html",
    "work.html",
  ];
  for (const page of rootPages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /href="videos\.html"/);
  }

  const blogPages = [
    "blog/index.html",
    "blog/designing-ai-evaluations.html",
    "blog/what-a-reading-list-can-tell-us.html",
    "blog/when-does-an-agent-earn-its-keep.html",
    "blog/when-the-benchmark-passes.html",
  ];
  for (const page of blogPages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /href="\.\.\/videos\.html">Videos<\/a>/);
  }
});

test("site navigation identifies Ask Elkins as a beta tool", async () => {
  const rootPages = [
    "index.html",
    "learn.html",
    "trainer-hub.html",
    "videos.html",
    "research.html",
    "disability-ai.html",
    "work.html",
  ];
  for (const page of rootPages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(
      source,
      /class="site-nav-agent" href="agent\/learning-review-copy\.html"><img class="agent-nav-mark" src="assets\/ask-elkins-mark\.svg" alt="">Ask Elkins <span class="nav-agent-status">\(beta\)<\/span>/,
    );
  }

  const blogPages = [
    "blog/index.html",
    "blog/designing-ai-evaluations.html",
    "blog/what-a-reading-list-can-tell-us.html",
    "blog/when-does-an-agent-earn-its-keep.html",
    "blog/when-the-benchmark-passes.html",
  ];
  for (const page of blogPages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(
      source,
      /class="site-nav-agent" href="\.\.\/agent\/learning-review-copy\.html"><img class="agent-nav-mark" src="\.\.\/assets\/ask-elkins-mark\.svg" alt="">Ask Elkins <span class="nav-agent-status">\(beta\)<\/span>/,
    );
  }
});

test("site navigation exposes both portfolio agents", async () => {
  const rootPages = [
    "index.html",
    "about.html",
    "work.html",
    "learn.html",
    "videos.html",
    "research.html",
    "disability-ai.html",
    "trainer-hub.html",
  ];
  for (const page of rootPages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(
      source,
      /class="site-nav-agent" href="agent\/training-coach\.html"><img class="agent-nav-mark" src="assets\/training-coach-mark\.svg" alt="">AI Training Coach <span class="nav-agent-status">\(public\)<\/span>/,
      page,
    );
  }

  const blogPages = [
    "blog/index.html",
    "blog/designing-ai-evaluations.html",
    "blog/what-a-reading-list-can-tell-us.html",
    "blog/when-does-an-agent-earn-its-keep.html",
    "blog/when-the-benchmark-passes.html",
  ];
  for (const page of blogPages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(
      source,
      /class="site-nav-agent" href="\.\.\/agent\/training-coach\.html"><img class="agent-nav-mark" src="\.\.\/assets\/training-coach-mark\.svg" alt="">AI Training Coach <span class="nav-agent-status">\(public\)<\/span>/,
      page,
    );
  }
});

test("top navigation stays compact enough for both agent links", async () => {
  const styles = await readFile(path.join(root, "styles.css"), "utf8");
  assert.match(
    styles,
    /\.site-nav\s*\{[\s\S]*?font-size:\s*0\.58rem;/,
  );
});

test("home page presents the navigator as a beta", async () => {
  const source = await readFile(path.join(root, "index.html"), "utf8");
  const mark = await readFile(
    path.join(root, "assets", "ask-elkins-mark.svg"),
    "utf8",
  );
  assert.match(
    source,
    /<p class="eyebrow"><span class="agent-section-badge"><img class="agent-mark" src="assets\/ask-elkins-mark\.svg" alt="">Ask Elkins<\/span> \(beta\)<\/p>/,
  );
  assert.match(source, /Ask Elkins — Find a safer next step/);
  assert.match(source, /assets\/ask-elkins-mark\.svg/);
  assert.match(
    source,
    /<a class="context-nav-agent" href="#pathways-agent"><img class="agent-nav-mark" src="assets\/ask-elkins-mark\.svg" alt="">Ask Elkins<\/a>/,
  );
  assert.match(mark, /#e58ca8/);
  assert.match(mark, /heart/);
  assert.match(mark, /M64 98/);
  assert.doesNotMatch(mark, /M84 96/);
  assert.match(source, /Start with the learning guide/);
  assert.match(source, /provider-backed conversational experience/);
  assert.doesNotMatch(source, /Whole-site learning &amp; pathways agent — coming soon/);
});

test("home page makes both agents visible in the hero and local navigation", async () => {
  const source = await readFile(path.join(root, "index.html"), "utf8");

  assert.match(source, /class="hero-agent-visual"/);
  assert.match(source, /Interactive agents/);
  assert.match(source, /href="agent\/learning-review-copy\.html"/);
  assert.match(source, /href="agent\/training-coach\.html"/);
  assert.match(source, /assets\/ask-elkins-mark\.svg/);
  assert.match(source, /assets\/training-coach-mark\.svg/);
  assert.match(
    source,
    /<a class="context-nav-agent" href="#training-coach"><img class="agent-nav-mark" src="assets\/training-coach-mark\.svg" alt="">AI Training Coach<\/a>/,
  );
});

test("learning, trainer, and access pages present the agent as available", async () => {
  for (const page of ["learn.html", "trainer-hub.html", "disability-ai.html"]) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(
      source,
      /<span class="agent-section-badge"><img class="agent-mark" src="assets\/ask-elkins-mark\.svg" alt="">Ask Elkins<\/span> \(beta\)/,
    );
    assert.match(source, /Available now/);
    assert.match(source, /agent\/learning-review-copy\.html/);
    assert.match(source, /agent\/site-navigator\.html/);
    assert.match(
      source,
      /<a class="context-nav-agent" href="#pathways-agent"><img class="agent-nav-mark" src="assets\/ask-elkins-mark\.svg" alt="">Ask Elkins<\/a>/,
    );
    assert.doesNotMatch(source, /coming soon/i);
  }
});

test("learning and trainer pages introduce core content before Ask Elkins", async () => {
  for (const page of ["learn.html", "trainer-hub.html"]) {
    const source = await readFile(path.join(root, page), "utf8");
    const startPosition = source.indexOf('id="start"');
    const pathwaysPosition = source.indexOf('id="pathways-agent"');

    assert.ok(startPosition >= 0);
    assert.ok(pathwaysPosition >= 0);
    assert.ok(startPosition < pathwaysPosition);
  }
});

test("Ask Elkins public pages provide return navigation", async () => {
  const styles = await readFile(path.join(root, "styles.css"), "utf8");
  const learningGuide = await readFile(
    path.join(root, "agent", "learning-review-copy.html"),
    "utf8",
  );
  const siteGuide = await readFile(
    path.join(root, "agent", "site-navigator.html"),
    "utf8",
  );

  for (const source of [learningGuide, siteGuide]) {
    assert.match(source, /class="agent-page-nav"/);
    assert.match(
      source,
      /<a class="agent-page-brand" href="\.\.\/index\.html"><img class="agent-nav-mark" src="\.\.\/assets\/ask-elkins-mark\.svg" alt="">Ask Elkins<\/a>/,
    );
    assert.match(source, /href="\.\.\/index\.html">← Home<\/a>/);
    assert.match(source, /href="\.\.\/learn\.html">Learn<\/a>/);
    assert.match(source, /href="\.\.\/trainer-hub\.html">Trainer Hub<\/a>/);
    assert.match(source, /assets\/ask-elkins-mark\.svg/);
  }

  assert.match(styles, /main\[data-learning-prototype\]::before/);
  assert.match(styles, /main\[data-site-navigator\]::before/);
  assert.match(styles, /background: url\("assets\/ask-elkins-mark\.svg"\)/);
  assert.match(
    styles,
    /\.agent-page-nav \.button-secondary \{[\s\S]*?color: var\(--ink\);/,
  );
  assert.match(styles, /top: 190px;/);
});

test("trainer hub explains build intake without exposing the internal ARB path", async () => {
  const source = await readFile(path.join(root, "trainer-hub.html"), "utf8");
  assert.match(source, /href="#build-intake-review">Build intake &amp; review<\/a>/);
  assert.match(source, /id="build-intake-review"/);
  assert.match(source, /Build intake &amp; architecture review\./);
  assert.match(source, /course, lab, or\s+training roadmap/);
  assert.match(source, /This is not a formal Architecture Review Board \(ARB\)/);
  assert.match(source, /not a new recurring meeting/);
  assert.doesNotMatch(
    source,
    /amazon\.sharepoint\.com\/sites\/AWSCertificationCATSteam/,
  );
});
