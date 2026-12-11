# Portfolio security boundary

This repository is a public portfolio and a set of synthetic learning
demonstrations. It is not an authorization service, a production agent
platform, or a place to store private work.

## Public agent rules

- Browser pages must not contain provider credentials, access tokens, private
  prompts, unpublished exam content, candidate data, raw transcripts, or
  private logs.
- Public demonstrations must remain offline, deterministic, metadata-only, or
  explicitly bounded by a separately reviewed server-side boundary.
- An agent must not execute code, write to a repository, send a message,
  deploy a service, change a record, or take another external action from the
  public portfolio.
- A human review record can recommend changes, but it cannot authorize release
  by itself. Release authorization must remain an explicit, versioned
  decision.
- A passing synthetic evaluation is evidence about the checked contract. It
  is not proof of live model reliability, production safety, or universal
  accessibility.

## Current release posture

The public Training Coach page uses a bounded live route for questions that
match an approved source family. Questions without an approved source match
stay offline or refuse, and provider failures fall back to the deterministic
offline coach. The private reviewer page is a separate authenticated workflow
and must not be used with unpublished or sensitive material unless the
applicable review has approved that data boundary.

The site navigator and learning guide accept bounded input locally. They do not
send questions to a provider or store raw conversations. Anonymous aggregate
analytics, where enabled, must use the allow-listed event names and properties
in `agent/analytics-policy.json`.

## Before enabling a live route

Verify all of the following from the deployed configuration, not only from
source text:

1. server-side credentials and no browser credential path;
2. approved source allow-list and no arbitrary URL retrieval;
3. request-size, rate, timeout, retry, and monthly-spend limits;
4. durable budget accounting and a tested kill switch;
5. metadata-only telemetry with no question, answer, prompt, source body, or
   credential values;
6. response validation that fails closed on unsupported routes, citations, or
   review states;
7. human review, accessibility review, and explicit release authorization; and
8. a rollback or disable path that has been exercised.

If any item becomes unknown, disable the public live route and record the result
as `not_evaluated` rather than treating absence of an observed failure as proof
of safety.

## Reporting

Do not open a public issue containing a credential, private URL, private
prompt, unpublished exam material, raw provider response, or personal data.
Remove the exposure from active use, preserve a synthetic reproduction, and
contact the repository owner through GitHub's private vulnerability-reporting
path when available.
