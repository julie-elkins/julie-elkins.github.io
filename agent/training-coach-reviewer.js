import { reviewerConfig } from "./training-coach-reviewer-config.js";

const PKCE_VERIFIER_KEY = "training-coach-reviewer-pkce-verifier";
const OAUTH_STATE_KEY = "training-coach-reviewer-oauth-state";

let identityToken = "";

function base64Url(bytes) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/u, "");
}

function randomValue(length = 32) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return base64Url(bytes);
}

async function pkceChallenge(verifier) {
  const data = new TextEncoder().encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64Url(new Uint8Array(digest));
}

function sessionValue(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function setSessionValue(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    throw new Error("This browser blocked the temporary sign-in state.");
  }
}

function removeSessionValue(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // The value is temporary; a blocked cleanup does not expose credentials.
  }
}

function currentRedirectUri() {
  return `${window.location.origin}${window.location.pathname}`;
}

function setText(documentRef, parent, tag, text, className = "") {
  const element = documentRef.createElement(tag);
  if (className) {
    element.className = className;
  }
  element.textContent = text;
  parent.append(element);
  return element;
}

function renderResponse(container, payload, documentRef = document) {
  container.replaceChildren();
  const heading = setText(
    documentRef,
    container,
    "h2",
    "Authenticated coach response",
    "coach-status",
  );
  heading.id = "reviewer-result-title";
  setText(
    documentRef,
    container,
    "p",
    `${payload.status ?? "unknown"} · ${payload.route ?? "unknown route"} · ${
      payload.case_type ?? "unknown case"
    }`,
  );

  if (payload.answer) {
    setText(documentRef, container, "p", payload.answer);
  }
  if (payload.misconception_guidance) {
    setText(
      documentRef,
      container,
      "p",
      payload.misconception_guidance,
      "coach-guidance",
    );
  }

  const citationHeading = setText(documentRef, container, "h3", "Citations");
  citationHeading.id = "reviewer-citations-title";
  const citationList = documentRef.createElement("ul");
  citationList.className = "coach-source-list";
  for (const citation of payload.citations ?? []) {
    const item = documentRef.createElement("li");
    const link = documentRef.createElement("a");
    link.href = citation.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = citation.title;
    item.append(link);
    setText(documentRef, item, "span", ` · ${citation.locator}`);
    citationList.append(item);
  }
  if (!citationList.children.length) {
    setText(
      documentRef,
      citationList,
      "li",
      "No citation attached; the backend will not present an unsupported answer.",
    );
  }
  container.append(citationList);
  setText(
    documentRef,
    container,
    "p",
    `Human review: ${payload.human_review?.status ?? "not reported"}. Reason: ${
      payload.human_review?.reason ?? "not reported"
    }.`,
    "coach-review",
  );
  setText(
    documentRef,
    container,
    "p",
    `Execution: ${payload.execution?.mode ?? "not reported"}; provider call: ${
      payload.execution?.provider_call ? "yes" : "no"
    }.`,
    "reviewer-muted",
  );
}

async function beginSignIn() {
  const verifier = randomValue(48);
  const state = randomValue(24);
  setSessionValue(PKCE_VERIFIER_KEY, verifier);
  setSessionValue(OAUTH_STATE_KEY, state);
  const challenge = await pkceChallenge(verifier);
  const params = new URLSearchParams({
    response_type: "code",
    client_id: reviewerConfig.clientId,
    redirect_uri: currentRedirectUri(),
    scope: reviewerConfig.scopes,
    state,
    code_challenge_method: "S256",
    code_challenge: challenge,
    prompt: "login",
  });
  window.location.assign(`${reviewerConfig.cognitoDomain}/oauth2/authorize?${params}`);
}

async function finishSignIn() {
  const url = new URL(window.location.href);
  const error = url.searchParams.get("error");
  if (error) {
    throw new Error(url.searchParams.get("error_description") ?? error);
  }
  const code = url.searchParams.get("code");
  if (!code) {
    return false;
  }
  const expectedState = sessionValue(OAUTH_STATE_KEY);
  if (!expectedState || expectedState !== url.searchParams.get("state")) {
    throw new Error("The sign-in state did not match; please try again.");
  }
  const verifier = sessionValue(PKCE_VERIFIER_KEY);
  if (!verifier) {
    throw new Error("The temporary sign-in state expired; please try again.");
  }

  const response = await fetch(`${reviewerConfig.cognitoDomain}/oauth2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: reviewerConfig.clientId,
      code,
      redirect_uri: currentRedirectUri(),
      code_verifier: verifier,
    }),
  });
  const payload = await response.json();
  removeSessionValue(PKCE_VERIFIER_KEY);
  removeSessionValue(OAUTH_STATE_KEY);
  window.history.replaceState({}, document.title, currentRedirectUri());
  if (!response.ok || !payload.id_token) {
    throw new Error(payload.error_description ?? "Cognito did not return an identity token.");
  }
  identityToken = payload.id_token;
  return true;
}

function signOut() {
  identityToken = "";
  const params = new URLSearchParams({
    client_id: reviewerConfig.clientId,
    logout_uri: currentRedirectUri(),
  });
  window.location.assign(`${reviewerConfig.cognitoDomain}/logout?${params}`);
}

async function requestCoach(question) {
  const response = await fetch(`${reviewerConfig.apiBaseUrl}/v1/training-coach`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${identityToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ question }),
  });
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error ?? `The coach request failed (${response.status}).`);
  }
  return payload;
}

function setReviewerState(root, signedIn) {
  const signIn = root.querySelector("[data-reviewer-sign-in]");
  const signOutButton = root.querySelector("[data-reviewer-sign-out]");
  const form = root.querySelector("[data-reviewer-form]");
  const status = root.querySelector("[data-reviewer-auth-status]");
  signIn.hidden = signedIn;
  signOutButton.hidden = !signedIn;
  form.hidden = !signedIn;
  status.textContent = signedIn
    ? "Signed in. MFA is managed by Cognito; the current coach remains offline."
    : "You are signed out.";
}

export async function mountReviewerCoach(root, documentRef = document) {
  const signIn = root.querySelector("[data-reviewer-sign-in]");
  const signOutButton = root.querySelector("[data-reviewer-sign-out]");
  const form = root.querySelector("[data-reviewer-form]");
  const input = root.querySelector("[data-reviewer-input]");
  const authStatus = root.querySelector("[data-reviewer-auth-status]");
  const requestStatus = root.querySelector("[data-reviewer-request-status]");
  const result = root.querySelector("[data-reviewer-result]");

  signIn.addEventListener("click", () => {
    beginSignIn().catch((error) => {
      authStatus.textContent = error.message;
    });
  });
  signOutButton.addEventListener("click", signOut);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    requestStatus.textContent = "Submitting a bounded authenticated request…";
    try {
      const payload = await requestCoach(input.value);
      renderResponse(result, payload, documentRef);
      requestStatus.textContent = "The authenticated response returned.";
    } catch (error) {
      requestStatus.textContent = error.message;
    }
    input.focus();
  });

  try {
    const signedIn = await finishSignIn();
    setReviewerState(root, signedIn);
    if (signedIn) {
      requestStatus.textContent = "Authentication complete.";
    }
  } catch (error) {
    identityToken = "";
    setReviewerState(root, false);
    authStatus.textContent = error.message;
  }
}

if (typeof document !== "undefined") {
  const root = document.querySelector("[data-training-coach-reviewer]");
  if (root) {
    mountReviewerCoach(root);
  }
}

export { reviewerConfig, beginSignIn, finishSignIn, requestCoach, renderResponse };
