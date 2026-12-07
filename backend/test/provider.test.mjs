import assert from "node:assert/strict";
import test from "node:test";

import { createProviderAdapter } from "../src/provider.mjs";

test("Anthropic adapter keeps the key in the server-side header", async () => {
  let request;
  const adapter = createProviderAdapter(
    {
      mode: "live",
      provider: "anthropic",
      liveTrialAuthorized: true,
      model: "test-model",
      apiKey: "server-only-test-key",
      providerTimeoutMs: 100,
    },
    async (url, options) => {
      request = { url, options };
      return new Response(
        JSON.stringify({
          content: [
            {
              type: "text",
              text: JSON.stringify({
                route: "answer",
                answer: "A bounded answer.",
                citation_source_ids: ["openai-evals"],
                human_review: "recommended",
              }),
            },
          ],
          usage: { input_tokens: 10, output_tokens: 20 },
        }),
        { status: 200 },
      );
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

  assert.equal(request.url, "https://api.anthropic.com/v1/messages");
  assert.equal(request.options.headers["x-api-key"], "server-only-test-key");
  assert.equal(request.options.headers.authorization, undefined);
  assert.equal(
    JSON.stringify(JSON.parse(request.options.body)).includes(
      "server-only-test-key",
    ),
    false,
  );
  assert.equal(result.response.citations[0].source_id, "openai-evals");
  assert.deepEqual(result.usage, { input_tokens: 10, output_tokens: 20 });
});
