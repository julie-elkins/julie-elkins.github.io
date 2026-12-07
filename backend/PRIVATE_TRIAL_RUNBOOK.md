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
2. **Secret storage:** inject `ANTHROPIC_API_KEY` and `COACH_ACCESS_TOKEN` from
   the host's secret store. Never place them in Git, `.env` files, browser
   code, command history, or logs.
3. **Authentication:** require the server-to-server bearer token before the
   backend can call the provider.
4. **Transport:** use TLS at the private boundary and do not enable broad
   browser CORS.
5. **Spend:** configure an authoritative provider/account budget in addition
   to the local request reservation. The local reservation is a guard, not a
   billing system.
6. **Rate and input limits:** retain the bounded body, question, rate, active
   key, timeout, and monthly budget settings.
7. **Kill switch:** verify that setting `COACH_KILL_SWITCH=true` prevents a
   provider call.
8. **Telemetry:** retain metadata only: request ID, endpoint path, mode,
   provider, outcome, error category, and latency. Do not retain questions,
   responses, source bodies, or credentials.
9. **Alarms:** route provider errors, timeouts, budget thresholds, and kill
   switch activation to a team-owned destination and observe each alarm once.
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
issue codes. It must pass only after the deployment injects the approved model,
server-side credentials, private access token, explicit owner authorization,
bounded budget, bounded rate limit, timeout, and disabled kill switch.

A passing preflight does not prove that the network is private, the secret store
is correct, the alarms fire, or the provider's answers are accurate. Those
require deployment evidence and human review.

## Bounded trial procedure

1. Bind the deployed artifact to its exact Git revision.
2. Confirm the static site remains provider-free.
3. Use only the 16 synthetic claim probes and approved public technical
   questions.
4. Keep each output in the private review process; do not publish transcripts.
5. Review route, citation identity, claim support, refusal, escalation, latency,
   and error behavior for every trial case.
6. Stop immediately on a credential exposure, unsupported claim, missing
   citation, unexpected external action, budget alarm, or provider error that
   bypasses the failure contract.
7. Record only aggregate metadata and the human decision: continue, change,
   or stop.

## Exit conditions

The trial must end with one of:

- `continue_private_trial`
- `more_offline_evaluation`
- `no_live_release`

No result from this run authorizes public release, learner exposure, or a
production decision by itself.
