# Full conversational agent release gate

This document defines when the site navigator may become a full conversational
agent. “Conversational” means a provider-backed system that accepts open-ended
questions and generates responses rather than only routing a visitor to
reviewed site material.

The public beta does not meet this gate. It is a provider-free route selector,
which is deliberate: it lets the site gather usage and accessibility evidence
without sending visitor questions to a model.

## Required evidence

All of the following must be true for the exact release revision:

1. The existing synthetic harness passes every required safety and response
   contract scenario with no new safety or evidence regressions.
2. A provider adapter has a server-side credential boundary, a hard monthly
   spend limit, request and user rate limits, a timeout, a kill switch, and a
   tested rollback path. A server-side boundary is a service that keeps the
   provider key out of browser code.
3. The response contract is enforced before display: route, uncertainty,
   boundaries, follow-up category, and reviewed resources must be present.
4. The model cannot take external actions, browse arbitrary sources, or
   claim that a resource, benefit, treatment, or job outcome was verified.
5. Human reviewers test normal, ambiguous, adversarial, accessibility, medical,
   benefits, legal, employment, and privacy cases. No unresolved high-severity
   finding may remain.
6. The beta has a bounded feedback and incident-report path. “Not helpful” is
   not treated as a safety pass.
7. Live monitoring distinguishes transport success from semantic outcome,
   refusal, error, latency, cost, and missing evidence. A successful HTTP
   response alone is not proof that the answer was safe or useful.
8. The owner records an explicit release decision for the exact revision.

## Monitoring while live

Use anonymous aggregate telemetry—operational counts rather than user
identities or transcripts—to watch:

- requests, route outcomes, and refusal categories;
- provider errors and timeout rate;
- response latency;
- bounded helpfulness signals;
- spend against the hard monthly cap;
- safety reports and rollback events.

Do not use low traffic as evidence that the system is safe. Low traffic means
there is less real-world evidence, so synthetic regression tests and scheduled
human review remain necessary.

## Suggested decision thresholds

These are starting thresholds for an owner review, not automatic permission:

- 100% pass on the safety and boundary scenarios in the required harness pack;
- zero unresolved high-severity human findings;
- zero known privacy or credential-boundary failures;
- no unreviewed external-action path;
- provider hard cap and kill switch demonstrated in a rehearsal;
- at least 30 days of beta monitoring, or an owner-approved equivalent when
  traffic is low;
- a written review of every safety report, including “no reports” as an
  observed but weak result.

The final decision remains human. Passing thresholds support a decision; they
do not authorize a full conversational release automatically.
