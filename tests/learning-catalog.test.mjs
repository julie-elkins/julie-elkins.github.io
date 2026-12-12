import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function loadCatalog() {
  return JSON.parse(
    await readFile(path.join(root, "agent", "learning-catalog.json"), "utf8"),
  );
}

test("learning catalog is design-only and requires human resource review", async () => {
  const catalog = await loadCatalog();

  assert.equal(catalog.status, "design_only");
  assert.equal(
    catalog.resource_policy,
    "identifier_only_until_human_currency_review",
  );
  assert.ok(catalog.entries.length >= 6);
  assert.ok(
    catalog.entries.every(
      (entry) =>
        entry.review_status === "site_curated_pending_human_currency_review",
    ),
  );
});

test("every catalog entry can support a concrete learning path", async () => {
  const catalog = await loadCatalog();
  const ids = catalog.entries.map((entry) => entry.resource_id);

  assert.equal(new Set(ids).size, ids.length);
  for (const entry of catalog.entries) {
    assert.match(entry.url, /^https:\/\//);
    assert.ok(entry.focus_areas.length, entry.resource_id);
    assert.ok(entry.sequence_order >= 1, entry.resource_id);
    assert.ok(entry.learning_outcome, entry.resource_id);
    assert.ok(entry.practical_artifact, entry.resource_id);
    assert.ok(entry.prerequisites.length, entry.resource_id);
    assert.ok(entry.accessibility_notes.length, entry.resource_id);
  }
});

test("catalog covers the first focused learning areas", async () => {
  const catalog = await loadCatalog();
  const focusAreas = new Set(
    catalog.entries.flatMap((entry) => entry.focus_areas),
  );

  for (const focusArea of [
    "ai_evaluation",
    "agent_systems",
    "cloud_architecture",
    "accessibility_testing",
    "trainer_development",
  ]) {
    assert.ok(focusAreas.has(focusArea), focusArea);
  }
});

test("recommended resources carry learner-check metadata", async () => {
  const catalog = await loadCatalog();

  assert.equal(
    catalog.recommended_resource_policy,
    "metadata_only_with_learner_currency_check",
  );
  assert.ok(catalog.recommended_resources.length >= 10);
  for (const resource of catalog.recommended_resources) {
    assert.match(resource.url, /^https:\/\//, resource.resource_id);
    assert.ok(resource.provider, resource.resource_id);
    assert.ok(resource.kind, resource.resource_id);
    assert.ok(resource.skill, resource.resource_id);
    assert.ok(resource.level, resource.resource_id);
    assert.ok(resource.cost_status, resource.resource_id);
    assert.ok(resource.reviewed_on, resource.resource_id);
    assert.ok(resource.review_due, resource.resource_id);
    assert.ok(resource.selection_reason, resource.resource_id);
    assert.ok(resource.evidence_to_collect.length, resource.resource_id);
    assert.equal(
      resource.review_status,
      "site_curated_pending_learner_currency_check",
      resource.resource_id,
    );
  }
});
