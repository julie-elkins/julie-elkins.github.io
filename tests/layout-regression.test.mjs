import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("Work and Roles pages keep their catalog grids to one readable column", async () => {
  const work = await readFile(path.join(root, "work.html"), "utf8");
  const roles = await readFile(path.join(root, "roles.html"), "utf8");
  const styles = await readFile(path.join(root, "cambridge.css"), "utf8");

  assert.match(work, /<body class="hub-page cambridge-page work-page">/);
  assert.match(roles, /<body class="hub-page cambridge-page roles-page">/);
  assert.match(
    styles,
    /\.work-page \.project-grid\s*\{[\s\S]*?grid-template-columns: minmax\(0, 1fr\);/,
  );
  assert.match(
    styles,
    /\.work-page \.project-card-featured\s*\{[\s\S]*?grid-column: auto;/,
  );
  assert.match(
    styles,
    /\.work-page \.hub-content-main > \.section\s*\{[\s\S]*?padding-top: 22px;[\s\S]*?padding-bottom: 26px;/,
  );
  assert.match(
    styles,
    /\.work-page \.hub-hero-inner\s*\{[\s\S]*?padding-top: 30px;[\s\S]*?padding-bottom: 16px;/,
  );
  assert.match(
    styles,
    /\.work-page \.project-card \+ \.project-card\s*\{[\s\S]*?margin-top: 0;[\s\S]*?border-top: 0;/,
  );
  assert.match(
    styles,
    /\.work-page #start\s*\{[\s\S]*?padding-top: 16px;[\s\S]*?padding-bottom: 26px;/,
  );
  assert.match(
    styles,
    /\.work-page #start \.section-heading\s*\{[\s\S]*?margin-bottom: 14px;/,
  );
  assert.match(
    styles,
    /\.work-page #start \.hub-path-card\s*\{[\s\S]*?gap: 5px;[\s\S]*?padding-top: 10px;[\s\S]*?padding-bottom: 11px;/,
  );
  assert.match(
    styles,
    /\.roles-page \.project-grid\s*\{[\s\S]*?grid-template-columns: minmax\(0, 1fr\);/,
  );
  assert.match(
    styles,
    /\.roles-page \.project-card\s*,[\s\S]*?grid-template-columns: 178px minmax\(0, 1fr\);/,
  );
  assert.match(
    styles,
    /\.roles-page \.project-card-featured\s*\{[\s\S]*?grid-column: auto;/,
  );
});
