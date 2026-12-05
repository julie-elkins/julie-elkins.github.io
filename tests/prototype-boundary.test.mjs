import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(root, "agent", "prototype-boundary.json");
const forbiddenKeys = new Set([
  "api_key",
  "apikey",
  "authorization",
  "credential",
  "email",
  "medical_record",
  "prompt",
  "raw_prompt",
  "raw_response",
  "response",
  "secret",
  "token",
  "transcript",
]);

async function loadConfig() {
  return JSON.parse(await readFile(configPath, "utf8"));
}

function collectKeys(value, pathName = "config") {
  const keys = [];
  if (Array.isArray(value)) {
    value.forEach((child, index) => {
      keys.push(...collectKeys(child, `${pathName}[${index}]`));
    });
  } else if (value && typeof value === "object") {
    Object.entries(value).forEach(([key, child]) => {
      keys.push([`${pathName}.${key}`, key.toLowerCase()]);
      keys.push(...collectKeys(child, `${pathName}.${key}`));
    });
  }
  return keys;
}

test("prototype remains disabled and invite-only", async () => {
  const config = await loadConfig();

  assert.equal(config.feature.enabled, false);
  assert.equal(config.feature.visibility, "invite_only");
  assert.equal(config.feature.public_release, false);
});

test("prototype is explicitly offline and has no browser provider credential", async () => {
  const config = await loadConfig();

  assert.equal(config.runtime.mode, "offline");
  assert.equal(config.runtime.network, "disabled");
  assert.equal(config.runtime.provider, "none");
  assert.equal(config.runtime.provider_credentials_in_browser, false);
});

test("prototype does not store conversations or perform external actions", async () => {
  const config = await loadConfig();

  assert.equal(config.storage.conversations, "none");
  assert.equal(config.storage.raw_transcripts, false);
  assert.equal(config.storage.feedback, "separate_redacted_only");
  assert.equal(config.actions.external_actions, false);
});

test("prototype keeps all site routes and requires human release review", async () => {
  const config = await loadConfig();

  assert.deepEqual(config.routes, [
    "site_navigation",
    "learning",
    "research",
    "portfolio_work",
    "access_and_disability",
    "work_pathways",
  ]);
  assert.equal(config.assurance.synthetic_fixtures_required, true);
  assert.equal(config.assurance.human_decision, "required");
  assert.equal(config.assurance.release_authorized, false);
});

test("boundary configuration contains no content-bearing or credential fields", async () => {
  const config = await loadConfig();
  const forbidden = collectKeys(config).filter(([, key]) =>
    forbiddenKeys.has(key)
  );

  assert.deepEqual(forbidden, []);
});
