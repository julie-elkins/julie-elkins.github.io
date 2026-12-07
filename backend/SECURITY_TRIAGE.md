# Security triage

## Data class

Neither unpublished certification content nor candidate data. The intended
input is a short question about approved public technical source records, and
the backend stores no prompt, response, source body, or credential.

## Review verdict

Security review is required because this service holds provider credentials and
may be deployed into a cloud account. It must not be treated as a static-site
only change.

## Estimated cost

Plan for a two-week review window. Remediation is unknown until findings land,
and the schedule is gated on the reviewer's kickoff date.

## Controls before review

- Server-side credentials only; no key in the browser or repository.
- Fixed request body and question limits.
- Per-address rate limit and in-memory monthly budget reservation.
- Provider timeout, kill switch, and fail-closed provider configuration.
- No arbitrary URL fetching, tool execution, payments, or external actions.
- Metadata-only JSON logs; no prompts, responses, source bodies, or secrets.
- Response contract validation before a live response is returned.
- Offline mode as the default; live mode requires explicit server configuration
  and an access token.

## Verification still required

The service must be deployed only after the review confirms the hosting
account, credential storage, log retention, alarm delivery, spend cap, rollback
path, and the exact release revision.
