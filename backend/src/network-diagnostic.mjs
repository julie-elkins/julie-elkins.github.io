import { lookup as defaultLookup } from "node:dns/promises";
import { connect as defaultConnect } from "node:tls";

function timeoutError() {
  const error = new Error("network_diagnostic_timeout");
  error.code = "ETIMEDOUT";
  return error;
}

async function withTimeout(promise, timeoutMs) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(timeoutError()), timeoutMs);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function safeCategory(error) {
  if (error?.code === "ETIMEDOUT" || error?.name === "AbortError") {
    return "timeout";
  }
  if (typeof error?.code === "string" && /^[A-Z0-9_]+$/.test(error.code)) {
    return error.code.toLowerCase();
  }
  return "network_error";
}

function tlsHandshake({ address, host, connect, timeoutMs }) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, socket) => {
      if (settled) {
        return;
      }
      settled = true;
      if (error) {
        socket?.destroy();
        reject(error);
        return;
      }
      socket?.destroy();
      resolve();
    };

    const socket = connect({
      host: address,
      port: 443,
      servername: host,
      timeout: timeoutMs,
    });
    socket.once("secureConnect", () => finish(null, socket));
    socket.once("error", (error) => finish(error, socket));
    socket.once("timeout", () => finish(timeoutError(), socket));
  });
}

export async function runNetworkDiagnostic({
  region,
  timeoutMs = 3_000,
  lookup = defaultLookup,
  connect = defaultConnect,
} = {}) {
  const host = `bedrock-runtime.${region}.amazonaws.com`;
  let addresses;

  try {
    addresses = await withTimeout(lookup(host, { all: true }), timeoutMs);
  } catch (error) {
    return {
      ok: false,
      failed_phase: "dns",
      error_category: safeCategory(error),
    };
  }

  try {
    await withTimeout(
      tlsHandshake({
        address: addresses[0]?.address,
        host,
        connect,
        timeoutMs,
      }),
      timeoutMs,
    );
  } catch (error) {
    return {
      ok: false,
      failed_phase: "tls",
      error_category: safeCategory(error),
      dns_addresses: addresses.length,
    };
  }

  return {
    ok: true,
    dns_addresses: addresses.length,
    tls: "connected",
  };
}
