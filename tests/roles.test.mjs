import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Roles page explains customer-facing technical role fit", async () => {
  const source = await readFile(path.join(root, "roles.html"), "utf8");

  assert.match(source, /<title>Roles — Julie Elkins<\/title>/);
  assert.match(source, /Forward Deployed Engineer/);
  assert.match(source, /Solutions Architect/);
  assert.match(source, /Solutions Engineer/);
  assert.match(source, /AI Evaluation and Technical Enablement/);
  assert.match(
    source,
    /ai-design-guides\/blob\/main\/templates\/customer-discovery-and-solution-working-session\.md/,
  );
  assert.match(source, /href="roles\.html" aria-current="page">Roles<\/a>/);
});

test("Primary site pages link to the roles tab", async () => {
  for (const page of [
    "index.html",
    "about.html",
    "work.html",
    "learn.html",
    "videos.html",
    "disability-ai.html",
    "trainer-hub.html",
    "research.html",
  ]) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /href="roles\.html">Roles<\/a>/);
  }
});
