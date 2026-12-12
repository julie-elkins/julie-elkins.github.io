import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import {
  SYNTHETIC_QUEUE,
  renderSyntheticQueue,
} from "../agent/release-to-learning-radar.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("public release-to-learning page uses a local synthetic boundary", async () => {
  const page = await readFile(
    path.join(root, "agent", "release-to-learning-radar.html"),
    "utf8",
  );
  const boundary = JSON.parse(
    await readFile(
      path.join(root, "agent", "release-to-learning-boundary.json"),
      "utf8",
    ),
  );
  const script = await readFile(
    path.join(root, "agent", "release-to-learning-radar.js"),
    "utf8",
  );

  assert.match(page, /<a class="skip-link" href="#main">Skip to content<\/a>/);
  assert.match(page, /data-release-learning-run/);
  assert.match(page, /metadata-only demonstration/);
  assert.match(page, /github\.com\/julie-elkins\/driftwood/);
  assert.match(page, /Release signals and documentation drift/);
  assert.doesNotMatch(script, /fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage/);
  assert.equal(boundary.runtime.provider, "none");
  assert.equal(boundary.runtime.network_fetch, false);
  assert.equal(boundary.actions.publication, false);
  assert.equal(boundary.assurance.human_checkpoint_required, true);

  const learnerHub = await readFile(path.join(root, "learn.html"), "utf8");
  assert.match(learnerHub, /Release-to-Learning Radar/);
  assert.match(learnerHub, /github\.com\/julie-elkins\/driftwood/);
});

test("synthetic queue keeps review-required, unevaluated, and lead states visible", () => {
  assert.deepEqual(
    SYNTHETIC_QUEUE.map((item) => [item.tier, item.state]),
    [
      ["confirmed", "review_required"],
      ["confirmed", "not_evaluated"],
      ["lead", "review_required"],
    ],
  );
});

test("synthetic queue renderer uses text content for bounded fixture data", () => {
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

  renderSyntheticQueue(documentRef, output);

  assert.equal(output.children.length, 4);
  assert.equal(output.children[0].text, "Synthetic review queue");
  assert.match(output.children[1].text, /This fixture contains metadata only/);
  assert.match(output.children[2].children[0].children[0].text, /aws-official-docs/);
});
