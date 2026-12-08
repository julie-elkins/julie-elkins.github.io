# Human checkpoint: private live-trial readiness

This is a metadata-only decision record for the AI Training Coach backend. It
does not contain prompts, model responses, source bodies, credentials, or
participant data.

## Current decision

- Reviewed base revision: `4ee82e4b64e43f31d3082b764dd56b167915c0ee`
- Candidate revision: `working tree; not yet committed`
- Scope: `backend/`
- Decision: `private_provider_trial_planned`
- Provider connection authorized: `false`
- Public release authorized: `false`
- Participant testing authorized: `false`
- Network mode: `offline`
- Provider preparation path: Claude through Amazon Bedrock
- Exact Bedrock inference profile: `us.anthropic.claude-haiku-4-5-20251001-v1:0`
- Authorized Bedrock resources: the selected inference-profile ARN plus every
  destination foundation-model ARN returned by the AWS profile lookup
- Live source scope: AWS documentation records only
- Monthly provider reservation ceiling: `$10`
- Durable budget ledger: implemented in preparation branch, not deployed for
  live use

The backend remains offline because a passing synthetic evaluation does not
establish live-model quality or authorize a provider connection.

## Evidence to review

- The existing offline evaluation pack is reused by the backend boundary.
- The evaluation pack covers supported questions, misconceptions, unsupported
  questions, refusal, citation accuracy, and escalation.
- Provider output is constrained to an allow-listed response contract.
- Invented citations and answers without citations fail closed.
- Escalation requires human review and is marked `not_evaluated`.
- Sixteen synthetic claim probes cover every approved source record, with one
  source-supported boundary and one selected overclaim per source.
- `PRIVATE_TRIAL_RUNBOOK.md` defines the private-hosting, secret, access,
  budget, telemetry, alarm, rollback, and bounded-trial evidence still needed.
- Request size, rate, budget, timeout, kill-switch, access-token, and telemetry
  controls are covered by backend tests.
- The static portfolio has no provider credential or browser persistence path.
- The Bedrock adapter uses IAM authorization and does not require a provider
  API key.
- The durable budget guard records month-scoped request reservations without
  storing questions, responses, or source bodies.

## Verification record

- Backend tests: `22/22` passed.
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
- The exact Bedrock model, model access approval, and live deployment
  configuration.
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

- Reviewer: `Julie Elkins`
- Review date: `2026-12-07`
- Selected decision: `private_provider_trial`
- Required changes: `PRIVATE_TRIAL_RUNBOOK.md` controls and deployment evidence
- Exact deployment revision, if any: `not_selected`
