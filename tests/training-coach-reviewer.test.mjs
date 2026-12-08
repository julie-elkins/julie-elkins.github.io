import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("private reviewer page uses Cognito PKCE and the authenticated API", async () => {
  const page = await readFile(
    path.join(root, "agent", "training-coach-reviewer.html"),
    "utf8",
  );
  const script = await readFile(
    path.join(root, "agent", "training-coach-reviewer.js"),
    "utf8",
  );
  const config = await readFile(
    path.join(root, "agent", "training-coach-reviewer-config.js"),
    "utf8",
  );

  assert.match(page, /private reviewer/i);
  assert.match(page, /Sign in with Cognito/);
  assert.match(script, /code_challenge_method/);
  assert.match(script, /code_verifier/);
  assert.match(script, /authorization: `Bearer \$\{identityToken\}`/);
  assert.match(config, /apiBaseUrl/);
  assert.match(config, /cognitoDomain/);
  assert.match(config, /262250696140/);
  assert.doesNotMatch(script, /localStorage|document\.cookie/);
  assert.doesNotMatch(config, /api[_-]?key|secret|password|private[_-]?key/i);
});
