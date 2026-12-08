# Design-guide review

This review applies the shared AI design guides to the server-side boundary for
the AI Training Coach. A `not_established` result means the repository does not
yet contain the evidence needed to claim the control; it is not a pass.

## Scope

- Workflow: private reviewer or bounded public learner HTTP request to a
  technical training coach.
- Intended data: short questions about approved public technical source records.
- Excluded data: unpublished certification content, candidate data, credentials
  in request bodies, raw source bodies, and arbitrary external URLs.
- Decision supported now: whether the backend boundary preserves the offline
  prototype's citation, refusal, escalation, and human-review contract.
- Decision not supported now: unrestricted public release, production
  readiness, live model quality, or learner impact before the public-route
  change set is reviewed.
- Owner: Julie Elkins, with human review required before live enablement.

## Contract and evidence review

| Control | Status | Evidence | Cost if wrong |
| --- | --- | --- | --- |
| Request and response contract is bounded | observed | `src/policy.mjs`, `test/server.test.mjs` | A provider could return a plausible response that bypasses citation or review state. |
| Refusal and escalation remain distinct | observed | `validateProviderResponse`, offline regression cases | Unsupported or conflicting evidence could be reported as an answer. |
| Provider citations are allow-listed | observed | Selected source IDs are checked and rebuilt from the source catalog. | A model could invent a citation or URL that appears authoritative. |
| Raw question, response, and source bodies stay out of telemetry | observed | Metadata-only logger and privacy test. | Sensitive content could enter logs and broaden the data boundary. |
| Missing evidence remains visible | observed | `not_evaluated` for escalation and explicit error responses. | A missing provider result could look like a successful answer. |
| Provider usage/cost evidence is sufficient for production decisions | not_established | Local request reservation exists; durable billing telemetry is not configured. | A live trial could exceed the intended spend without an authoritative stop signal. |
| Live provider access requires an explicit owner authorization | observed | `COACH_LIVE_TRIAL_AUTHORIZED` defaults to false and the adapter refuses unauthorized live mode. | Credentials or a mode switch could enable provider access before the human and security gates are complete. |

## Security and source boundary

| Control | Status | Evidence | Cost if wrong |
| --- | --- | --- | --- |
| Provider key stays server-side | observed | Anthropic adapter header test; no browser integration. | The key could be exposed to visitors or committed to the public site. |
| Source records are fixed and approved | observed | `sourceContextFor` uses the existing catalog; no arbitrary URL fetch. | Unreviewed content could redirect the coach or expand its data scope. |
| Provider output fails closed | observed | Invalid route, review state, citation, and empty-answer tests. | Fluent but unsupported output could reach a learner. |
| Request body and question are bounded | observed | Configured byte and character limits with rejection tests. | An oversized request could increase cost or exhaust runtime resources. |
| Rate limiter memory is bounded | observed | Expired bucket pruning and configured active-key ceiling. | An attacker could grow process memory with many source addresses. |
| Cloud account, secret store, retention, alarms, and network policy are verified | not_established | `PRIVATE_TRIAL_RUNBOOK.md` names the required evidence; no deployment exists in this change. | A correct local boundary could be deployed with public exposure or unobserved failure. |

## State, deletion, and recovery

| Control | Status | Evidence | Cost if wrong |
| --- | --- | --- | --- |
| No user conversation or source-body persistence | observed | The backend writes no application records. | A later feature could silently create a retention or deletion obligation. |
| In-memory rate and budget state has an explicit limitation | observed | State is process-local and resets on restart. | A restart could reset local limits and make a production budget appear enforced when it is not. |
| Append-only run record and durable rollback evidence | not_applicable | This phase has no persistent workflow records or external side effects. | If persistence or external actions are added, this must be revisited before schema design. |
| Provider timeout, kill switch, and rollback path | observed / not_established | Timeout and kill switch are tested; deployment rollback is not rehearsed. | A provider outage could consume requests, or a bad deployment could remain active. |

## Evaluation and human boundary

| Control | Status | Evidence | Cost if wrong |
| --- | --- | --- | --- |
| Offline baseline remains available | observed | `offline` is the default and makes no provider call. | A live dependency could become required before the contract is understood. |
| Normal, unsupported, misconception, citation, refusal, and escalation cases | observed / not_established | The backend reuses the offline evaluation pack, adds provider-contract regression cases, and runs 16 targeted claim probes; live semantic coverage is not run. | A live model could regress on a case the offline prototype handles, or produce a cited answer whose claim is not actually supported. |
| Independent false-pass control | observed | Invalid invented citation is rejected before response delivery. | The validator could share the model's assumptions and accept unsupported answers. |
| Human review before live or public release | not_established | `HUMAN_CHECKPOINT.md` and `PUBLIC_LEARNER_RUNBOOK.md` record the evidence and pending change-set decision. | A passing test could be mistaken for authorization to expose the service. |
| Exact revision and provider/model configuration are bound to a release decision | not_established | Branch and tests exist; no deployment artifact or release record exists. | Evidence from one revision could be used to justify a different live configuration. |

## Delivery path

| Control | Status | Evidence | Cost if wrong |
| --- | --- | --- | --- |
| CI build and tests are the merge gate | observed / not_established | `.github/workflows/verify.yml` runs both test suites; required remote status and branch protection are not verified here. | A failing or unreviewed change could reach the deploy path. |
| Second-person ship path | not_established | Local README exists; deployment procedure is intentionally not yet defined. | Shipping could depend on one person's workstation or undocumented access. |
| Team alert destination and observed alarm | not_established | No deployment alarms exist in this phase. | A failure could be detected only after users report it. |
| Rollback is named and rehearsed | not_established | Git provides source rollback; runtime rollback has not been executed. | A bad live revision could remain active or leave external state unresolved. |
| Deprecated prototype boundary is clear | observed | The public page labels live execution and offline fallback; the private reviewer remains separate. | A reviewer or agent could mistake an offline fallback or public answer for private review evidence. |

## Applicability decisions

- MCP server standard: not applicable to protocol implementation because this
  is a plain HTTP API. Its refusal, provenance, bounded-input, and
  credential-boundary principles are applied here.
- Orchestration standard: not applicable because this endpoint has no
  multi-agent fan-out, worker handoff, shared workflow files, or external
  side effects.
- Accessibility standard: backend contract is not a visual interface. The
  static portfolio's existing keyboard and focus checks remain the UI
  evidence; a live coach UI integration requires a separate accessibility
  review before exposure.

## Release boundary

This review supports a local implementation checkpoint only. It does not
authorize a live provider call, public learner testing, or a production
deployment until the exact change set and deployment evidence are reviewed.
The human checkpoint is recorded in
[`HUMAN_CHECKPOINT.md`](HUMAN_CHECKPOINT.md). Additional required evidence is
security review, hosting configuration, observed alarms, authoritative spend
controls, rollback rehearsal, public-route smoke tests, and a revision-bound
release record.
