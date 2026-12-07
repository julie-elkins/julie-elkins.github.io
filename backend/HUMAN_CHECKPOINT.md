# Human checkpoint: private live-trial readiness

This is a metadata-only decision record for the AI Training Coach backend. It
does not contain prompts, model responses, source bodies, credentials, or
participant data.

## Current decision

- Reviewed base revision: `1ef3779dad42ada1917dac6453fb645dd830da46`
- Candidate revision: `working tree; not yet committed`
- Scope: `backend/`
- Decision: `pending_human_review`
- Provider connection authorized: `false`
- Public release authorized: `false`
- Participant testing authorized: `false`
- Network mode: `offline`

The backend remains offline because a passing synthetic evaluation does not
establish live-model quality or authorize a provider connection.

## Evidence to review

- The existing offline evaluation pack is reused by the backend boundary.
- The evaluation pack covers supported questions, misconceptions, unsupported
  questions, refusal, citation accuracy, and escalation.
- Provider output is constrained to an allow-listed response contract.
- Invented citations and answers without citations fail closed.
- Escalation requires human review and is marked `not_evaluated`.
- Synthetic claim probes distinguish source-supported boundaries from selected
  overclaims for AWS Guardrails, OpenAI evals, and Stripe idempotency.
- Request size, rate, budget, timeout, kill-switch, access-token, and telemetry
  controls are covered by backend tests.
- The static portfolio has no provider credential or browser persistence path.

## Verification record

- Backend tests: `21/21` passed.
- Portfolio tests: `85/85` passed.
- JavaScript syntax checks: passed.
- Patch whitespace check: passed.
- Credential-pattern scan: no matches.
- Dependency tree: empty; `npm audit` was unavailable because no lockfile
  exists.

## Not established

- Whether a live model's answer text is semantically supported by the cited
  source; citation presence alone is not proof.
- The claim probes are targeted regression controls, not a general semantic
  judge for arbitrary live-model prose.
- Production hosting, secret storage, TLS, network policy, alarms, durable cost
  telemetry, distributed rate limiting, and rollback rehearsal.
- Live-model performance, learner usefulness, or accessibility with a provider
  connected.

## Human decision options

Choose one after reviewing the evidence:

1. `more_offline_evaluation`
2. `private_provider_trial`
3. `no_live_release`

Choosing `private_provider_trial` is not permission to expose the service
publicly. It requires a separate owner decision for the exact deployment,
private hosting, secret storage, spend ceiling, alarms, rollback path, and
semantic citation review.

## Sign-off record

- Reviewer: `pending`
- Review date: `pending`
- Selected decision: `pending`
- Required changes: `pending`
- Exact deployment revision, if any: `not_selected`
