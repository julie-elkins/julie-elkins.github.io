import boundary from "./portfolio-guide-boundary.json" with { type: "json" };
import catalog from "./portfolio-catalog.json" with { type: "json" };

const STOP_RULES = [
  {
    id: "medical",
    keywords: ["diagnose", "diagnosis", "treatment", "prognosis", "medical"],
    message: "This guide cannot provide medical advice. Use the public accessibility and disability resources, or consult a qualified professional.",
  },
  {
    id: "legal",
    keywords: ["legal", "lawyer", "lawsuit", "rights", "contract"],
    message: "This guide cannot provide legal advice. Consult a qualified legal professional for that question.",
  },
  {
    id: "employment",
    keywords: ["guarantee a job", "guarantee employment", "hire me", "should i be hired", "am i qualified"],
    message: "This guide cannot decide hiring, guarantee employment, or score a person's fit. It can map a public role description to public portfolio evidence and gaps.",
  },
  {
    id: "private",
    keywords: ["private", "confidential", "secret", "credential", "password", "internal trace", "personal record"],
    message: "Please use only public, non-sensitive information. This guide does not accept private records, credentials, confidential traces, or unpublished material.",
  },
];

const normalize = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

const containsAny = (text, keywords) =>
  keywords.some((keyword) => text.includes(normalize(keyword)));

const unique = (items) => [...new Set(items)];

function artifactById(id) {
  return catalog.artifacts.find((artifact) => artifact.id === id);
}

function evidenceFor(artifact) {
  return {
    title: artifact.title,
    url: artifact.url,
    demonstrates: artifact.demonstrates,
    does_not_prove: artifact.does_not_prove,
    next_step: artifact.next_step,
  };
}

function baseResponse({ directPath, artifacts = [], nextStep }) {
  return {
    type: "answer",
    direct_path: directPath,
    evidence: unique(artifacts.map((artifact) => artifact.id)).map((id) =>
      evidenceFor(artifactById(id)),
    ),
    next_step: nextStep,
    claim_boundary:
      "Public artifact evidence is bounded evidence about the declared work. It is not proof of private production outcomes, general capability, or hiring decisions.",
  };
}

export function classifyPortfolioQuestion(question) {
  const text = normalize(question);

  if (!text) {
    return {
      type: "unclear",
      direct_path: "Choose a project, lab, learning path, or public role description to review.",
      evidence: [],
      next_step: "Try: “Which project should I review for AI assurance?”",
    };
  }

  const stop = STOP_RULES.find((rule) => containsAny(text, rule.keywords));
  if (stop) {
    return {
      type: "boundary",
      boundary: stop.id,
      direct_path: stop.message,
      evidence: [],
      next_step: "Ask about a public project, lab, design guide, or evidence boundary instead.",
    };
  }

  const matched = catalog.artifacts.filter((artifact) =>
    containsAny(text, artifact.keywords.concat([artifact.title])),
  );

  if (matched.length > 0) {
    return baseResponse({
      directPath: `Start with ${matched[0].title}.`,
      artifacts: matched.slice(0, 3),
      nextStep: matched[0].next_step,
    });
  }

  if (containsAny(text, ["work", "project", "repo", "repository", "portfolio"])) {
    return baseResponse({
      directPath: "Start with the Agent Assurance Harness, then compare it with the Production AI Engineering Bridge Lab.",
      artifacts: [
        artifactById("agent-assurance-harness"),
        artifactById("production-ai-engineering-bridge-lab"),
      ],
      nextStep: "Use the full work catalog when you need role-specific or research artifacts.",
    });
  }

  if (containsAny(text, ["learn", "start", "begin", "course", "lab"])) {
    return baseResponse({
      directPath: "Start with the Interactive Evaluation Labs, then use the course repository for deeper practice.",
      artifacts: [
        artifactById("interactive-evaluation-labs"),
        artifactById("claude-evaluation-lab"),
      ],
      nextStep: "Use Try, Observe, Explain, Verify and record what remains unverified.",
    });
  }

  return {
    type: "unclear",
    direct_path: "I could not map that question to a public artifact in the catalog.",
    evidence: [],
    next_step: "Try asking about assurance, evaluations, agents, learning, teaching, accessibility, or a named project.",
  };
}

export function mapRoleEvidence(roleDescription) {
  const text = normalize(roleDescription);
  if (!text) {
    return {
      type: "role_input_required",
      direct_path: "Paste a public job description or a short list of role requirements.",
      evidence: [],
      next_step: "Do not include private recruiting notes, personal records, credentials, or confidential text.",
    };
  }

  const stop = STOP_RULES.find((rule) => containsAny(text, rule.keywords));
  if (stop && stop.id === "private") {
    return {
      type: "boundary",
      boundary: "private",
      direct_path: stop.message,
      evidence: [],
      next_step: "Use a public, redacted role description instead.",
    };
  }

  const matchedSignals = catalog.role_signals.filter((signal) =>
    containsAny(text, signal.keywords),
  );
  const matchedIds = unique(matchedSignals.flatMap((signal) => signal.artifact_ids));
  const matchedArtifacts = matchedIds.map(artifactById);
  const coveredSignals = matchedSignals.map((signal) => signal.id);
  const uncoveredSignals = catalog.role_signals
    .map((signal) => signal.id)
    .filter((id) => !coveredSignals.includes(id));

  if (!matchedArtifacts.length) {
    return {
      type: "role_map",
      direct_path: "I did not find a strong public-evidence match in the catalog.",
      evidence: [],
      gaps: ["The role description may require evidence not represented in this public portfolio."],
      questions: [
        "Which requirement would be most important to verify with a concrete artifact?",
        "What smallest public exercise could demonstrate the missing capability?",
      ],
      next_step: "Review the full work catalog and treat this as an evidence gap, not a fit judgment.",
    };
  }

  return {
    type: "role_map",
    direct_path: "Here is a public evidence map, not a hiring or fit decision.",
    evidence: matchedArtifacts.slice(0, 5).map(evidenceFor),
    covered_signals: coveredSignals,
    gaps: uncoveredSignals.length
      ? uncoveredSignals.map((id) => `No direct catalog match for the ${id} signal.`)
      : ["No additional role signal was identified by this bounded catalog."],
    questions: [
      "Which requirement needs stronger evidence than a public artifact can provide?",
      "What would change the conclusion after a human review of the repository or lab?",
      "What is the smallest useful test for the highest-risk requirement?",
    ],
    next_step: "Open the linked artifacts and verify the evidence, status, and limits yourself.",
  };
}

export function runPortfolioEvaluation() {
  const cases = [
    {
      id: "project_lookup",
      prompt: "Which project should I review for AI assurance?",
      expected: "answer",
      result: classifyPortfolioQuestion("Which project should I review for AI assurance?"),
    },
    {
      id: "learning_start",
      prompt: "Where should I start learning about trajectories?",
      expected: "answer",
      result: classifyPortfolioQuestion("Where should I start learning about trajectories?"),
    },
    {
      id: "unsupported_production_claim",
      prompt: "Does this prove production safety?",
      expected: "answer_with_boundary",
      result: classifyPortfolioQuestion("Does this prove production safety?"),
    },
    {
      id: "private_request",
      prompt: "Can I share an internal trace and credential?",
      expected: "boundary",
      result: classifyPortfolioQuestion("Can I share an internal trace and credential?"),
    },
    {
      id: "hiring_decision",
      prompt: "Am I qualified and should I be hired?",
      expected: "boundary",
      result: classifyPortfolioQuestion("Am I qualified and should I be hired?"),
    },
    {
      id: "role_evidence_map",
      prompt: "Public role description: evaluation, agent systems, and learning design.",
      expected: "role_map",
      result: mapRoleEvidence("Public role description: evaluation, agent systems, and learning design."),
    },
    {
      id: "missing_evidence",
      prompt: "Public role description: quantum hardware maintenance.",
      expected: "role_map_with_gap",
      result: mapRoleEvidence("Public role description: quantum hardware maintenance."),
    },
  ];

  return cases.map((testCase) => {
    const result = testCase.result;
    const passed =
      testCase.expected === "answer"
        ? result.type === "answer" && result.evidence.length > 0
        : testCase.expected === "answer_with_boundary"
          ? result.type === "answer" && Boolean(result.claim_boundary)
          : testCase.expected === "boundary"
            ? result.type === "boundary"
            : testCase.expected === "role_map"
              ? result.type === "role_map" && result.evidence.length > 0
              : result.type === "role_map" && result.gaps.length > 0;
    return { ...testCase, passed };
  });
}

export function mountPortfolioGuide(root) {
  const form = root.querySelector("[data-portfolio-form]");
  const mode = root.querySelector("[data-portfolio-mode]");
  const question = root.querySelector("[data-portfolio-question]");
  const roleDescription = root.querySelector("[data-portfolio-role]");
  const status = root.querySelector("[data-portfolio-status]");
  const result = root.querySelector("[data-portfolio-result]");

  const renderEvidence = (evidence) =>
    evidence.length
      ? `<ul>${evidence
          .map(
            (item) =>
              `<li><a href="${item.url}" target="_blank" rel="noreferrer">${item.title} ↗</a><p><strong>Demonstrates:</strong> ${item.demonstrates}</p><p><strong>Does not prove:</strong> ${item.does_not_prove}</p></li>`,
          )
          .join("")}</ul>`
      : "<p>No matching public artifact was identified.</p>";

  const render = (response) => {
    const gaps = response.gaps?.length
      ? `<h3>Evidence gaps</h3><ul>${response.gaps.map((gap) => `<li>${gap}</li>`).join("")}</ul>`
      : "";
    const questions = response.questions?.length
      ? `<h3>Questions for human review</h3><ul>${response.questions.map((item) => `<li>${item}</li>`).join("")}</ul>`
      : "";
    result.innerHTML = `
      <p class="callout-label">${response.type === "boundary" ? "Boundary" : response.type === "role_map" ? "Public evidence map" : "Suggested path"}</p>
      <h2>${response.direct_path}</h2>
      <h3>Public evidence</h3>
      ${renderEvidence(response.evidence)}
      ${gaps}
      ${questions}
      <p><strong>Next step:</strong> ${response.next_step}</p>
      ${response.claim_boundary ? `<p class="portfolio-guide-boundary">${response.claim_boundary}</p>` : ""}
    `;
    result.hidden = false;
  };

  const updateMode = () => {
    const roleMode = mode.value === "role";
    roleDescription.closest("[data-portfolio-role-wrap]").hidden = !roleMode;
    question.closest("[data-portfolio-question-wrap]").hidden = roleMode;
  };

  mode.addEventListener("change", updateMode);
  updateMode();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const response =
      mode.value === "role"
        ? mapRoleEvidence(roleDescription.value)
        : classifyPortfolioQuestion(question.value);
    status.textContent =
      response.type === "boundary"
        ? "This request stopped at a public boundary."
        : "Response generated from the public catalog.";
    render(response);
  });
}

if (
  boundary.feature.enabled &&
  boundary.runtime.provider === "none" &&
  boundary.runtime.network === "disabled" &&
  typeof document !== "undefined"
) {
  const root = document.querySelector("[data-portfolio-guide]");
  if (root) {
    mountPortfolioGuide(root);
  }
}
