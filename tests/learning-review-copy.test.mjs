import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("public learning guide is released without opening the live agent", async () => {
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "public-learning-boundary.json"),
      "utf8",
    ),
  );

  assert.equal(boundary.feature.enabled, true);
  assert.equal(boundary.feature.visibility, "public_demo");
  assert.equal(boundary.feature.public_release, true);
  assert.equal(boundary.runtime.network, "disabled");
  assert.equal(boundary.runtime.provider, "none");
  assert.equal(boundary.storage.conversations, "none");
  assert.equal(boundary.analytics.provider, "plausible");
  assert.equal(boundary.analytics.monthly_spend_cap_usd, 25);
  assert.equal(boundary.assurance.human_decision, "review_complete");
  assert.equal(boundary.assurance.release_authorized, true);
});

test("public learning guide has a bounded optional follow-up path", async () => {
  const source = await readFile(
    path.join(root, "agent", "learning-review-copy.html"),
    "utf8",
  );
  const script = await readFile(
    path.join(root, "agent", "learning-prototype.js"),
    "utf8",
  );

  assert.match(source, /<title>Ask Elkins — Learning Guide<\/title>/);
  assert.match(source, /data-learning-boundary="public-demo"/);
  assert.match(source, /<span class="agent-section-badge"><img class="agent-mark"[^>]*>Learning guide<\/span> · beta/);
  assert.doesNotMatch(source, /agent-section-badge[^>]*>[^<]*Ask Elkins/);
  assert.match(source, /data-learning-status[^>]+aria-live="polite"/);
  assert.match(source, /data-learning-follow-up-input/);
  assert.match(source, /maxlength="240"/);
  assert.match(source, /Find a broader site pathway/);
  assert.match(source, /class="button button-primary learning-submit"/);
  assert.match(source, /class="learning-submit-mark"/);
  assert.match(source, /class="button button-secondary learning-follow-up-submit"/);
  assert.match(
    source,
    /class="callout learning-prototype-results"\s+data-learning-response\s+hidden/,
  );
  assert.ok(
    source.indexOf("data-learning-controls") <
      source.indexOf("Review limitation"),
    "review limitation should follow the learner controls",
  );
  assert.match(source, /learning-prototype\.js\?v=20261206-follow-up/);
  assert.match(source, /https:\/\/plausible\.io\/js\/script\.js/);
  assert.doesNotMatch(
    source.replace("https://plausible.io/js/script.js", ""),
    /https?:\/\//,
  );
  assert.match(source, /Anonymous usage measurement/);
  assert.match(source, /data-learning-feedback/);
  assert.doesNotMatch(
    script,
    /fetch\s*\(|localStorage|sessionStorage|XMLHttpRequest/,
  );
  assert.match(script, /publicLearningBoundary/);
  assert.match(script, /Learning Guide: Path Generated/);
  assert.match(script, /Learning Guide: Results Rendered/);
  assert.match(script, /classifySiteQuestion/);
  assert.match(script, /Site Navigator: Route Returned/);
});

test("public pages link to the released learning guide", async () => {
  for (const page of ["index.html", "learn.html", "trainer-hub.html"]) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /href="agent\/learning-review-copy\.html"/);
  }
});
