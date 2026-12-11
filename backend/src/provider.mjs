import { providerPrompt, providerResponseFromText } from "./policy.mjs";

export class ProviderConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ProviderConfigurationError";
  }
}

export class ProviderRequestError extends Error {
  constructor(message) {
    super(message);
    this.name = "ProviderRequestError";
  }
}

function createAnthropicAdapter(config, fetchImpl) {
  if (!config.apiKey || !config.model) {
    throw new ProviderConfigurationError("provider_credentials_or_model_missing");
  }
  if (typeof fetchImpl !== "function") {
    throw new ProviderConfigurationError("fetch_unavailable");
  }

  return {
    enabled: true,
    provider: "anthropic",
    async generate({ question, sources }) {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        config.providerTimeoutMs,
      );

      try {
        const response = await fetchImpl("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "anthropic-version": "2023-06-01",
            "x-api-key": config.apiKey,
          },
          body: JSON.stringify({
            model: config.model,
            max_tokens: 500,
            temperature: 0,
            system:
              "You are a bounded technical training coach. Never claim that a source proves more than its evidence summary supports. Return only the requested JSON.",
            messages: [
              {
                role: "user",
                content: providerPrompt(question, sources),
              },
            ],
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new ProviderRequestError(`provider_http_${response.status}`);
        }
        const payload = await response.json();
        const text = payload?.content?.find(
          (part) => part?.type === "text",
        )?.text;
        if (!text) {
          throw new ProviderRequestError("provider_text_missing");
        }

        return {
          response: providerResponseFromText(text, sources, question),
          usage: {
            input_tokens: payload?.usage?.input_tokens ?? null,
            output_tokens: payload?.usage?.output_tokens ?? null,
          },
        };
      } catch (error) {
        if (error.name === "AbortError") {
          throw new ProviderRequestError("provider_timeout");
        }
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}

async function defaultBedrockSend({
  input,
  region,
  signal,
  connectionTimeoutMs,
  socketTimeoutMs,
}) {
  const { BedrockRuntimeClient, ConverseCommand } = await import(
    "@aws-sdk/client-bedrock-runtime"
  );
  const { NodeHttpHandler } = await import("@smithy/node-http-handler");
  const client = new BedrockRuntimeClient({
    region,
    requestHandler: new NodeHttpHandler({
      connectionTimeout: connectionTimeoutMs,
      socketTimeout: socketTimeoutMs,
    }),
  });
  return client.send(new ConverseCommand(input), { abortSignal: signal });
}

function createBedrockAdapter(config, bedrockSendImpl = defaultBedrockSend) {
  if (!config.model || !config.bedrockIamAuthorized) {
    throw new ProviderConfigurationError(
      "bedrock_model_or_iam_authorization_missing",
    );
  }

  return {
    enabled: true,
    provider: "bedrock",
    async generate({ question, sources }) {
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        config.providerTimeoutMs,
      );

      try {
        const payload = await bedrockSendImpl({
          region: config.region,
          signal: controller.signal,
          connectionTimeoutMs: config.providerConnectionTimeoutMs,
          socketTimeoutMs: config.providerTimeoutMs,
          input: {
            modelId: config.model,
            system: [
              {
                text:
                  "You are a bounded technical training coach. Never claim that a source proves more than its evidence summary supports. Return only the requested JSON.",
              },
            ],
            messages: [
              {
                role: "user",
                content: [{ text: providerPrompt(question, sources) }],
              },
            ],
            inferenceConfig: {
              maxTokens: 500,
              temperature: 0,
            },
          },
        });
        const text = payload?.output?.message?.content?.find(
          (part) => typeof part?.text === "string",
        )?.text;
        if (!text) {
          throw new ProviderRequestError("provider_text_missing");
        }
        return {
          response: providerResponseFromText(text, sources, question),
          usage: {
            input_tokens: payload?.usage?.inputTokens ?? null,
            output_tokens: payload?.usage?.outputTokens ?? null,
          },
        };
      } catch (error) {
        if (error?.name === "AbortError") {
          throw new ProviderRequestError("provider_timeout");
        }
        throw error;
      } finally {
        clearTimeout(timeout);
      }
    },
  };
}

export function createProviderAdapter(
  config,
  fetchImpl = globalThis.fetch,
  dependencies = {},
) {
  if (config.mode !== "live") {
    return {
      enabled: false,
      provider: "none",
      async generate() {
        throw new ProviderConfigurationError("provider_disabled");
      },
    };
  }

  if (!["anthropic", "bedrock"].includes(config.provider)) {
    throw new ProviderConfigurationError("unsupported_provider");
  }
  if (!config.liveTrialAuthorized) {
    throw new ProviderConfigurationError("live_trial_not_authorized");
  }

  if (config.provider === "bedrock") {
    return createBedrockAdapter(config, dependencies.bedrockSendImpl);
  }
  return createAnthropicAdapter(config, fetchImpl);
}
