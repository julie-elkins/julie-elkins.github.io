import assert from "node:assert/strict";
import test from "node:test";

import { evaluateTrainingCoach } from "../../agent/training-coach.js";

function citationIds(question) {
  return evaluateTrainingCoach(question).citations.map(
    (citation) => citation.source_id,
  );
}

test("provider anchor keeps an OpenAI eval question targeted", () => {
  assert.deepEqual(
    citationIds("What should a useful OpenAI eval make visible?"),
    ["openai-evals"],
  );
});

test("provider anchor keeps a Claude tool question targeted", () => {
  assert.deepEqual(
    citationIds("What should I make explicit when a Claude agent uses tools?"),
    ["anthropic-tool-use"],
  );
});

test("AWS DynamoDB endpoint question retrieves the reviewed endpoint record", () => {
  assert.deepEqual(
    citationIds(
      "What is the purpose of an Amazon DynamoDB gateway VPC endpoint?",
    ),
    ["aws-dynamodb-gateway-endpoints"],
  );
});

test("explicit multi-provider question keeps both relevant eval sources", () => {
  assert.deepEqual(
    citationIds(
      "How should OpenAI and Anthropic evaluation datasets be designed?",
    ),
    ["anthropic-eval-tool", "openai-evals"],
  );
});

test("generic eval question can retain cross-provider evidence", () => {
  assert.deepEqual(citationIds("What is an eval?"), [
    "anthropic-eval-tool",
    "openai-evals",
  ]);
});

test("broad agent-evaluation question does not cite tool-use guidance alone", () => {
  assert.deepEqual(citationIds("How do you evaluate an agent?"), [
    "anthropic-eval-tool",
    "openai-evals",
  ]);
});
