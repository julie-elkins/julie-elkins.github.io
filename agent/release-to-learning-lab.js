import learningCatalog from "./learning-catalog.json" with { type: "json" };

export const PROJECT_PROFILES = Object.freeze({
  retrieval: {
    label: "Retrieval application",
    focus: "grounding, citations, corpus readiness, and answer quality",
    families: ["model-api", "evaluation", "service-change"],
  },
  agent: {
    label: "Tool-using agent",
    focus: "tool choice, authorization, recovery, and observable outcomes",
    families: ["agent-capability", "model-api", "evaluation"],
  },
  evaluation: {
    label: "Evaluation or assurance harness",
    focus: "test cases, graders, uncertainty, refusals, and evidence",
    families: ["evaluation", "model-api"],
  },
  training: {
    label: "Technical learning or enablement",
    focus: "concepts, labs, learner evidence, and trainer support",
    families: ["model-api", "agent-capability", "evaluation", "service-change"],
  },
  exploring: {
    label: "Exploring without an active build",
    focus: "foundational understanding and career evidence",
    families: ["model-api", "agent-capability", "evaluation", "service-change"],
  },
});

const PROJECT_FOCUS_AREAS = Object.freeze({
  retrieval: ["cloud_architecture", "agent_systems", "ai_evaluation"],
  agent: ["agent_systems", "tool_boundaries", "ai_evaluation"],
  evaluation: ["ai_evaluation", "assurance", "accessibility_testing"],
  training: ["trainer_development", "accessibility_testing", "ai_evaluation"],
  exploring: [
    "cloud_architecture",
    "agent_systems",
    "ai_evaluation",
    "assurance",
    "accessibility_testing",
    "trainer_development",
  ],
});

const RECOMMENDED_RESOURCE_STATUS =
  "site_curated_pending_learner_currency_check";

export const RELEASE_SCENARIOS = Object.freeze({
  "model-api": {
    label: "Model or API capability",
    title: "A model or API capability changed",
    description:
      "The release may change what a build can do, how it is configured, or what evidence it needs.",
    learn: "Compare the official capability, limits, supported inputs, and lifecycle notes.",
    build: "Create a small bounded example that exercises one capability and one failure case.",
    prove: "Check behavior, cost or latency assumptions, and whether the result is supported by evidence.",
    grow: "Capture the capability as a practical model-integration skill.",
  },
  "agent-capability": {
    label: "Agent or tool capability",
    title: "An agent or tool capability changed",
    description:
      "The release may affect tool selection, authorization, recovery, or how an agent reports its work.",
    learn: "Trace the new capability through tools, permissions, state, and observable outcomes.",
    build: "Build a bounded tool-using path with a refusal or recovery case.",
    prove: "Separate transport success from task success and inspect the evidence for both.",
    grow: "Record an agent-systems artifact that shows safe orchestration.",
  },
  evaluation: {
    label: "Evaluation or safety guidance",
    title: "Evaluation or safety guidance changed",
    description:
      "The release may change how quality, grounding, safety, or readiness should be measured.",
    learn: "Identify the decision, required evidence, grader limits, and unresolved uncertainty.",
    build: "Add one positive case, one negative control, and one human-review case.",
    prove: "Check that the evaluation can fail and that a passing result does not overclaim.",
    grow: "Publish a compact evaluation record or benchmark lesson.",
  },
  "service-change": {
    label: "Service lifecycle or terminology",
    title: "A service lifecycle or terminology change appeared",
    description:
      "The release may affect a dependency, example, course explanation, or maintenance plan.",
    learn: "Read the authoritative change notice and identify the affected concept or dependency.",
    build: "Update a small example or compare the current and replacement path.",
    prove: "Verify the example still works and document what remains unverified.",
    grow: "Turn the change into a maintenance or architecture lesson.",
  },
});

export const OFFICIAL_SOURCES = Object.freeze({
  aws: {
    label: "AWS / Bedrock official docs",
    href: "https://docs.aws.amazon.com/bedrock/",
    description: "Use the service documentation for capabilities, limits, and lifecycle notes.",
  },
  anthropic: {
    label: "Anthropic / Claude official docs",
    href: "https://docs.anthropic.com/",
    description: "Use the developer documentation for Claude capabilities, tool use, and evaluations.",
  },
  openai: {
    label: "OpenAI official docs",
    href: "https://platform.openai.com/docs/",
    description: "Use the platform documentation for model behavior, APIs, and evaluation guidance.",
  },
  stripe: {
    label: "Stripe official docs",
    href: "https://docs.stripe.com/",
    description: "Use the product documentation for integration behavior, requirements, and maintenance.",
  },
  evaluation: {
    label: "Evaluation guidance",
    href: "https://docs.anthropic.com/en/docs/build-with-claude/develop-tests",
    description: "Use an official evaluation guide to make cases, graders, and failure conditions explicit.",
  },
});

export const SAMPLE_BUILDS = Object.freeze({
  none: {
    label: "No sample build",
    href: "",
    description: "Start with a blank learning artifact and keep the exercise small.",
  },
  assurance: {
    label: "Agent Assurance Harness",
    href: "https://github.com/julie-elkins/agent-assurance-harness",
    description: "A public harness for evidence, abstention, safety, privacy, and release controls.",
  },
  coach: {
    label: "AI Training Coach",
    href: "https://github.com/julie-elkins/ai-training-coach",
    description: "A public learning project for bounded technical instruction and evidence.",
  },
  retrieval: {
    label: "Northwind Connect AI",
    href: "https://github.com/julie-elkins/northwind-connect-ai",
    description: "An applied retrieval-quality study covering corpus readiness and safeguards.",
  },
  validity: {
    label: "LLM Eval Validity",
    href: "https://github.com/julie-elkins/llm-eval-validity",
    description: "Research on evaluator reliability, disagreement, uncertainty, and decision validity.",
  },
  questions: {
    label: "AI Evaluation Question Engine",
    href: "https://github.com/julie-elkins/ai-evaluation-question-engine",
    description: "A public question-design project for structured evaluation practice.",
  },
});

const RELEVANCE = Object.freeze({
  direct: {
    status: "Matters now",
    tone: "direct",
    reason: "The selected release family overlaps your current project focus.",
  },
  adjacent: {
    status: "Worth exploring",
    tone: "adjacent",
    reason: "The release is close enough to your work to justify a bounded learning exercise.",
  },
  growth: {
    status: "Useful for skill growth",
    tone: "growth",
    reason: "You do not need an active dependency to turn this release into career evidence.",
  },
  monitor: {
    status: "Monitor",
    tone: "monitor",
    reason: "The release may matter later, but the current profile does not establish a direct need.",
  },
});

function addText(documentRef, parent, tagName, text, className = "") {
  const element = documentRef.createElement(tagName);
  if (className) element.className = className;
  element.textContent = text;
  parent.append(element);
  return element;
}

function readSelection(documentRef, selector) {
  return documentRef.querySelector(selector)?.value || "";
}

function addLink(documentRef, parent, source, className = "") {
  if (!source?.href) return;
  const link = documentRef.createElement("a");
  if (className) link.className = className;
  link.href = source.href;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = source.label;
  parent.append(link);
}

function addList(documentRef, parent, items) {
  const list = documentRef.createElement("ul");
  for (const item of items) addText(documentRef, list, "li", item);
  parent.append(list);
  return list;
}

function addFact(documentRef, parent, label, value) {
  const fact = documentRef.createElement("div");
  addText(documentRef, fact, "dt", label);
  addText(documentRef, fact, "dd", value);
  parent.append(fact);
  return fact;
}

function renderResourceDetails(documentRef, parent, resource) {
  const details = documentRef.createElement("details");
  details.className = "release-lab-resource-details";
  addText(documentRef, details, "summary", "More details");

  const facts = documentRef.createElement("dl");
  facts.className = "release-lab-training-facts";
  addFact(documentRef, facts, "Provider", resource.provider);
  addFact(documentRef, facts, "Format", resource.kind.replaceAll("_", " "));
  addFact(documentRef, facts, "Level", resource.level);
  addFact(
    documentRef,
    facts,
    "Time",
    `${resource.estimated_minutes} minutes`,
  );
  addFact(
    documentRef,
    facts,
    "Cost",
    resource.cost_status.replaceAll("_", " "),
  );
  addFact(
    documentRef,
    facts,
    "Review",
    `Reviewed ${resource.reviewed_on} · due ${resource.review_due}`,
  );
  details.append(facts);

  addText(
    documentRef,
    details,
    "p",
    `Skill: ${resource.skill}`,
    "release-lab-training-skill",
  );
  const links = documentRef.createElement("div");
  links.className = "release-lab-training-links";
  if (resource.author && resource.author_url) {
    addLink(
      documentRef,
      links,
      { href: resource.author_url, label: `About ${resource.author} ↗` },
    );
  }
  details.append(links);
  addText(
    documentRef,
    details,
    "p",
    `Prerequisites: ${resource.prerequisites.join(" ")}`,
    "release-lab-training-prerequisites",
  );
  const evidence = documentRef.createElement("div");
  evidence.className = "release-lab-resource-evidence";
  addText(
    documentRef,
    evidence,
    "p",
    "Evidence to collect",
    "release-lab-choice-label",
  );
  addList(documentRef, evidence, resource.evidence_to_collect);
  details.append(evidence);

  parent.append(details);
  return details;
}

function resourceMatches(resource, projectKey, releaseKey) {
  const projectMatches =
    resource.project_shapes.includes(projectKey) ||
    resource.project_shapes.includes("all");
  const releaseMatches =
    resource.release_families.includes(releaseKey) ||
    resource.release_families.includes("all");
  const focusMatches = resource.focus_areas.some((focusArea) =>
    PROJECT_FOCUS_AREAS[projectKey]?.includes(focusArea),
  );
  return projectMatches && releaseMatches && focusMatches;
}

export function selectRecommendedResources(
  projectKey,
  releaseKey,
  {
    resourceCatalog = learningCatalog,
    asOf = new Date().toISOString().slice(0, 10),
    limit = 2,
  } = {},
) {
  if (!PROJECT_PROFILES[projectKey] || !RELEASE_SCENARIOS[releaseKey]) {
    return {
      status: "no_course_selected",
      resources: [],
      reason: "Choose a supported project shape and release family first.",
    };
  }

  const resources = (resourceCatalog.recommended_resources || []).filter(
    (resource) =>
      resource.review_status === RECOMMENDED_RESOURCE_STATUS &&
      resource.review_due >= asOf &&
      resourceMatches(resource, projectKey, releaseKey),
  );

  if (!resources.length) {
    return {
      status: "no_course_selected",
      resources: [],
      reason:
        "No current reviewed learning resource matched both the selected project shape and release family.",
    };
  }

  return {
    status: "selected",
    resources: resources.slice(0, limit),
    reason:
      "Selected from the site-curated catalog using the project shape, release family, and current review date.",
  };
}

function renderRecommendedResources(
  documentRef,
  result,
  projectKey,
  releaseKey,
) {
  const section = documentRef.createElement("section");
  section.className = "release-lab-training";
  section.setAttribute("aria-labelledby", "release-lab-training-title");
  addText(
    documentRef,
    section,
    "p",
    "Recommended training",
    "release-lab-section-label",
  );
  addText(
    documentRef,
    section,
    "h4",
    "Recommended next step.",
    "release-lab-subsection-title",
  ).id = "release-lab-training-title";

  const recommendation = selectRecommendedResources(projectKey, releaseKey);
  if (recommendation.status === "no_course_selected") {
    addText(
      documentRef,
      section,
      "p",
      "No reviewed resource selected.",
      "release-lab-training-status",
    );
    addText(documentRef, section, "p", recommendation.reason);
  } else {
    addText(
      documentRef,
      section,
      "p",
      "Start with the primary recommendation. Open more details only when you need to check fit, cost, prerequisites, or evidence.",
      "release-lab-training-intro",
    );
    for (const [index, resource] of recommendation.resources.entries()) {
      let resourceParent = section;
      let optionalDetails;
      if (index > 0) {
        optionalDetails = documentRef.createElement("details");
        optionalDetails.className = "release-lab-training-optional";
        addText(
          documentRef,
          optionalDetails,
          "summary",
          "02 · Optional practice",
        );
        resourceParent = optionalDetails;
      }
      const card = documentRef.createElement("article");
      card.className = "release-lab-training-resource";
      if (index === 0) card.className += " release-lab-training-primary";
      if (index === 0) {
        addText(
          documentRef,
          card,
          "p",
          "01 · Primary recommendation",
          "release-lab-resource-label",
        );
      }
      addText(documentRef, card, "h5", resource.title);
      addText(
        documentRef,
        card,
        "p",
        `${resource.provider} · ${resource.estimated_minutes} minutes · ${resource.level}`,
        "release-lab-training-summary",
      );
      const links = documentRef.createElement("div");
      links.className = "release-lab-training-links";
      addLink(
        documentRef,
        links,
        { href: resource.url, label: "Open the current provider page ↗" },
      );
      card.append(links);
      addText(
        documentRef,
        card,
        "p",
        `Why this fits: ${resource.selection_reason}`,
        "release-lab-training-reason",
      );
      renderResourceDetails(documentRef, card, resource);
      resourceParent.append(card);
      if (optionalDetails) section.append(optionalDetails);
    }
  }

  addText(
    documentRef,
    section,
    "p",
    "Before enrolling, confirm the provider’s current content, accessibility, prerequisites, availability, time, and cost. Completion is not proof that a system is correct, secure, production-ready, or safe to release.",
    "release-lab-training-note",
  );
  result.append(section);
}

export function classifyRelevance(projectKey, releaseKey) {
  if (!PROJECT_PROFILES[projectKey] || !RELEASE_SCENARIOS[releaseKey]) {
    return RELEVANCE.monitor;
  }
  if (projectKey === "exploring") return RELEVANCE.growth;
  if (PROJECT_PROFILES[projectKey].families.includes(releaseKey)) {
    return projectKey === "training" ? RELEVANCE.adjacent : RELEVANCE.direct;
  }
  return RELEVANCE.monitor;
}

function renderPathSteps(documentRef, result, release) {
  const section = documentRef.createElement("section");
  section.className = "release-lab-path-section";
  section.setAttribute("aria-labelledby", "release-lab-path-title");
  addText(documentRef, section, "p", "Your learning path", "release-lab-section-label");
  addText(
    documentRef,
    section,
    "h4",
    "Learn, build, prove, grow.",
    "release-lab-subsection-title",
  ).id = "release-lab-path-title";
  const path = documentRef.createElement("div");
  path.className = "release-lab-path";
  path.setAttribute("role", "list");
  for (const [label, value] of [
    ["Learn", release.learn],
    ["Build", release.build],
    ["Prove", release.prove],
    ["Grow", release.grow],
  ]) {
    const step = documentRef.createElement("div");
    step.setAttribute("role", "listitem");
    addText(documentRef, step, "p", label, "release-lab-path-label");
    addText(documentRef, step, "p", value);
    path.append(step);
  }
  section.append(path);
  result.append(section);
}

function renderSourceAndBuild(documentRef, result, sourceKey, buildKey) {
  const source = OFFICIAL_SOURCES[sourceKey] || OFFICIAL_SOURCES.aws;
  const build = SAMPLE_BUILDS[buildKey] || SAMPLE_BUILDS.none;
  const section = documentRef.createElement("section");
  section.className = "release-lab-start";
  section.setAttribute("aria-labelledby", "release-lab-start-title");
  addText(documentRef, section, "p", "Start here", "release-lab-section-label");
  addText(
    documentRef,
    section,
    "h4",
    "Use the source and build to make the release concrete.",
    "release-lab-subsection-title",
  ).id = "release-lab-start-title";
  const choices = documentRef.createElement("div");
  choices.className = "release-lab-choices";

  const sourceCard = documentRef.createElement("div");
  sourceCard.className = "release-lab-choice";
  addText(documentRef, sourceCard, "p", "Official source", "release-lab-choice-label");
  addLink(documentRef, sourceCard, source, "release-lab-choice-link");
  addText(documentRef, sourceCard, "p", source.description);
  choices.append(sourceCard);

  const buildCard = documentRef.createElement("div");
  buildCard.className = "release-lab-choice";
  addText(documentRef, buildCard, "p", "Sample build", "release-lab-choice-label");
  if (build.href) {
    addLink(documentRef, buildCard, build, "release-lab-choice-link");
  } else {
    addText(documentRef, buildCard, "p", build.label, "release-lab-choice-link");
  }
  addText(documentRef, buildCard, "p", build.description);
  choices.append(buildCard);

  section.append(choices);
  result.append(section);
}

function renderEvidence(documentRef, result) {
  const section = documentRef.createElement("section");
  section.className = "release-lab-evidence-section";
  section.setAttribute("aria-labelledby", "release-lab-evidence-title");
  addText(documentRef, section, "p", "Evidence to collect", "release-lab-section-label");
  addText(
    documentRef,
    section,
    "h4",
    "Finish with proof another person can inspect.",
    "release-lab-subsection-title",
  ).id = "release-lab-evidence-title";
  addList(documentRef, section, [
    "One official source passage or release note you relied on.",
    "One useful case and one failure or refusal case.",
    "What remains unverified and who should review it.",
  ]);
  addText(
    documentRef,
    section,
    "p",
    "Use this as a learning record, not as proof that a system is ready to release.",
    "release-lab-evidence-note",
  );
  result.append(section);
}

export function renderRelevanceReview(
  documentRef,
  output,
  projectKey,
  releaseKey,
  sourceKey = "aws",
  buildKey = "none",
  includeLearningPath = false,
) {
  const project = PROJECT_PROFILES[projectKey] || PROJECT_PROFILES.exploring;
  const release = RELEASE_SCENARIOS[releaseKey] || RELEASE_SCENARIOS["model-api"];
  const relevance = classifyRelevance(projectKey, releaseKey);

  output.replaceChildren();
  const result = documentRef.createElement("article");
  result.className = `release-lab-result release-lab-result-${relevance.tone}`;
  result.setAttribute("aria-labelledby", "release-lab-result-title");

  addText(documentRef, result, "p", relevance.status, "release-lab-status");
  addText(documentRef, result, "h3", release.title, "release-lab-result-title");
  addText(documentRef, result, "p", relevance.reason);
  addText(
    documentRef,
    result,
    "p",
    `Profile: ${project.label} · Focus: ${project.focus}`,
    "release-lab-result-meta",
  );

  if (includeLearningPath) {
    renderSourceAndBuild(documentRef, result, sourceKey, buildKey);
    renderRecommendedResources(documentRef, result, projectKey, releaseKey);
  }
  renderPathSteps(documentRef, result, release);
  if (includeLearningPath) {
    renderEvidence(documentRef, result);
  }
  addText(
    documentRef,
    result,
    "p",
    "This is learning guidance, not a production, certification, or release-impact decision.",
    "article-source-note",
  );
  output.append(result);
}

export function mountReleaseToLearningLab(documentRef = document) {
  const form = documentRef.querySelector("[data-release-lab-form]");
  const output = documentRef.querySelector("[data-release-lab-output]");
  if (!form || !output) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const action = event.submitter?.dataset.action || "relevance";
    renderRelevanceReview(
      documentRef,
      output,
      readSelection(documentRef, "[data-release-lab-project]"),
      readSelection(documentRef, "[data-release-lab-release]"),
      readSelection(documentRef, "[data-release-lab-source]"),
      readSelection(documentRef, "[data-release-lab-build]"),
      action === "learning-path",
    );
    output.hidden = false;
    output.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  });
}

if (typeof document !== "undefined") {
  mountReleaseToLearningLab();
}
