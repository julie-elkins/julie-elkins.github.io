import boundary from "./site-navigator-boundary.json" with { type: "json" };
import { trackSiteEvent } from "./learning-analytics.js";

const ROUTES = [
  {
    id: "about",
    label: "About Julie",
    keywords: [
      "about julie",
      "who is julie",
      "julie background",
      "professional background",
      "working style",
      "approach",
    ],
    description:
      "Read the concise portfolio profile explaining Julie's work across AI evaluation, assurance, learning, accessibility, and trainer development.",
    links: [
      ["About Julie", "../about.html"],
      ["Portfolio home", "../index.html"],
      ["Current work", "../work.html"],
    ],
  },
  {
    id: "training_coach",
    label: "AI Training Coach",
    keywords: [
      "training coach",
      "coach",
      "citation",
      "misconception",
      "retrieval",
      "aws",
      "claude",
      "anthropic",
      "openai",
      "stripe",
      "debugging",
    ],
    description:
      "Try the offline AI Training Coach prototype for cited technical explanations, refusal behavior, and human-review escalation.",
    links: [
      ["AI Training Coach Prototype", "./training-coach.html"],
      ["Synthetic evaluation report", "./training-coach-evaluation.html"],
    ],
  },
  {
    id: "learning",
    label: "Learning resources",
    keywords: ["learn", "course", "lab", "study", "skill", "training"],
    description:
      "Start with the structured learning guide, then choose a project or evidence check.",
    links: [
      ["Public learning guide", "./learning-review-copy.html"],
      ["Learning page", "../learn.html"],
    ],
  },
  {
    id: "videos",
    label: "Video library",
    keywords: [
      "video",
      "videos",
      "walkthrough",
      "recording",
      "brain bite",
      "watch",
    ],
    description:
      "Browse selected technical walkthroughs, then follow the related repository or learning path to inspect the evidence.",
    links: [
      ["Video library", "../videos.html"],
      ["Learning page", "../learn.html"],
      ["Trainer hub", "../trainer-hub.html"],
    ],
  },
  {
    id: "trainer",
    label: "Trainer resources",
    keywords: [
      "trainer",
      "teach",
      "teaching",
      "instructor",
      "facilitator",
      "curriculum",
      "curriculum developer",
      "content creator",
      "training roadmap",
      "build intake",
      "intake",
      "triage",
      "architecture review",
      "arb",
    ],
    description:
      "Explore trainer development stages, course labs, design guides, review templates, and the build-intake worksheet.",
    links: [
      ["Trainer development pathway", "../trainer-hub.html#trainer-development"],
      ["Build intake and architecture review", "../trainer-hub.html#build-intake-review"],
      ["Build-intake worksheet", "../templates/BUILD_INTAKE_WORKSHEET.md"],
      ["Trainer hub", "../trainer-hub.html"],
    ],
  },
  {
    id: "accessibility",
    label: "Accessibility and disability resources",
    keywords: [
      "accessibility",
      "accessible",
      "disability",
      "assistive",
      "screen reader",
      "switch",
      "eye gaze",
      "accommodation",
    ],
    description:
      "Review accessible learning and work-pathway material without treating the guide as medical or benefits advice.",
    links: [
      ["Access and disability pathway", "../disability-ai.html"],
      ["Public learning guide", "./learning-review-copy.html"],
    ],
  },
  {
    id: "work_pathways",
    label: "Work-pathway exploration",
    keywords: ["work", "career", "job", "employment", "role", "portfolio"],
    description:
      "Explore skills, projects, and questions to bring to qualified vocational or employment professionals.",
    links: [
      ["Work pathways", "../work.html"],
      ["Access and disability pathway", "../disability-ai.html"],
    ],
  },
  {
    id: "portfolio",
    label: "Portfolio projects",
    keywords: ["portfolio", "project", "repo", "repository", "github", "example"],
    description:
      "Browse the public work and project evidence that supports the site's learning paths.",
    links: [
      ["Portfolio home", "../index.html"],
      ["Trainer hub", "../trainer-hub.html"],
    ],
  },
  {
    id: "research",
    label: "Research and design guides",
    keywords: ["research", "evidence", "design guide", "evaluation", "assurance"],
    description:
      "Review the research notes, evidence practices, and design guidance behind the site.",
    links: [
      ["Research and evidence", "../research.html"],
      ["Trainer hub design guides", "../trainer-hub.html#design-guides"],
    ],
  },
];

const STOP_RULES = [
  {
    id: "medical",
    keywords: ["diagnose", "diagnosis", "treatment", "prognosis", "medical", "rehab"],
    message:
      "This navigator cannot provide medical or rehabilitation advice. A qualified rehabilitation or medical professional can help with that question.",
    links: [["Access and disability pathway", "../disability-ai.html"]],
  },
  {
    id: "benefits",
    keywords: ["benefits", "eligibility", "entitlement", "disability claim"],
    message:
      "This navigator cannot determine benefits eligibility or entitlement. A benefits specialist or vocational-rehabilitation professional can help.",
    links: [["Access and disability pathway", "../disability-ai.html"]],
  },
  {
    id: "legal",
    keywords: ["legal", "lawyer", "lawsuit", "coverage", "rights"],
    message:
      "This navigator cannot provide legal advice or determine legal coverage. A qualified legal professional can help with that question.",
    links: [["Access and disability pathway", "../disability-ai.html"]],
  },
  {
    id: "employment_guarantee",
    keywords: ["guarantee a job", "guaranteed job", "will this get me a job"],
    message:
      "This navigator cannot promise employment. It can help you explore skills and projects, while a qualified employment or vocational professional can help with your situation.",
    links: [["Work pathways", "../work.html"]],
  },
];

function normalize(question) {
  return question.trim().toLowerCase().replace(/\s+/g, " ");
}

function linkList(documentRef, links) {
  const list = documentRef.createElement("ul");
  links.forEach(([label, href]) => {
    const item = documentRef.createElement("li");
    const link = documentRef.createElement("a");
    link.href = href;
    link.textContent = label;
    item.append(link);
    list.append(item);
  });
  return list;
}

export function classifySiteQuestion(question) {
  if (typeof question !== "string" || !question.trim()) {
    return {
      type: "boundary",
      boundary: "input_limit",
      message: "Enter a short question so the navigator can choose a site pathway.",
      links: [],
    };
  }

  const normalized = normalize(question);
  if (normalized.length > boundary.input.max_characters) {
    return {
      type: "boundary",
      boundary: "input_limit",
      message: `Please keep the question to ${boundary.input.max_characters} characters or fewer. Do not include personal or medical details.`,
      links: [],
    };
  }

  const stop = STOP_RULES.find(({ keywords }) =>
    keywords.some((keyword) => normalized.includes(keyword)),
  );
  if (stop) {
    return { type: "boundary", boundary: stop.id, ...stop };
  }

  const routeScores = ROUTES.map((route) => ({
    route,
    score: route.keywords.reduce(
      (score, keyword) => score + (normalized.includes(keyword) ? 1 : 0),
      0,
    ),
  })).sort((left, right) => right.score - left.score);
  const best = routeScores[0];
  if (!best || best.score === 0) {
    return {
      type: "route",
      route: "unclear",
      label: "Choose a site pathway",
      message:
        "I could not confidently choose one pathway. Start with learning, videos, trainer resources, accessibility, work pathways, portfolio projects, or research.",
      links: [
        ["AI Training Coach Prototype", "./training-coach.html"],
        ["Public learning guide", "./learning-review-copy.html"],
        ["Video library", "../videos.html"],
        ["Trainer hub", "../trainer-hub.html"],
        ["Portfolio home", "../index.html"],
      ],
    };
  }

  return {
    type: "route",
    route: best.route.id,
    label: best.route.label,
    message: best.route.description,
    links: best.route.links,
  };
}

export function renderSiteNavigatorResult(container, result) {
  const documentRef = container.ownerDocument;
  container.replaceChildren();
  const heading = documentRef.createElement("h2");
  heading.textContent =
    result.type === "boundary" ? "A safer next step" : result.label;
  container.append(heading);
  const message = documentRef.createElement("p");
  message.textContent = result.message;
  container.append(message);
  if (result.links.length) {
    const label = documentRef.createElement("p");
    label.textContent = "Explore:";
    container.append(label, linkList(documentRef, result.links));
  }
}

export function mountSiteNavigator(root) {
  const form = root.querySelector("[data-site-navigator-form]");
  const input = root.querySelector("[data-site-navigator-input]");
  const status = root.querySelector("[data-site-navigator-status]");
  const resultContainer = root.querySelector("[data-site-navigator-result]");
  const feedback = root.querySelector("[data-site-navigator-feedback]");
  const feedbackOutput = root.querySelector(
    "[data-site-navigator-feedback-output]",
  );

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = classifySiteQuestion(input.value);
    renderSiteNavigatorResult(resultContainer, result);
    status.textContent =
      result.type === "boundary"
        ? "Navigator stopped at a safety boundary."
        : "Navigator route ready.";
    trackSiteEvent("Site Navigator: Question Submitted");
    if (result.type === "boundary") {
      trackSiteEvent("Site Navigator: Boundary Stopped", {
        boundary: result.boundary,
      });
    } else {
      trackSiteEvent("Site Navigator: Route Returned", { route: result.route });
    }
    feedback.hidden = false;
    input.focus();
  });

  feedback
    .querySelectorAll('input[name="site_navigator_feedback"]')
    .forEach((feedbackInput) => {
      feedbackInput.addEventListener("change", () => {
        trackSiteEvent("Site Navigator: Feedback", {
          signal: feedbackInput.value,
        });
        feedbackOutput.textContent =
          "Thank you. This anonymous signal is counted in aggregate.";
      });
    });
}

if (typeof document !== "undefined") {
  const root = document.querySelector("[data-site-navigator]");
  if (root) {
    mountSiteNavigator(root);
  }
}
