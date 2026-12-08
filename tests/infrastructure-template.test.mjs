import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = path.join(root, "backend", "infra", "template.yaml");

test("optional public routes are not explicit dependencies of the always-present API stage", async () => {
  const template = await readFile(templatePath, "utf8");
  const stage = template.match(
    /  CoachApiStage:\n([\s\S]*?)(?=\n  [A-Z][A-Za-z0-9]+:|\nOutputs:|$)/
  )?.[1];

  assert.ok(stage, "CoachApiStage must remain a top-level resource");
  assert.doesNotMatch(stage, /DependsOn:/);
  assert.doesNotMatch(
    stage,
    /POST \/v1\/public-training-coach\/telemetry/,
    "the conditional telemetry route must use the stage defaults"
  );
  assert.match(
    template,
    /  PublicCoachQuestionRoute:\n    Condition: EnablePublicLearner/
  );
  assert.match(
    template,
    /  PublicCoachTelemetryRoute:\n    Condition: EnablePublicLearner/
  );
});
