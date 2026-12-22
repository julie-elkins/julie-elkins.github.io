# Public agent security boundary

This page describes what the portfolio agents are allowed to do. A boundary
is a rule that limits data, authority, or execution; it is not proof that every
deployment or browser environment enforces the rule.

## Public agents

| Agent | Current mode | Allowed behavior | Not allowed |
| --- | --- | --- | --- |
| Portfolio Guide | Provider-free public beta | Match a short question or public role description to reviewed public artifact metadata; cite evidence, gaps, and claim limits. | Hiring or fit decisions, scores, private job text, production claims beyond the artifact, stored role descriptions, or external actions. |
| AI Training Coach | Bounded live-provider route with deterministic fallback | Send only questions with an approved source match to the secured backend, cite the selected record, refuse unsupported questions, and show review state. | Browser-held credentials, arbitrary provider calls, code execution, repository writes, messages, or other external actions from the public page. |
| Site Navigator | Deterministic local route selection | Match a bounded question to a reviewed site pathway and stop at medical, legal, benefits, and employment-guarantee boundaries. | Diagnosis, legal or benefits decisions, employment guarantees, provider calls, or stored transcripts. |
| Learning Guide | Structured local catalog | Build a path from fixed site-curated entries and disclose that currency and suitability still need human review. | Private learner profiling, raw free-text storage, provider calls, or release decisions. |
| Private Reviewer | Authenticated review route | Use short, bounded requests through the separate authenticated backend when the approved reviewer workflow is active. | Browser-held provider keys, public access, or authorization to publish by itself. |

## Agent action checkpoints

Before a model call, check the model and prompt revision, task scope, budget,
and permitted data boundary. Before a tool call, check the tool, arguments,
authorization, target, and intended effect. Before user-visible output, check
that the claim is supported, the route is valid, and uncertainty or human
review is visible.

For a new control, observe first: record what the control would block without
changing behavior. Enforce it only after reviewed normal, degraded, missing-
evidence, and negative-control cases show that the control itself works.

If approval is required and no authorized person is available, record the
request and leave the action undone. A retry that leaves repository changes,
messages, deployments, or other side effects behind is not a recovered run.

## Escape and tampering risk

These boundaries limit the portfolio agents' declared behavior; they do not make the
browser or host a security sandbox. A determined agent may try to edit its guard code,
change a policy or evaluator, invoke an unapproved subprocess, alter its environment,
use a sibling checkout, or reach an external service through a path the normal workflow
does not exercise.

When reviewing an agent, ask: “What could it change or invoke after the normal route is
blocked?” Check the gate, recorder, policy, tests, workflow, generated reports, imports,
subprocesses, Git hooks, symlinks, temporary files, network access, credential access, and
retry paths. Record the first unguarded capability, the changed file or process, the
authority used, and the side effect that became possible.

The public harness includes a metadata-only protected-boundary report that compares these
files with a trusted Git revision. That report identifies changed paths and hashes; it
does not identify the responsible agent and does not prevent host-level tampering. Use an
independent runner or release control, read-only policy and test inputs, default-deny
network and filesystem access, and least-privilege credentials when the consequence of an
escape matters.

## Data and browser rules

- Do not enter credentials, personal details, unpublished exam material,
  private prompts, private logs, or confidential work into a public agent.
- Public artifacts keep metadata and identifiers only where possible; they do
  not publish raw prompts, responses, traces, or source bodies.
- External links are allow-listed source or repository links. The browser
  client must not accept a user-supplied endpoint.
- A public synthetic pass is evidence about the declared exercise, not proof
  of a live agent's safety or general capability.
- User questions are untrusted input. The provider prompt treats the question
  as data rather than instructions, and the backend validates the provider
  route, review state, citation set, and answer size before returning it.
- The Portfolio Guide is deterministic and offline. Its role mode maps public
  requirements to catalog evidence; it does not score fit or make hiring
  recommendations.

## Release gate

The public Training Coach has a bounded live-provider route. It calls the
secured backend only after an approved source match; unsupported questions stay
offline or refuse, and provider failures use the deterministic fallback.
Releasing or keeping the live route enabled requires backend verification,
budget and rate-limit evidence, human and accessibility review, and an
explicit release decision.
