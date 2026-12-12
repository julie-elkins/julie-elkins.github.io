import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import {
  OFFICIAL_SOURCES,
  PROJECT_PROFILES,
  RELEASE_SCENARIOS,
  SAMPLE_BUILDS,
  classifyRelevance,
  renderRelevanceReview,
  selectRecommendedResources,
} from "../agent/release-to-learning-lab.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function findChild(node, className) {
  return node.children.find((child) => child.className === className);
}

function findDescendants(node, predicate) {
  return node.children.flatMap((child) => [
    ...(predicate(child) ? [child] : []),
    ...findDescendants(child, predicate),
  ]);
}

function textContent(node) {
  return [node.text || "", ...node.children.map(textContent)].join(" ");
}

test("public learning lab keeps the project-context boundary visible", async () => {
  const page = await readFile(
    path.join(root, "agent", "release-to-learning-lab.html"),
    "utf8",
  );
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "release-to-learning-lab-boundary.json"),
      "utf8",
    ),
  );

  assert.match(page, /data-release-lab-form/);
  assert.match(page, /Do not enter customer names/);
  assert.ok(
    page.indexOf("release-lab-public-boundary") >
      page.indexOf('aria-labelledby="boundary-title"'),
  );
  assert.match(page, /learn, build, prove, and grow/i);
  assert.doesNotMatch(page, /data-release-lab-question/);
  assert.equal(boundary.runtime.provider, "none");
  assert.equal(boundary.runtime.network_fetch, false);
  assert.equal(boundary.runtime.browser_storage, false);
  assert.equal(boundary.data.free_form_project_text, "none");
  assert.equal(boundary.data.official_sources, "curated_links_only");
  assert.equal(boundary.data.public_builds, "public_repo_links_only");
  assert.equal(boundary.data.uploads, false);
  assert.equal(boundary.data.user_supplied_urls, false);
  assert.equal(boundary.assurance.release_authorized, false);
});

test("relevance classification distinguishes direct, adjacent, growth, and monitor states", () => {
  assert.equal(classifyRelevance("agent", "agent-capability").status, "Matters now");
  assert.equal(classifyRelevance("training", "evaluation").status, "Worth exploring");
  assert.equal(classifyRelevance("exploring", "model-api").status, "Useful for skill growth");
  assert.equal(classifyRelevance("retrieval", "agent-capability").status, "Monitor");
});

test("relevance renderer uses text content and produces all four learning steps", () => {
  const documentRef = {
    createElement(tagName) {
      return {
        tagName,
        children: [],
        attributes: {},
        append(...children) {
          this.children.push(...children);
        },
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
        set textContent(value) {
          this.text = value;
        },
      };
    },
  };
  const output = {
    children: [],
    replaceChildren(...children) {
      this.children = children;
    },
    append(...children) {
      this.children.push(...children);
    },
  };

  renderRelevanceReview(documentRef, output, "evaluation", "evaluation");

  assert.equal(output.children.length, 1);
  const result = output.children[0];
  assert.match(result.children[0].text, /Matters now/);
  const pathSection = findChild(result, "release-lab-path-section");
  assert.ok(pathSection);
  const path = findChild(pathSection, "release-lab-path");
  assert.equal(path.children.length, 4);
  assert.deepEqual(
    path.children.map((step) => step.children[0].text),
    ["Learn", "Build", "Prove", "Grow"],
  );
  assert.ok(Object.keys(PROJECT_PROFILES).length >= 5);
  assert.ok(Object.keys(RELEASE_SCENARIOS).length >= 4);
});

test("generated learning paths use curated sources and public sample builds", () => {
  const documentRef = {
    createElement(tagName) {
      return {
        tagName,
        children: [],
        attributes: {},
        append(...children) {
          this.children.push(...children);
        },
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
        set textContent(value) {
          this.text = value;
        },
      };
    },
  };
  const output = {
    children: [],
    replaceChildren(...children) {
      this.children = children;
    },
    append(...children) {
      this.children.push(...children);
    },
  };

  renderRelevanceReview(
    documentRef,
    output,
    "agent",
    "agent-capability",
    "anthropic",
    "assurance",
    true,
  );

  const result = output.children[0];
  const start = findChild(result, "release-lab-start");
  assert.match(textContent(start), /Start here/);
  assert.equal(findChild(start, "release-lab-choices").children.length, 2);

  const training = findChild(result, "release-lab-training");
  assert.match(textContent(training), /Recommended training/);
  assert.match(textContent(training), /Recommended next step/);
  const resources = findDescendants(
    training,
    (child) => child.className?.includes("release-lab-training-resource"),
  );
  assert.equal(resources.length, 2);
  assert.ok(findChild(resources[0], "release-lab-training-summary"));
  assert.match(textContent(resources[0]), /01 · Primary recommendation/);
  assert.match(textContent(resources[0]), /Reviewed 2026-12-12/);
  assert.match(textContent(resources[0]), /Prerequisites:/);
  assert.ok(findChild(resources[0], "release-lab-resource-details"));
  const optional = findChild(training, "release-lab-training-optional");
  assert.ok(optional);
  assert.match(textContent(optional), /02 · Optional practice/);
  assert.equal(optional.attributes.open, undefined);

  const pathSection = findChild(result, "release-lab-path-section");
  assert.equal(findChild(pathSection, "release-lab-path").children.length, 4);

  const evidence = findChild(result, "release-lab-evidence-section");
  assert.match(textContent(evidence), /Evidence to collect/);
  assert.equal(OFFICIAL_SOURCES.anthropic.href, "https://docs.anthropic.com/");
  assert.match(SAMPLE_BUILDS.assurance.href, /agent-assurance-harness/);
});

test("generated learning paths render the no-sample-build option safely", () => {
  const documentRef = {
    createElement(tagName) {
      assert.match(tagName, /^[a-z][a-z0-9-]*$/);
      return {
        tagName,
        children: [],
        attributes: {},
        append(...children) {
          this.children.push(...children);
        },
        setAttribute(name, value) {
          this.attributes[name] = value;
        },
        set textContent(value) {
          this.text = value;
        },
      };
    },
  };
  const output = {
    children: [],
    replaceChildren(...children) {
      this.children = children;
    },
    append(...children) {
      this.children.push(...children);
    },
  };

  renderRelevanceReview(
    documentRef,
    output,
    "retrieval",
    "model-api",
    "aws",
    "none",
    true,
  );

  const result = output.children[0];
  const start = findChild(result, "release-lab-start");
  assert.match(
    textContent(findChild(start, "release-lab-choices").children[1]),
    /No sample build/,
  );
});

test("recommended learning resources are deterministic and explain their fit", () => {
  const response = selectRecommendedResources("agent", "model-api", {
    asOf: "2026-12-12",
  });

  assert.equal(response.status, "selected");
  assert.deepEqual(
    response.resources.map((resource) => resource.resource_id),
    ["kesha-williams-ai-collaboration", "faye-ellis-applied-ai"],
  );
  assert.ok(response.resources.every((resource) => resource.selection_reason));
});

test("stale or unmatched resources produce a valid no-course outcome", () => {
  const staleCatalog = {
    recommended_resources: [
      {
        resource_id: "stale",
        review_status: "site_curated_pending_learner_currency_check",
        review_due: "2026-12-11",
        project_shapes: ["agent"],
        release_families: ["model-api"],
        focus_areas: ["agent_systems"],
      },
    ],
  };
  const stale = selectRecommendedResources("agent", "model-api", {
    resourceCatalog: staleCatalog,
    asOf: "2026-12-12",
  });
  const unmatched = selectRecommendedResources("evaluation", "service-change", {
    resourceCatalog: { recommended_resources: [] },
    asOf: "2026-12-12",
  });

  assert.equal(stale.status, "no_course_selected");
  assert.equal(unmatched.status, "no_course_selected");
  assert.equal(stale.resources.length, 0);
  assert.match(unmatched.reason, /No current reviewed learning resource/i);
});

test("learner and trainer hubs link to the public lab", async () => {
  const learnerHub = await readFile(path.join(root, "learn.html"), "utf8");
  const trainerHub = await readFile(path.join(root, "trainer-hub.html"), "utf8");

  assert.match(learnerHub, /agent\/release-to-learning-lab\.html/);
  assert.match(trainerHub, /agent\/release-to-learning-lab\.html/);
});
