import { EventEmitter } from "node:events";

import { createCoachServer } from "./server.mjs";

const server = createCoachServer();

function headerMap(headers = {}) {
  return Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [
      name.toLowerCase(),
      Array.isArray(value) ? value.join(",") : String(value),
    ]),
  );
}

function requestFromEvent(event) {
  const request = new EventEmitter();
  const http = event.requestContext?.http ?? {};
  const query = event.rawQueryString ? `?${event.rawQueryString}` : "";

  request.method = http.method ?? event.httpMethod ?? "GET";
  request.url = `${event.rawPath ?? event.path ?? "/"}${query}`;
  request.headers = headerMap(event.headers);
  request.socket = {
    remoteAddress: http.sourceIp ?? "unknown",
  };
  request.gatewayAuthorized = Boolean(
    event.requestContext?.authorizer?.jwt?.claims?.sub,
  );

  return request;
}

function bodyBufferFromEvent(event) {
  if (!event.body) {
    return Buffer.alloc(0);
  }
  return event.isBase64Encoded
    ? Buffer.from(event.body, "base64")
    : Buffer.from(event.body, "utf8");
}

export async function handler(event) {
  const request = requestFromEvent(event);
  const body = bodyBufferFromEvent(event);

  return new Promise((resolve) => {
    const response = {
      statusCode: 200,
      headers: {},
      writeHead(statusCode, headers) {
        response.statusCode = statusCode;
        response.headers = headers;
      },
      end(payload = "") {
        resolve({
          statusCode: response.statusCode,
          headers: response.headers,
          body: String(payload),
          isBase64Encoded: false,
        });
      },
    };

    server.emit("request", request, response);
    queueMicrotask(() => {
      if (body.length > 0) {
        request.emit("data", body);
      }
      request.emit("end");
    });
  });
}
