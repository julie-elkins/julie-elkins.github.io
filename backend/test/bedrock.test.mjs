import assert from "node:assert/strict";
import test from "node:test";

import { createProviderAdapter } from "../src/provider.mjs";

test("Bedrock adapter sends a bounded Converse request without an API key", async () => {
  let request;
  const adapter = createProviderAdapter(
    {
      mode: "live",
      provider: "bedrock",
      liveTrialAuthorized: true,
      bedrockIamAuthorized: true,
      model: "approved-bedrock-model",
      region: "us-east-2",
      providerTimeoutMs: 100,
      providerConnectionTimeoutMs: 25,
    },
    undefined,
    {
      bedrockSendImpl: async (payload) => {
        request = payload;
        return {
          output: {
            message: {
              content: [
                {
                  text: JSON.stringify({
                    route: "answer",
                    answer: "A bounded answer.",
                    citation_source_ids: ["openai-evals"],
                    human_review: "recommended",
                  }),
                },
              ],
            },
          },
          usage: {
            inputTokens: 11,
            outputTokens: 21,
          },
        };
      },
    },
  );

  const result = await adapter.generate({
    question: "What should a useful OpenAI eval make visible?",
    sources: [
      {
        source_id: "openai-evals",
        provider: "OpenAI",
        title: "Evals guide",
        locator: "Evals",
        evidence_summary: "Make criteria and graders explicit.",
        does_not_support: "A score alone proves readiness.",
      },
    ],
  });

  assert.equal(request.region, "us-east-2");
  assert.equal(request.input.modelId, "approved-bedrock-model");
  assert.equal(request.connectionTimeoutMs, 25);
  assert.equal(request.socketTimeoutMs, 100);
  assert.equal(request.input.inferenceConfig.temperature, 0);
  assert.equal(request.input.inferenceConfig.maxTokens, 500);
  assert.equal(
    JSON.stringify(request.input).includes("api-key"),
    false,
  );
  assert.deepEqual(result.usage, { input_tokens: 11, output_tokens: 21 });
  assert.equal(result.response.citations[0].source_id, "openai-evals");
});
