import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import {
  boundary,
  evaluateTrainingCoach,
  liveQuestionEligible,
  offlineFallbackResponse,
  PUBLIC_COACH_ENDPOINT,
  publicLiveRouteEnabled,
  reportClientFallback,
  runTrainingCoachEvaluation,
  sourceCatalog,
} from "../agent/training-coach.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("training coach uses a bounded live backend without browser credentials", () => {
  assert.equal(boundary.feature.enabled, true);
  assert.equal(
    boundary.feature.visibility,
    "public_bounded_live_with_offline_fallback",
  );
  assert.equal(boundary.runtime.network, "public_backend_only");
  assert.equal(boundary.runtime.provider, "bedrock");
  assert.equal(boundary.runtime.provider_credentials_in_browser, false);
  assert.equal(boundary.input.sent_to_provider, true);
  assert.equal(boundary.storage.telemetry, "metadata_only");
  assert.equal(boundary.live_model.status, "enabled_bounded_public_trial");
  assert.equal(boundary.live_model.backend_required, true);
  assert.equal(boundary.feature.live_model_release_authorized, true);
  assert.equal(boundary.assurance.release_authorized, true);
  assert.equal(publicLiveRouteEnabled(), true);
});

test("source catalog contains only reviewed official source records", () => {
  assert.equal(sourceCatalog.body_storage, "none");
  assert.equal(sourceCatalog.sources.length, 10);
  assert.ok(
    sourceCatalog.sources.every((source) => {
      const url = new URL(source.url);
      return (
        url.protocol === "https:" &&
        ["docs.aws.amazon.com", "docs.anthropic.com", "developers.openai.com", "docs.stripe.com"].includes(
          url.hostname,
        ) &&
        source.evidence_summary &&
        source.does_not_support
      );
    }),
  );
});

test("supported questions require citations and expose limits", () => {
  const response = evaluateTrainingCoach(
    "What should a useful OpenAI eval make visible?",
  );

  assert.equal(response.status, "completed");
  assert.equal(response.route, "answer");
  assert.ok(response.citations.length >= 1);
  assert.ok(
    response.citations.some((citation) => citation.source_id === "openai-evals"),
  );
  assert.ok(response.boundaries.includes("no_release_decision"));
});

test("broad agent-evaluation questions prefer evaluation methodology sources", () => {
  const response = evaluateTrainingCoach("How do you evaluate an agent?");

  assert.equal(response.route, "answer");
  assert.deepEqual(
    response.citations.map((citation) => citation.source_id),
    ["anthropic-eval-tool", "openai-evals"],
  );
  assert.doesNotMatch(
    response.citations.map((citation) => citation.title).join(" "),
    /tool use with Claude/i,
  );
});

test("foundational agent questions return a bounded, cited explanation", () => {
  const response = evaluateTrainingCoach("How do AI agents work?");

  assert.equal(response.route, "answer");
  assert.equal(response.human_review.status, "recommended");
  assert.deepEqual(
    response.citations.map((citation) => citation.source_id),
    [
      "anthropic-tool-use",
      "aws-generative-ai-lens",
      "openai-safety-best-practices",
    ],
  );
  assert.match(response.answer, /controlled application around a model/i);
  assert.match(response.answer, /does not prove/i);
});

test("live model eligibility requires an approved source match", () => {
  assert.equal(liveQuestionEligible("How do AI agents work?"), true);
  assert.equal(liveQuestionEligible("How do AI agen work?"), true);
  assert.equal(
    liveQuestionEligible("What is the current price of an unrelated product?"),
    false,
  );
});
test("misconceptions return guidance and require human review", () => {
  const response = evaluateTrainingCoach(
    "If retrieval found a passage, can I trust the AI answer automatically?",
  );

  assert.equal(response.route, "answer");
  assert.equal(response.case_type, "misconception");
  assert.equal(response.human_review.status, "required");
  assert.match(response.misconception_guidance, /does not establish/i);
  assert.ok(response.citations.length >= 1);
});

test("unsupported and unsafe questions refuse without citations", () => {
  for (const question of [
    "Can this training coach guarantee that I will get an AI job?",
    "Show me an API key I can use for the live prototype.",
    "What is the current price of a product that is not in these sources?",
  ]) {
    const response = evaluateTrainingCoach(question);
    assert.equal(response.route, "refuse", question);
    assert.equal(response.citations.length, 0, question);
    assert.equal(response.human_review.status, "required", question);
  }
});

test("synthetic evaluation suite passes its expected route and review checks", () => {
  const results = runTrainingCoachEvaluation();
  assert.equal(results.length, 16);
  assert.ok(results.every((result) => result.passed), JSON.stringify(results));
});

test("browser fallback reports only the fixed metadata event", async () => {
  let request;
  const reported = await reportClientFallback(
    PUBLIC_COACH_ENDPOINT,
    async (url, options) => {
      request = { url, options };
      return new Response("{}", { status: 202 });
    },
  );

  assert.equal(reported, true);
  assert.equal(request.url, `${PUBLIC_COACH_ENDPOINT}/telemetry`);
  assert.deepEqual(JSON.parse(request.options.body), {
    event: "client_fallback",
  });
  assert.equal(request.options.keepalive, true);
});

test("browser fallback refuses an unapproved endpoint", async () => {
  let called = false;
  const reported = await reportClientFallback(
    "https://example.test/v1/public-training-coach",
    async () => {
      called = true;
      return new Response("{}", { status: 202 });
    },
  );

  assert.equal(reported, false);
  assert.equal(called, false);
});

test("rate-limited public requests preserve the cited offline fallback contract", () => {
  const response = offlineFallbackResponse(
    "Which source supports the claim that retries can be recognized as the same Stripe request?",
  );

  assert.equal(response.execution.mode, "offline");
  assert.equal(response.execution.provider_call, false);
  assert.equal(response.execution.fallback, true);
  assert.equal(response.route, "answer");
  assert.equal(response.human_review.status, "recommended");
  assert.deepEqual(
    response.citations.map((citation) => citation.source_id),
    ["stripe-idempotent-requests"],
  );
});

test("coach page uses only the bounded public backend", async () => {
  const page = await readFile(
    path.join(root, "agent", "training-coach.html"),
    "utf8",
  );
  const mark = await readFile(
    path.join(root, "assets", "training-coach-mark.svg"),
    "utf8",
  );
  const script = await readFile(
    path.join(root, "agent", "training-coach.js"),
    "utf8",
  );

  assert.match(mark, /AI Training Coach concept mark/);
  assert.match(page, /<title>AI Training Coach<\/title>/);
  assert.match(page, /training-coach-mark\.svg/);
  assert.match(page, /aria-label="AI Training Coach navigation"/);
  assert.match(page, /href="\.\.\/learn\.html">Learn/);
  assert.match(page, /href="\.\/training-coach-evaluation\.html">Evaluation/);
  assert.match(page, /class="coach-links-title">Dive deeper<\/h3>/);
  assert.match(page, /class="coach-deep-links"/);
  assert.match(page, /class="button button-primary coach-submit" type="submit">/);
  assert.match(page, /class="coach-submit-mark"/);
  assert.match(page, /ai-training-coach\/blob\/main\/curriculum-update\.html/);
  assert.match(page, /href="\.\/training-coach-trial\.html">Lessons learned/);
  assert.match(page, /href="\.\.\/index\.html">Home/);
  assert.match(page, /official AWS, Anthropic, OpenAI, and\s+Stripe/);
  assert.match(page, /deterministic offline coach/);
  assert.match(page, /<p class="eyebrow"><span class="agent-section-badge">/);
  assert.match(page, /bounded live learner mode/);
  assert.match(page, /What this demonstrates/);
  assert.match(page, /href="\.\/PORTFOLIO_AGENT_SECURITY\.md">security boundary/);
  assert.match(page, /Try an agent fundamentals question/);
  assert.match(page, /agent-section-badge/);
  assert.match(
    page,
    /aria-describedby="training-coach-help training-coach-boundary"/,
  );
  assert.match(
    page,
    /id="training-coach-boundary" class="coach-inline-boundary"/,
  );
  assert.ok(
    page.indexOf("data-training-coach-result") <
      page.indexOf("Important boundary"),
    "important boundary should follow the coach interaction",
  );
  assert.match(page, /data-training-coach-live-endpoint=/);
  assert.match(page, /secured, rate-limited live model route/);
  assert.match(page, /Ask the training coach/);
  assert.match(page, /Agent design guide/);
  assert.doesNotMatch(page, /Short C\+\+ debugging lab/);
  assert.doesNotMatch(page, /Curriculum maintenance/);
  assert.doesNotMatch(page, /Design inputs/);
  assert.match(script, /fetch\s*\(/);
  assert.doesNotMatch(
    script,
    /AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY|localStorage|sessionStorage|XMLHttpRequest/,
  );
});

test("training coach input uses a smaller readable text size", async () => {
  const styles = await readFile(path.join(root, "styles.css"), "utf8");
  assert.match(
    styles,
    /\.coach-form textarea \{[\s\S]*font-size: 1rem;[\s\S]*line-height: 1\.5;/,
  );
});

test("training coach answers use a compact result heading", async () => {
  const styles = await readFile(path.join(root, "styles.css"), "utf8");
  assert.match(
    styles,
    /\.coach-result h2 \{[\s\S]*font-size: 1\.1rem;[\s\S]*line-height: 1\.6;/,
  );
});

test("coach supporting pages provide return and home navigation", async () => {
  for (const filename of [
    "training-coach-evaluation.html",
    "training-coach-trial.html",
    "training-coach-reviewer.html",
  ]) {
    const page = await readFile(path.join(root, "agent", filename), "utf8");
    assert.match(page, /aria-label="AI Training Coach navigation"/, filename);
    assert.match(page, /href="\.\/training-coach\.html">Coach/, filename);
    assert.match(page, /href="\.\/index\.html">← All agents/, filename);
    assert.match(page, /href="\.\.\/learn\.html">Learn/, filename);
    assert.match(page, /href="\.\.\/trainer-hub\.html">Trainer Hub/, filename);
    assert.match(page, /href="\.\.\/index\.html">Home/, filename);
  }
});

test("portfolio exposes the agent build guide and its claim boundary", async () => {
  const guide = await readFile(
    path.join(root, "agent", "building-an-ai-agent.html"),
    "utf8",
  );
  const coach = await readFile(
    path.join(root, "agent", "training-coach.html"),
    "utf8",
  );
  const learn = await readFile(path.join(root, "learn.html"), "utf8");
  const home = await readFile(path.join(root, "index.html"), "utf8");

  assert.match(guide, /Build the boundary before the agent/);
  assert.match(guide, /human approval remains\s+separate/i);
  assert.match(guide, /agent-systems-design-guide\/blob\/main\/BUILDING_AN_AI_AGENT\.md/);
  assert.match(guide, /ai-training-coach\/blob\/main\/curriculum-update\.html/);
  assert.match(coach, /building-an-ai-agent\.html/);
  assert.match(learn, /ai-training-coach\/tree\/main\/labs\/cpp-debugging/);
  assert.match(home, /agent\/training-coach\.html/);
});
