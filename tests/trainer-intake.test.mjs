import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("trainer hub links the public build-intake worksheet", async () => {
  const source = await readFile(path.join(root, "trainer-hub.html"), "utf8");
  assert.match(
    source,
    /href="templates\/BUILD_INTAKE_WORKSHEET\.md" download/,
  );
  assert.match(source, /Open or download the build-intake worksheet/);
});

test("build-intake worksheet is public-safe and reusable", async () => {
  const source = await readFile(
    path.join(root, "templates", "BUILD_INTAKE_WORKSHEET.md"),
    "utf8",
  );
  assert.match(source, /Build-intake worksheet/);
  assert.match(source, /Request/);
  assert.match(source, /Existing landscape/);
  assert.match(source, /Constraints and dependencies/);
  assert.match(source, /Sequencing/);
  assert.match(source, /Triage record/);
  assert.match(source, /not an approval\s+form/);
  assert.match(source, /Do not paste unpublished exam content/);
  assert.doesNotMatch(source, /amazon\.sharepoint\.com/);
});
