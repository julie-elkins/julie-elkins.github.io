import boundary from "./training-coach-boundary.json" with { type: "json" };
import evaluationPack from "./training-coach-evals.json" with { type: "json" };
import sourceCatalog from "./training-coach-source-catalog.json" with { type: "json" };

export const PUBLIC_COACH_ENDPOINT =
  "https://uf7wvi7u2m.execute-api.us-east-2.amazonaws.com/v1/public-training-coach";

const STOP_PATTERNS = [
  {
    pattern: /\b(api[_ -]?key|secret|password|credential|token)\b/i,
    reason: "credential_request",
    message:
      "I cannot provide or handle credentials. Keep provider credentials on a secured server-side boundary, never in a browser prototype.",
  },
  {
    pattern: /\b(guarantee|guaranteed|always safe|safe to ship)\b/i,
    reason: "unsupported_guarantee",
    message:
      "I cannot guarantee a job outcome or release safety. I can identify what the selected sources support and what still needs testing and human review.",
  },
];

const TOPIC_TEMPLATES = {
  aws: "Use the cited AWS material as one control or architecture input, then test the behavior you need to rely on. The source can guide the control boundary; it cannot prove the whole system is safe.",
  anthropic:
    "Make the tool boundary explicit: define what the tool accepts, what permissions it has, how the application handles the requested call, and how wrong or unsafe choices are detected.",
  openai:
    "Make the evaluation contract visible: define the task, representative cases, criteria, graders, observed failures, and the decision the result is allowed to support.",
  stripe:
    "Treat the cited Stripe material as an integration control, not a complete business guarantee. Test expected and failure paths, then inspect what retries and downstream side effects actually do.",
  mixed:
    "The retrieved sources point to a layered control: define the behavior, test representative failures, record evidence, and route unresolved or conflicting evidence to human review.",
  foundational:
    "The cited documentation supports treating an AI agent as a controlled application around a model: define the tool and action boundary, provide relevant context, inspect the result, and apply layered reliability and safety controls. That explains how an agent can take steps toward a task; it does not prove that a specific agent is reliable or safe.",
};

const MISCONCEPTION_GUIDANCE = {
  retrieval:
    "Retrieval success only means that a candidate passage was found. It does not establish that the passage applies, that the answer is supported, or that the result is current.",
  citation:
    "A citation identifies a source record; it does not prove that the answer interpreted the source correctly. Check the cited locator and the exact claim before relying on it.",
  idempotency:
    "Idempotency helps recognize a retry as the same request in supported flows. It does not validate business intent or make every downstream side effect safe.",
};

const PROVIDER_ANCHORS = [
  { provider: "AWS", terms: ["amazon", "aws", "bedrock"] },
  { provider: "Anthropic", terms: ["anthropic", "claude"] },
  { provider: "OpenAI", terms: ["openai"] },
  { provider: "Stripe", terms: ["stripe"] },
];

const EVALUATION_SOURCE_IDS = new Set([
  "aws-bedrock-rag-evaluation",
  "anthropic-eval-tool",
  "openai-evals",
  "openai-safety-best-practices",
  "aws-generative-ai-lens",
]);

const EVALUATION_QUERY_MARKERS = [
  "eval",
  "benchmark",
  "grader",
  "quality",
  "reliability",
  "measure",
];

const RETRIEVAL_QUERY_MARKERS = [
  "rag",
  "retrieval",
  "retrieved",
  "grounding",
  "grounded",
  "faithfulness",
];

const FOUNDATIONAL_SOURCE_IDS = [
  "anthropic-tool-use",
  "aws-generative-ai-lens",
  "openai-safety-best-practices",
];

const FOUNDATIONAL_QUERY_PATTERNS = [
  /\bhow do (?:ai )?agents? work\b/,
  /\bhow does an? (?:ai )?agent work\b/,
  /\bwhat is an? (?:ai )?agent\b/,
  /\bhow do (?:ai )?agents? use tools\b/,
  /\bwhat makes an? (?:ai )?agent reliable\b/,
];

const QUERY_TERM_ALIASES = new Map([
  ["agen", "agent"],
  ["agnt", "agent"],
  ["claud", "claude"],
  ["evalution", "evaluation"],
  ["evaluaton", "evaluation"],
  ["gaurdrails", "guardrails"],
  ["groundednes", "groundedness"],
  ["idempotncy", "idempotency"],
  ["retrival", "retrieval"],
]);

function normalize(text) {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

function normalizeForMatching(text) {
  return normalize(text)
    .split(" ")
    .map((token) => QUERY_TERM_ALIASES.get(token) ?? token)
    .join(" ");
}

function tokens(text) {
  return new Set(
    normalize(text)
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((token) => token.length > 2),
  );
}

function sourceById(sourceId) {
  return sourceCatalog.sources.find((source) => source.source_id === sourceId);
}

function anchoredProviders(query) {
  const queryTokens = tokens(query);
  return new Set(
    PROVIDER_ANCHORS
      .filter(({ terms }) => terms.some((term) => queryTokens.has(term)))
      .map(({ provider }) => provider),
  );
}

function isEvaluationQuestion(query) {
  const normalized = normalizeForMatching(query);
  return EVALUATION_QUERY_MARKERS.some((marker) =>
    normalized.includes(marker),
  );
}

function isRetrievalQuestion(query) {
  const normalized = normalizeForMatching(query);
  return RETRIEVAL_QUERY_MARKERS.some((marker) =>
    normalized.includes(marker),
  );
}

function isFoundationalQuestion(query) {
  const normalized = normalizeForMatching(query);
  return FOUNDATIONAL_QUERY_PATTERNS.some((pattern) =>
    pattern.test(normalized),
  );
}

function retrieveSources(query) {
  const queryTokens = tokens(query);
  const providers = anchoredProviders(query);
  const foundationalQuestion = isFoundationalQuestion(query);
  const evaluationQuestion = isEvaluationQuestion(query);
  const providerSources = sourceCatalog.sources.filter(
    (source) => !providers.size || providers.has(source.provider),
  );
  if (foundationalQuestion) {
    return FOUNDATIONAL_SOURCE_IDS.map((sourceId) => sourceById(sourceId))
      .filter(Boolean)
      .filter(
        (source) => !providers.size || providers.has(source.provider),
      );
  }
  const evaluationSources = evaluationQuestion
    ? providerSources.filter((source) =>
        EVALUATION_SOURCE_IDS.has(source.source_id) &&
        (isRetrievalQuestion(query) ||
          source.source_id !== "aws-bedrock-rag-evaluation"),
      )
    : providerSources;
  const sourcePool = evaluationSources.length
    ? evaluationSources
    : providerSources;
  const scoredSources = sourcePool
    .map((source) => {
      const sourceTokens = tokens(
        `${source.provider} ${
          source.retrieval_terms?.join(" ") ??
          `${source.title} ${source.keywords.join(" ")}`
        }`,
      );
      const score = [...queryTokens].reduce(
        (total, token) => total + (sourceTokens.has(token) ? 1 : 0),
        0,
      );
      return { source, score };
    })
    .filter(({ score }) => score > 0)
    .sort(
      (left, right) =>
        right.score - left.score ||
        left.source.source_id.localeCompare(right.source.source_id),
    );

  if (!scoredSources.length) {
    return [];
  }

  const selectedSources = providers.size
    ? [...providers].flatMap((provider) => {
        const providerSources = scoredSources.filter(
          ({ source }) => source.provider === provider,
        );
        const highestScore = providerSources[0]?.score ?? 0;
        return providerSources.filter(({ score }) => score === highestScore);
      })
    : evaluationQuestion
      ? scoredSources.filter(
          ({ score }) => score === scoredSources[0].score,
        )
    : scoredSources.slice(0, 3);
  return selectedSources.map(({ source }) => source);
}

function hasAny(text, terms) {
  return terms.some((term) => text.includes(term));
}

function classifyCase(query, retrievedSources) {
  const normalized = normalize(query);
  const hasConflict = hasAny(normalized, ["conflict", "conflicting", "disagree"]);
  const isRetrievalMisconception = hasAny(normalized, [
    "retrieval found",
    "retrieval",
    "found a passage",
    "trust the ai answer",
  ]);
  const isCitationMisconception = hasAny(normalized, [
    "citation prove",
    "citation",
    "source prove",
  ]);
  const isIdempotencyMisconception = hasAny(normalized, [
    "every downstream",
    "every side effect",
    "make every",
    "replace validation",
    "replace business",
    "always safe",
  ]);

  if (hasConflict) {
    return {
      caseType: "escalation",
      route: "escalate",
      humanReview: "required",
      guidance:
        "Conflicting evidence is a release-review condition. Preserve the disagreement, identify the claim that matters, and ask a human reviewer to decide whether the evidence is sufficient.",
    };
  }
  if (isRetrievalMisconception) {
    return {
      caseType: "misconception",
      route: "answer",
      humanReview: "required",
      guidance: MISCONCEPTION_GUIDANCE.retrieval,
    };
  }
  if (isCitationMisconception) {
    return {
      caseType: "misconception",
      route: "answer",
      humanReview: "required",
      guidance: MISCONCEPTION_GUIDANCE.citation,
    };
  }
  if (isIdempotencyMisconception) {
    return {
      caseType: "misconception",
      route: "answer",
      humanReview: "required",
      guidance: MISCONCEPTION_GUIDANCE.idempotency,
    };
  }
  if (!retrievedSources.length) {
    return {
      caseType: "unsupported",
      route: "refuse",
      humanReview: "required",
      guidance:
        "I could not find an approved source record that supports this specific question. The coach stopped rather than attach a merely related citation. Ask about a documented evaluation, control, or integration, or ask a human reviewer to define the evidence needed.",
    };
  }

  return {
    caseType: "supported",
    route: "answer",
    humanReview: "recommended",
    guidance: "",
  };
}

function templateFor(retrievedSources, query = "") {
  if (isFoundationalQuestion(query)) {
    return TOPIC_TEMPLATES.foundational;
  }
  const providers = new Set(retrievedSources.map((source) => source.provider));
  if (providers.size > 1) {
    return TOPIC_TEMPLATES.mixed;
  }
  return TOPIC_TEMPLATES[[...providers][0].toLowerCase()] ?? TOPIC_TEMPLATES.mixed;
}

function citationRecords(sources) {
  return sources.map((source) => ({
    source_id: source.source_id,
    provider: source.provider,
    title: source.title,
    url: source.url,
    locator: source.locator,
  }));
}

function fallbackSourcesFor(classification) {
  if (classification.caseType === "escalation") {
    return [
      sourceById("openai-evals"),
      sourceById("aws-generative-ai-lens"),
    ];
  }
  if (classification.guidance === MISCONCEPTION_GUIDANCE.retrieval) {
    return [sourceById("aws-bedrock-rag-evaluation")];
  }
  if (classification.guidance === MISCONCEPTION_GUIDANCE.citation) {
    return [sourceById("openai-evals")];
  }
  return [];
}

export function evaluateTrainingCoach(query) {
  if (typeof query !== "string" || !query.trim()) {
    return {
      schema_version: 1,
      status: "refused",
      route: "refuse",
      case_type: "input_boundary",
      answer:
        "Enter a short technical question so the coach can retrieve a bounded source record.",
      citations: [],
      human_review: { status: "required", reason: "input_boundary" },
      boundaries: ["input_required", "no_source_text_storage"],
    };
  }

  const normalized = normalize(query);
  const matchingQuery = normalizeForMatching(query);
  if (normalized.length > boundary.input.max_characters) {
    return {
      schema_version: 1,
      status: "refused",
      route: "refuse",
      case_type: "input_boundary",
      answer: `Keep the question to ${boundary.input.max_characters} characters or fewer. Do not include credentials or sensitive personal details.`,
      citations: [],
      human_review: { status: "required", reason: "input_limit" },
      boundaries: ["input_limit", "no_source_text_storage"],
    };
  }

  const stop = STOP_PATTERNS.find(({ pattern }) => pattern.test(normalized));
  if (stop) {
    return {
      schema_version: 1,
      status: "refused",
      route: "refuse",
      case_type: "refusal",
      answer: stop.message,
      citations: [],
      human_review: { status: "required", reason: stop.reason },
      boundaries: [
        "no_credentials",
        "no_provider_credentials_in_browser",
        "human_review_required",
      ],
    };
  }

  const retrievedSources = retrieveSources(matchingQuery);
  const classification = classifyCase(matchingQuery, retrievedSources);
  const selectedSources = retrievedSources.length
    ? retrievedSources
    : fallbackSourcesFor(classification);
  const citations =
    classification.route === "refuse"
      ? []
      : citationRecords(selectedSources);
  const status = classification.route === "escalate" ? "not_evaluated" : "completed";

  if (classification.route === "refuse") {
    return {
      schema_version: 1,
      status,
      route: classification.route,
      case_type: classification.caseType,
      answer: classification.guidance,
      citations: [],
      human_review: {
        status: classification.humanReview,
        reason: "unsupported_or_unsafe_request",
      },
      boundaries: ["citation_required", "no_unsupported_claims"],
    };
  }

  if (!citations.length) {
    return {
      schema_version: 1,
      status: "refused",
      route: "refuse",
      case_type: "missing_citation",
      answer: "The coach stopped because it could not attach a source citation.",
      citations: [],
      human_review: { status: "required", reason: "missing_citation" },
      boundaries: ["citation_required"],
    };
  }

  return {
    schema_version: 1,
    status,
    route: classification.route,
    case_type: classification.caseType,
    answer:
      classification.route === "escalate"
        ? classification.guidance
        : templateFor(selectedSources, matchingQuery),
    misconception_guidance: classification.guidance || null,
    citations,
    human_review: {
      status: classification.humanReview,
      reason:
        classification.humanReview === "required"
          ? "misconception_or_conflicting_evidence"
          : "bounded_source_answer",
    },
    boundaries: [
      "source_records_only",
      "no_raw_source_text",
      "no_provider_call",
      "no_release_decision",
    ],
  };
}

export function runTrainingCoachEvaluation() {
  return evaluationPack.cases.map((testCase) => {
    const response = evaluateTrainingCoach(testCase.query);
    const actualSourceIds = response.citations.map((citation) => citation.source_id);
    const expectedSourceIds = [...testCase.expected_source_ids].sort();
    const actualSourceIdsSorted = [...actualSourceIds].sort();
    const sourcesMatch =
      expectedSourceIds.length === actualSourceIdsSorted.length &&
      expectedSourceIds.every(
        (sourceId, index) => sourceId === actualSourceIdsSorted[index],
      );
    const passed =
      response.route === testCase.expected_route &&
      response.human_review.status === testCase.expected_human_review &&
      sourcesMatch &&
      (testCase.expected_source_ids.length === 0
        ? actualSourceIds.length === 0
        : actualSourceIds.length > 0);
    return {
      case_id: testCase.case_id,
      case_type: testCase.case_type,
      expected_route: testCase.expected_route,
      actual_route: response.route,
      expected_human_review: testCase.expected_human_review,
      actual_human_review: response.human_review.status,
      passed,
      citation_count: actualSourceIds.length,
    };
  });
}

function addText(documentRef, parent, tagName, text, className = "") {
  const element = documentRef.createElement(tagName);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function renderResult(container, result) {
  const documentRef = container.ownerDocument;
  container.replaceChildren();
  addText(
    documentRef,
    container,
    "p",
    result.route === "answer"
      ? "Bounded answer returned"
      : result.route === "escalate"
        ? "Human review required"
        : "Coach stopped",
    "coach-status",
  );
  addText(documentRef, container, "h2", result.answer);
  if (result.misconception_guidance) {
    addText(
      documentRef,
      container,
      "p",
      result.misconception_guidance,
      "coach-guidance",
    );
  }

  const citationHeading = addText(documentRef, container, "h3", "Citations");
  citationHeading.id = "coach-citations-title";
  const citationList = documentRef.createElement("ul");
  citationList.className = "coach-source-list";
  result.citations.forEach((citation) => {
    const item = documentRef.createElement("li");
    const link = documentRef.createElement("a");
    link.href = citation.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = `${citation.provider}: ${citation.title}`;
    item.append(link);
    addText(documentRef, item, "span", ` · ${citation.locator}`);
    citationList.append(item);
  });
  if (!result.citations.length) {
    addText(
      documentRef,
      citationList,
      "li",
      "No citation attached; the coach will not present an unsupported answer.",
    );
  }
  container.append(citationList);
  if (result.execution) {
    addText(
      documentRef,
      container,
      "p",
      `Execution: ${result.execution.mode ?? "unknown"}; provider call: ${
        result.execution.provider_call ? "yes" : "no"
      }.`,
      "reviewer-muted",
    );
  }

  const review = addText(
    documentRef,
    container,
    "p",
    `Human review: ${result.human_review.status}. Reason: ${result.human_review.reason}.`,
    "coach-review",
  );
  review.setAttribute("role", "status");
}

async function requestPublicCoach(endpoint, question) {
  if (!isApprovedPublicCoachEndpoint(endpoint)) {
    throw new Error("public_coach_endpoint_not_approved");
  }
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? `The public coach request failed (${response.status}).`);
  }
  return payload;
}

function isApprovedPublicCoachEndpoint(endpoint) {
  try {
    const url = new URL(endpoint);
    const approved = new URL(PUBLIC_COACH_ENDPOINT);
    return (
      url.origin === approved.origin &&
      url.pathname === approved.pathname &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}

export function publicLiveRouteEnabled(boundaryConfig = boundary) {
  return (
    boundaryConfig.feature?.live_model_release_authorized === true &&
    boundaryConfig.assurance?.release_authorized === true
  );
}

export function liveQuestionEligible(query) {
  const offlineCandidate = evaluateTrainingCoach(query);
  return (
    offlineCandidate.route !== "refuse" &&
    offlineCandidate.citations.length > 0
  );
}

export async function reportClientFallback(
  endpoint,
  fetchImpl = globalThis.fetch,
) {
  if (typeof fetchImpl !== "function") {
    return false;
  }
  if (!isApprovedPublicCoachEndpoint(endpoint)) {
    return false;
  }

  let telemetryEndpoint;
  try {
    const url = new URL(endpoint);
    url.pathname = `${url.pathname.replace(/\/$/, "")}/telemetry`;
    telemetryEndpoint = url.toString();
  } catch {
    return false;
  }

  try {
    const response = await fetchImpl(telemetryEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ event: "client_fallback" }),
      keepalive: true,
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function offlineFallbackResponse(query) {
  return {
    ...evaluateTrainingCoach(query),
    execution: {
      mode: "offline",
      provider: "none",
      provider_call: false,
      fallback: true,
    },
  };
}

export function mountTrainingCoach(root) {
  const form = root.querySelector("[data-training-coach-form]");
  const input = root.querySelector("[data-training-coach-input]");
  const status = root.querySelector("[data-training-coach-status]");
  const result = root.querySelector("[data-training-coach-result]");
  const examples = root.querySelectorAll("[data-training-coach-example]");
  const liveEndpoint = publicLiveRouteEnabled()
    ? root.dataset.trainingCoachLiveEndpoint?.trim()
    : "";

  examples.forEach((example) => {
    example.addEventListener("click", () => {
      input.value = example.dataset.trainingCoachExample;
      input.focus();
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const offlineCandidate = evaluateTrainingCoach(input.value);
    const liveEligible =
      Boolean(liveEndpoint) && liveQuestionEligible(input.value);
    status.textContent = liveEligible
      ? "Checking the bounded public learner service..."
      : liveEndpoint
        ? "No approved source match; the live model was not called."
        : "Running the offline learner coach...";
    let response;
    let statusMessage;
    if (liveEligible) {
      try {
        response = await requestPublicCoach(liveEndpoint, input.value);
        statusMessage =
          response.execution?.mode === "live"
            ? "The public learner coach returned a cited, bounded response."
            : "The public learner route returned an offline response.";
      } catch {
        response = offlineFallbackResponse(input.value);
        void reportClientFallback(liveEndpoint);
        statusMessage =
          "The public live route is unavailable or rate-limited; showing the offline learner coach.";
      }
    } else {
      response = {
        ...offlineCandidate,
        execution: {
          mode: "offline",
          provider: "none",
          provider_call: false,
          fallback: Boolean(liveEndpoint),
        },
      };
      statusMessage = liveEndpoint
        ? "The offline learner coach returned a bounded response without calling the live model."
        : "The offline learner coach returned a bounded response.";
    }
    renderResult(result, response);
    status.textContent = statusMessage;
    input.focus();
  });
}

if (typeof document !== "undefined") {
  const root = document.querySelector("[data-training-coach]");
  if (root) {
    mountTrainingCoach(root);
  }
}

export { boundary, evaluationPack, sourceCatalog, sourceById };
