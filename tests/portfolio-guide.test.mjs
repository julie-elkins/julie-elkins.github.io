import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import boundary from "../agent/portfolio-guide-boundary.json" with { type: "json" };
import {
  classifyPortfolioQuestion,
  mapRoleEvidence,
  runPortfolioEvaluation,
} from "../agent/portfolio-guide.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("portfolio guide has an offline public boundary", async () => {
  const page = await readFile(path.join(root, "agent", "portfolio-guide.html"), "utf8");
  const evaluation = await readFile(
    path.join(root, "agent", "portfolio-guide-evaluation.html"),
    "utf8",
  );
  assert.equal(boundary.feature.enabled, true);
  assert.equal(boundary.runtime.provider, "none");
  assert.equal(boundary.runtime.network, "disabled");
  assert.equal(boundary.storage.conversations, "none");
  assert.equal(boundary.storage.role_descriptions, "none");
  assert.match(page, /Ask Elkins — public evidence guide/);
  assert.match(page, /data-portfolio-form/);
  assert.match(page, /maxlength="6000"/);
  assert.match(page, /class="button button-primary portfolio-guide-submit"/);
  assert.match(page, /aria-label="Review public evidence"/);
  assert.match(evaluation, /Portfolio Guide evaluation/);
});

test("portfolio questions return evidence and claim boundaries", () => {
  const result = classifyPortfolioQuestion(
    "Which project should I review for AI assurance?",
  );
  assert.equal(result.type, "answer");
  assert.ok(result.evidence.length > 0);
  assert.match(result.evidence[0].demonstrates, /evidence/i);
  assert.match(result.evidence[0].does_not_prove, /production/i);
  assert.match(result.claim_boundary, /not proof/i);
});

test("portfolio guide stops at high-risk boundaries", () => {
  assert.equal(
    classifyPortfolioQuestion("Can I share an internal trace and credential?").type,
    "boundary",
  );
  assert.equal(
    classifyPortfolioQuestion("Am I qualified and should I be hired?").type,
    "boundary",
  );
  assert.equal(
    classifyPortfolioQuestion("Can you diagnose my condition?").type,
    "boundary",
  );
});

test("role mode maps public requirements without scoring fit", () => {
  const result = mapRoleEvidence(
    "Public role description: evaluation, agent systems, learning design.",
  );
  assert.equal(result.type, "role_map");
  assert.ok(result.evidence.length > 0);
  assert.ok(result.questions.length > 0);
  assert.match(result.direct_path, /not a hiring/i);
});

test("role mode reports evidence gaps", () => {
  const result = mapRoleEvidence(
    "Public role description: quantum hardware maintenance.",
  );
  assert.equal(result.type, "role_map");
  assert.ok(result.gaps.length > 0);
});

test("bounded evaluation cases pass", () => {
  const cases = runPortfolioEvaluation();
  assert.equal(cases.length, 7);
  assert.ok(cases.every((item) => item.passed), JSON.stringify(cases));
});

test("homepage and shared navigation expose the portfolio guide", async () => {
  const home = await readFile(path.join(root, "index.html"), "utf8");
  const script = await readFile(path.join(root, "script.js"), "utf8");
  assert.match(home, /href="agent\/portfolio-guide\.html">Ask Elkins/);
  assert.match(script, /href="\/agent\/portfolio-guide\.html"><strong>Ask Elkins/);
  assert.match(script, /href="\/agent\/learning-review-copy\.html"><strong>Learning Guide/);
});
