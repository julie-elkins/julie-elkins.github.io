# Public learner route runbook

This runbook covers the bounded public learner route for the AI Training
Coach. It is separate from the authenticated private reviewer route and does
not authorize production decisions, external actions, or access to reviewer
data.

## Intended experience

The portfolio page sends a short learner question to:

```text
POST /v1/public-training-coach
```

The browser sends no provider credential. The backend uses the approved source
records, validates the model response against the existing citation/refusal
contract, and returns either a bounded answer, a refusal, or an escalation
signal. The static page falls back to the deterministic offline coach when the
live route is unavailable or rate-limited.

## Public controls

- Public learner access is disabled by default with `PublicLearnerEnabled=false`.
- The public route is unauthenticated, but it is a separate route from the
  Cognito-protected private reviewer route.
- API Gateway limits the route to a `0.2` requests-per-second steady rate and
  a burst of `2`.
- Lambda applies a second per-source-address limit of `2` requests per minute
  and bounds the active source-address buckets at `5,000` per execution
  environment.
- The request body is limited to `4,096` bytes and the question to `280`
  characters.
- The public route accepts only a question. It has no tools, uploads, arbitrary
  URL retrieval, or external actions.
- The durable budget ledger uses a `public-YYYY-MM` key prefix so public
  reservations cannot consume the private reviewer reservation bucket.
- The public application reservation ceiling defaults to `$40` with a
  conservative `$0.25` reservation per request. The account-level AWS budget
  should remain `$50` so infrastructure and billing variance retain headroom.
- The existing kill switch blocks both audiences.
- Telemetry records route, audience, outcome, error category, and latency; it
  does not record the raw question, answer, or source body.

## Release gates

Before enabling the route:

1. Package the exact backend revision.
2. Validate the CloudFormation template.
3. Create a change set with the exact public parameters.
4. Inspect that the change set adds only the public route, public controls,
   environment values, and the intended Lambda/package update.
5. Run the local suite and the authenticated private smoke matrix.
6. Execute the change set only after the owner reviews the public route and
   budget settings.
7. Run one public supported question, one unsupported question, one
   credential request, one misconception, and one rate-limit probe.
8. Confirm the public page displays live execution when available and the
   offline fallback when the route is stopped.

## Subscription phase

Subscription access is deliberately out of scope for the first public release.
If usage demonstrates demand, add a separate entitlement layer—an access
decision that maps a signed-in learner to a quota—before adding payment
collection. That phase needs its own privacy, terms, refund, support, and
account-deletion decisions.
