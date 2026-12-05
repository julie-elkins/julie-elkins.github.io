import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";

import {
  applyPrototypeEntryBoundary,
  prototypeEntryState,
} from "../agent/prototype-entry.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const boundary = JSON.parse(
  await readFile(
    path.join(root, "agent", "prototype-boundary.json"),
    "utf8",
  ),
);

test("disabled boundary keeps the entry hidden and button disabled", () => {
  const button = {
    disabled: false,
    attributes: {},
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
  };
  const entry = {
    hidden: false,
    querySelector(selector) {
      assert.equal(selector, "[data-agent-prototype-open]");
      return button;
    },
  };

  const state = applyPrototypeEntryBoundary(entry, boundary);

  assert.deepEqual(state, {
    visible: false,
    buttonDisabled: true,
    reason: "boundary_not_open",
  });
  assert.equal(entry.hidden, true);
  assert.equal(button.disabled, true);
  assert.equal(button.attributes["aria-disabled"], "true");
});

test("invite-only entry becomes keyboard-reachable only after explicit authorization", () => {
  const invitedBoundary = {
    ...boundary,
    feature: {
      ...boundary.feature,
      enabled: true,
    },
  };

  assert.deepEqual(prototypeEntryState(invitedBoundary), {
    visible: false,
    buttonDisabled: true,
    reason: "boundary_not_open",
  });
  assert.deepEqual(prototypeEntryState(invitedBoundary, { invite: true }), {
    visible: true,
    buttonDisabled: false,
    reason: "authorized",
  });
});

test("public demo visibility is explicit and separate from public release", () => {
  const publicDemoBoundary = {
    feature: {
      enabled: true,
      visibility: "public_demo",
      public_demo: true,
      public_release: false,
    },
  };

  assert.deepEqual(prototypeEntryState(publicDemoBoundary), {
    visible: true,
    buttonDisabled: false,
    reason: "public_demo",
  });
});

test("home, learning, and trainer pages include the same hidden entry point", async () => {
  const pages = ["index.html", "learn.html", "trainer-hub.html"];

  for (const page of pages) {
    const source = await readFile(path.join(root, page), "utf8");
    assert.match(source, /data-agent-prototype-entry/);
    assert.match(
      source,
      /data-agent-prototype-config="agent\/prototype-boundary\.json"/,
    );
    assert.match(source, /hidden/);
    assert.match(source, /aria-labelledby="prototype-entry-title"/);
    assert.match(source, /data-agent-prototype-open/);
    assert.match(source, /aria-disabled="true"/);
  }
});
