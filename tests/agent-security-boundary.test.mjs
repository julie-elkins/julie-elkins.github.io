import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function readAgentFile(name) {
  return readFile(path.join(root, "agent", name), "utf8");
}

test("public agent boundaries fail closed on provider credentials and external actions", async () => {
  const boundaryFiles = [
    "prototype-boundary.json",
    "public-demo-boundary.json",
    "public-learning-boundary.json",
    "portfolio-guide-boundary.json",
    "site-navigator-boundary.json",
    "training-coach-boundary.json",
  ];

  for (const filename of boundaryFiles) {
    const boundary = JSON.parse(await readAgentFile(filename));
    assert.equal(
      boundary.runtime?.provider_credentials_in_browser ?? false,
      false,
      filename,
    );
    assert.equal(boundary.actions?.external_actions ?? false, false, filename);
  }

  const portfolioBoundary = JSON.parse(
    await readAgentFile("portfolio-guide-boundary.json"),
  );
  assert.equal(portfolioBoundary.runtime.provider, "none");
  assert.equal(portfolioBoundary.runtime.network, "disabled");
  assert.equal(portfolioBoundary.runtime.external_actions, "none");

  const coachBoundary = JSON.parse(
    await readAgentFile("training-coach-boundary.json"),
  );
  assert.equal(coachBoundary.feature.live_model_release_authorized, true);
  assert.equal(coachBoundary.assurance.release_authorized, true);
});

test("public coach page exposes only the approved live endpoint", async () => {
  const page = await readAgentFile("training-coach.html");
  assert.match(
    page,
    /data-training-coach-live-endpoint="https:\/\/uf7wvi7u2m\.execute-api\.us-east-2\.amazonaws\.com\/v1\/public-training-coach"/,
  );
  assert.match(page, /secured, rate-limited live model route/);
  assert.match(page, /agent security\s+boundary/);
});

test("public agent source contains no common provider credential names", async () => {
  const files = [
    "training-coach.js",
    "site-navigator.js",
    "learning-prototype.js",
    "prototype-shell.js",
  ];
  const forbidden = /\b(?:AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|ANTHROPIC_API_KEY|OPENAI_API_KEY|api[_-]?key|private[_-]?key)\b/i;

  for (const filename of files) {
    assert.doesNotMatch(await readAgentFile(filename), forbidden, filename);
  }
});

test("security boundary explains the current release decision", async () => {
  const security = await readFile(path.join(root, "SECURITY.md"), "utf8");
  const agentSecurity = await readAgentFile("PORTFOLIO_AGENT_SECURITY.md");

  assert.match(security, /public Training Coach page uses a bounded live route/i);
  assert.match(security, /durable budget accounting/i);
  assert.match(agentSecurity, /bounded live-provider route/i);
  assert.match(agentSecurity, /approved source match/i);
});
