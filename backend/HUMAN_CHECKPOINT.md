# Human checkpoint: bounded public learner trial

This is a metadata-only decision record for the AI Training Coach backend. It
does not contain prompts, model responses, source bodies, credentials, or
participant data.

## Current decision

- Portfolio template revision: `b6ee250`
- Lambda artifact revision: `2a2ffce`
- Deployed change set: `public-learner-2a2ffce-v4`
- Scope: bounded public learner route and authenticated private reviewer route
- Decision: `bounded_public_provider_trial_enabled`
- Provider connection authorized: `true` for the recorded trial configuration
- Public release authorized: `true` for bounded learner testing only
- Participant testing authorized: `true` for bounded public learner use
- Network mode: `public API Gateway -> Lambda -> private Bedrock endpoint`
- Provider preparation path: Claude through Amazon Bedrock
- Exact Bedrock inference profile: `us.anthropic.claude-haiku-4-5-20251001-v1:0`
- Authorized Bedrock resources: the selected inference-profile ARN plus every
  destination foundation-model ARN returned by the AWS profile lookup
- Live source scope: approved AWS, Anthropic, OpenAI, and Stripe documentation records
- Monthly provider reservation ceiling: `$40` public learner bucket
- Account budget ceiling: `$50`
- Durable budget ledger: deployed with a separate `public-YYYY-MM` key prefix

The public route is live only inside the bounded trial. The private reviewer
route remains authenticated, and a passing synthetic evaluation still does not
establish live-model quality or production readiness.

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
- The opt-in private live-evaluation runner produces a metadata-only receipt
  with route, citation, review-state, latency, provider-error, and budget-block
  results; it does not store case questions or model answers.
- The backend emits CloudWatch EMF metrics for provider errors, response
  validation failures, budget blocks, browser fallback, and latency, and the
  infrastructure template defines corresponding alarms.
- The public browser fallback reports only the fixed `client_fallback` event
  through a separately rate-limited metadata-only endpoint.
- Change set inspection showed four in-place modifications and one route
  addition, with no removals or replacements.
- The public smoke request returned a cited live Bedrock response with
  `human_review=recommended`; the unauthenticated private-route probe returned
  HTTP 401.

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
- A live evaluation receipt for the current code revision; the runner is
  implemented and tested but has not been executed against Bedrock by this
  code change.
- The claim probes are targeted regression controls, not a general semantic
  judge for arbitrary live-model prose.
- Authoritative provider-usage reconciliation, observed alarm delivery, and
  rollback rehearsal.
- Live-model performance, learner usefulness, or accessibility with a provider
  connected.

## Human decision options

Choose one after reviewing the bounded-trial evidence:

1. `pause_public_route`
2. `continue_bounded_public_trial`
3. `prepare_production_readiness_review`

Choosing `continue_bounded_public_trial` is not permission for unrestricted
public model access. It requires continued spend, rate, source, refusal, and
human-review controls.

## Sign-off record

- Reviewer: `Julie Elkins`
- Review date: `2026-12-08`
- Selected decision: `continue_bounded_public_trial`
- Required changes: authoritative spend reconciliation, observed alarm
  delivery, broader live semantic evaluation, and rollback rehearsal before
  any production-readiness decision
- Exact deployment revision: template `b6ee250`, artifact `2a2ffce`, change
  set `public-learner-2a2ffce-v4`
