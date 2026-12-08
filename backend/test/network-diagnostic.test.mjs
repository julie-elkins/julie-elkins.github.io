import assert from "node:assert/strict";
import test from "node:test";

import { runNetworkDiagnostic } from "../src/network-diagnostic.mjs";

function fakeSocket(eventName, callback) {
  if (eventName === "secureConnect") {
    queueMicrotask(callback);
  }
  return undefined;
}

test("network diagnostic verifies DNS and TLS without a model call", async () => {
  let connection;
  const result = await runNetworkDiagnostic({
    region: "us-east-2",
    lookup: async () => [
      { address: "10.42.1.25", family: 4 },
    ],
    connect: (options) => {
      connection = options;
      return {
        once: fakeSocket,
        destroy() {},
      };
    },
  });

  assert.deepEqual(result, {
    ok: true,
    dns_addresses: 1,
    tls: "connected",
  });
  assert.equal(connection.host, "10.42.1.25");
  assert.equal(connection.servername, "bedrock-runtime.us-east-2.amazonaws.com");
  assert.equal(connection.port, 443);
});

test("network diagnostic reports DNS failures without exposing details", async () => {
  const result = await runNetworkDiagnostic({
    region: "us-east-2",
    lookup: async () => {
      const error = new Error("secret-hostname-detail");
      error.code = "ENOTFOUND";
      throw error;
    },
    connect: () => {
      throw new Error("must_not_connect");
    },
  });

  assert.deepEqual(result, {
    ok: false,
    failed_phase: "dns",
    error_category: "enotfound",
  });
  assert.equal(JSON.stringify(result).includes("secret-hostname-detail"), false);
});

test("network diagnostic reports TLS failures after DNS succeeds", async () => {
  const result = await runNetworkDiagnostic({
    region: "us-east-2",
    lookup: async () => [
      { address: "10.42.1.25", family: 4 },
    ],
    connect: () => ({
      once(eventName, callback) {
        if (eventName === "error") {
          queueMicrotask(() => {
            const error = new Error("private-detail");
            error.code = "ECONNREFUSED";
            callback(error);
          });
        }
      },
      destroy() {},
    }),
  });

  assert.deepEqual(result, {
    ok: false,
    failed_phase: "tls",
    error_category: "econnrefused",
    dns_addresses: 1,
  });
});
