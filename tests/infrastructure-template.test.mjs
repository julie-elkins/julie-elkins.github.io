import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const templatePath = path.join(root, "backend", "infra", "template.yaml");
const edgeTemplatePath = path.join(root, "backend", "infra", "edge-template.yaml");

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

test("runtime logs use a retained KMS boundary with extended retention", async () => {
  const template = await readFile(templatePath, "utf8");

  assert.match(template, /  CoachLogsKey:\n    Type: AWS::KMS::Key/);
  assert.match(template, /EnableKeyRotation: true/);
  assert.match(template, /LogGroupName: !Sub \/aws\/lambda\/\$\{ProjectName\}-coach\n      KmsKeyId: !GetAtt CoachLogsKey\.Arn\n      RetentionInDays: 30/);
  assert.match(template, /LogGroupName: !Sub \/aws\/apigateway\/\$\{ProjectName\}\n      KmsKeyId: !GetAtt CoachLogsKey\.Arn\n      RetentionInDays: 30/);
});

test("edge stack keeps the public learner route behind CloudFront and WAF", async () => {
  const template = await readFile(edgeTemplatePath, "utf8");

  assert.match(template, /Scope: CLOUDFRONT/);
  assert.match(template, /RateBasedStatement:/);
  assert.match(template, /WebACLId: !GetAtt EdgeWebAcl\.Arn/);
  assert.match(template, /DefaultAction:\n        Block: \{\}/);
  assert.match(template, /Name: allow-public-learner-paths/);
  assert.match(template, /ScopeDownStatement:/);
  assert.match(template, /OriginProtocolPolicy: https-only/);
  assert.match(template, /HeaderName: x-coach-origin-verify/);
  assert.match(template, /HeaderValue: !Ref EdgeOriginVerifySecret/);
  assert.match(template, /CachePolicyId: 4135ea2d-6df8-44a3-9df3-4b5a84be39ad/);
  assert.match(template, /OriginRequestPolicyId: b689b0a8-53d0-40ab-baf2-68738e2966ac/);
});
