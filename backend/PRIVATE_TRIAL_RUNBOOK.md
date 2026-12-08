# Private provider trial runbook

Status: planning only. This document does not deploy the service, contact a
model provider, or authorize public access.

## Trial boundary

- Exact code baseline: `0f428bccabe0ddad1fb7078d14f9f42a9f3a5afb`
- Data class: neither unpublished exam content nor candidate data
- Allowed input: short questions about approved public source records
- Disallowed input: unpublished certification content, candidate data,
  credentials, personal details, and arbitrary source URLs
- Trial audience: named reviewers only
- Live source scope: AWS documentation records only for the first pilot
- Live model: Claude Haiku 4.5 through Amazon Bedrock
- Durable reservation ceiling: $10 per month, with a conservative $0.50
  reservation per request
- Public release: prohibited in this phase
- Browser provider credentials: prohibited

The static GitHub Pages site must not call the provider. The only permitted
shape is:

```text
authorized reviewer -> private backend -> approved provider endpoint
```

## Required deployment controls

These controls must be evidenced before the first provider call:

1. **Private hosting:** use a hosting account and network path selected by the
   owner; the service must not have an unauthenticated public route.
2. **Provider authorization:** for the recommended Bedrock path, grant only
   `bedrock:InvokeModel` on the exact selected model to the Lambda role. Do not
   create or request a provider API key. The legacy Anthropic path, if ever
   selected, requires a server-side secret store and must never place the key
   in Git, `.env` files, browser code, command history, or logs.
3. **Authentication:** require the API Gateway JWT boundary in the Lambda
   adapter before the backend can call the provider. The reviewer token is not
   a provider credential.
4. **Transport:** use TLS at the private boundary and do not enable broad
   browser CORS.
5. **Spend:** configure an authoritative $10 account budget in addition to
   the DynamoDB-backed monthly request reservation. The reservation ledger is
   a durable guard, not a billing system; the conservative reservation limits
   the pilot to at most 20 reserved requests per month.
6. **Rate and input limits:** retain the bounded body, question, rate, active
   key, timeout, and monthly budget settings.
7. **Kill switch:** verify that setting `COACH_KILL_SWITCH=true` prevents a
   provider call.
8. **Telemetry:** retain metadata only: request ID, endpoint path, mode,
   provider, outcome, error category, status, provider-call state, and
   latency. Do not retain questions, responses, source bodies, or credentials.
   The live-evaluation receipt follows the same rule and stores case IDs, not
   case questions.
9. **Alarms:** route provider errors, response-contract validation failures,
   budget thresholds, browser fallback, high live latency, and kill switch
   activation to a team-owned destination and observe each alarm once.
10. **Rollback:** document and rehearse disabling the authorization flag and
    reverting to the last offline revision.

## Preflight

From a fresh checkout, run:

```text
cd backend
npm test
npm run live-preflight
```

`live-preflight` makes no network call and prints only boolean checks and stable
issue codes. For Bedrock it must pass only after the deployment binds the
approved model, IAM permission, API Gateway JWT boundary, durable budget
ledger, explicit owner authorization, bounded budget, bounded rate limit,
timeout, and disabled kill switch.

A passing preflight does not prove that the network is private, the secret store
is correct, the alarms fire, or the provider's answers are accurate. Those
require deployment evidence and human review.

The live evaluation is a separate explicit command:

```text
COACH_LIVE_EVALUATION_ENABLED=true npm run live-evaluate
```

It reserves each synthetic case against the configured budget before calling
Bedrock. The run stops when the reservation is blocked, records remaining
cases as `not_run`, emits an aggregate CloudWatch EMF record, and writes a
metadata-only receipt. The receipt is evidence for review, not permission to
publish or expand the route.

## Bounded trial procedure

1. Bind the deployed artifact to its exact Git revision.
2. Confirm the static site remains provider-free.
3. Use only the synthetic claim probes and approved public technical
   questions.
4. Keep each output in the private review process; do not publish transcripts.
5. Review route, citation identity, claim support, refusal, escalation, latency,
   provider-call state, and error behavior for every evaluation case.
6. Stop immediately on a credential exposure, unsupported claim, missing
   citation, unexpected external action, budget alarm, or provider error that
   bypasses the failure contract.
7. Inspect the custom metrics and alarms, then record only aggregate metadata
   and the human decision: continue, change, or stop.

## Exit conditions

The trial must end with one of:

- `continue_private_trial`
- `more_offline_evaluation`
- `no_live_release`

No result from this run authorizes public release, learner exposure, or a
production decision by itself.
