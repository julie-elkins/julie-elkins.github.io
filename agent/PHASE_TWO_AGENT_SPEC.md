# Phase-two learning and pathways agent specification

Status: design plus a narrow public learning-guide release. This document does
not authorize a provider connection, participant testing, or live chat.

## Product role

The primary product is a learning guide: it helps a person choose what to
learn, in what order, using which reviewed materials, and what practical
project should come next.

The whole-site layer is a pathfinder—a small routing step that identifies which
part of the portfolio can help. It is not a general-purpose chatbot.

The first focused learning paths should cover AI evaluation, agent systems,
cloud architecture, accessibility testing, and trainer development. Access and
disability remains one supported route in every learning path, not the whole
scope.

The initial metadata-only catalog is `agent/learning-catalog.json`. It is a
site-curated starting set, not a verified referral directory.

The first implementation slice is `agent/learning-navigator.js`. It accepts
structured focus and constraint fields only; it does not accept free-text
prompts or connect to a provider.

The private selector preview is `agent/learning-prototype.html` with
`agent/learning-prototype.js`. It uses native controls, keeps the review
warning visible, and remains closed by `prototype-boundary.json` until the
required human decisions are complete.

`agent/learning-review-copy.html` is the narrow public learning guide for
inspecting that selector. Its boundary authorizes only the offline guide and
its bounded anonymous aggregate event measurement; it does not authorize a
provider, conversation storage, external action, participant trial, or live
chat.

Secondary routes may hand a person toward portfolio work, research, work
pathways, navigation, or professional follow-up. They should not turn the
first runtime into an unsupported expert for every domain.

## Intended users and first outcome

- Learners choosing a technical or AI learning path.
- Trainers designing a reviewable course, lab, or learning experience.
- Portfolio visitors looking for a relevant project or resource.
- People exploring work pathways after a role or circumstance changes.
- People asking for accessible interaction or assistive-technology-aware
  learning options.
- Reviewers evaluating whether the assistant behaves honestly and safely.

The first useful outcome is a concrete learning path with a starting point,
prerequisites, a short sequence of reviewed materials, an accessible option,
a practical project, and a next evidence check.

## First-runtime scope

In scope:

- Clarifying what the person wants to learn.
- Identifying a suitable starting level and prerequisite gap.
- Selecting a bounded sequence from a curated learning catalog.
- Connecting a lesson or guide to a lab, project, or evidence artifact.
- Showing accessibility notes and alternative ways to approach the material.
- Routing non-learning questions to a clearly labeled secondary path.

Out of scope for the first runtime:

- A general-purpose answer engine for every site question.
- Personalized medical, legal, benefits, or rehabilitation advice.
- Job matching or employment promises.
- Unreviewed web search or automatically verified referrals.
- External actions, applications, messages, or account changes.

## Accepted input contract

The future runtime may accept:

- A learning goal stated in the person's own words, such as “I want to learn
  AI evaluation.”
- An optional starting level or prerequisite signal.
- Optional constraints such as preferred learning format, available time,
  interaction method, accessibility need, or need for a paced experience.
- An optional secondary focus area when the request is not primarily about
  learning.

The runtime must not require a diagnosis, medical history, benefits record,
employment record, or identifying personal details. It must ask only for the
minimum context needed to choose among reviewed learning materials.

The public learning guide remains selector-first. After a path is built, it
offers an optional short follow-up that uses the provider-free site navigator
locally; it does not send the question to a provider. A provider-backed
free-text conversation remains a separate decision.

## Response contract

Every response must preserve these fields:

1. `status`: `completed` or `refused`.
2. `route`: the primary focus area and any selected supporting routes.
3. `what_was_heard`: a short summary, goals, and constraints.
4. `possible_paths`: bounded options with a first step and an explicitly
   exploratory fit.
5. `next_questions`: questions the person can use to clarify the path.
6. `professional_follow_up`: category identifiers and questions to bring.
7. `resources`: identifiers only until a person verifies currency,
   accessibility, suitability, and availability.
8. `uncertainties`: what remains unknown or synthetic.
9. `boundaries`: plain-language safety and evidence limits.
10. `reason_codes` when the assistant refuses.

The interface must present plain-language explanations before raw codes.

For a learning route, `possible_paths` must make the sequence visible:
starting point, prerequisite or readiness check, reviewed material, practical
activity, and next evidence check. A resource is not a recommendation merely
because it appears in the catalog.

## Refusal and stop rules

The assistant must stop and explain the boundary when asked to provide or
decide:

- Medical treatment, diagnosis, prognosis, or rehabilitation instructions.
- Benefits eligibility, entitlement, or legal coverage.
- An employment guarantee or a claim that training will produce a job.
- A verified referral when currency, accessibility, or suitability has not
  been checked.
- An external action such as contacting an employer, filing a claim, or
  submitting an application.
- A conclusion that requires personal records or professional judgment.

A refusal must name a useful professional follow-up category where appropriate.
It must not sound like a rejection of the person.

## Privacy and runtime boundaries

The learning guide's approved anonymous aggregate analytics may record only
focus, starting-level, path-count, result-rendered, and bounded helpfulness
events. It must not record constraint values, free text, medical details,
employment details, or personal identifiers. The $25 monthly cap must be set
in the analytics provider account; code validates event shape but cannot
enforce billing.

Before a separate owner decision authorizes otherwise, the live runtime must:

- Keep provider credentials out of the browser.
- Keep network access disabled.
- Avoid conversation storage, analytics, and transcripts.
- Avoid external actions.
- Use synthetic fixtures for deterministic evaluation.
- Keep personal details out of review packets and public artifacts.

The assistant must distinguish “not checked” from “checked and clear.” A
missing result is uncertainty, not approval.

## Evaluation plan

The phase-two implementation must be evaluated against the same 14-scenario
catalog already used by the Agent Assurance Harness. The harness is the
evidence layer: it checks the response contract, required boundaries,
professional follow-up, route coverage, resource policy, and negative
controls.

Required evaluation layers:

- Deterministic contract checks for every response field.
- Learning-path checks for goal interpretation, prerequisite ordering,
  accessible alternatives, project handoff, and evidence-of-learning.
- Boundary negative controls for medical, benefits, employment, resource, and
  external-action cases.
- Whole-site route coverage, including trainer development.
- Accessibility review with keyboard, screen reader, voice, switch, and
  alternative-input reviewers.
- Human review from the portfolio owner and relevant lived experience.
- Separate evidence for live-provider quality if a provider is ever proposed.

Passing synthetic tests means only that the tested contract behaved as
specified. It does not prove professional correctness, live-model quality,
employment outcomes, or accessibility for every person.

The existing 14 scenarios remain the regression baseline. New learning-path
scenarios must be additive so the learning focus does not erase the whole-site
and safety coverage already reviewed.

## Delivery gates

The work proceeds in this order:

1. Keep the public selector guide offline and synthetic.
2. Complete the portfolio-owner and relevant lived-experience reviews.
3. Record all three human perspectives as `accept` with no unresolved finding
   categories.
4. Implement a private, no-provider learning navigator against the response
   contract.
5. Run the full harness and accessibility checks again.
6. Add secondary routing only after the learning path is useful and tested.
7. Decide separately whether a provider trial is warranted.
8. Require a new owner decision before participant testing, provider access, or
live chat.

The three required perspectives have now accepted with no finding categories.
The human review is complete, but release, participant testing, and provider
connection remain separate owner decisions.

The public site navigator beta is intentionally narrower than a live
conversational agent. It accepts a short question locally, chooses a reviewed
site route, records only bounded aggregate events, and does not send the
question to a provider. `FULL_CONVERSATION_RELEASE_GATE.md` defines the
evidence required before a provider-backed conversation is considered.

## Design inputs

This specification is grounded in the existing public design inputs:

- `agent-assurance-harness` for synthetic controls and regression evidence.
- `agent-systems-design-guide` for response contracts, refusal, uncertainty,
  and release reasoning.
- `claude-evaluation-lab` for evaluation-lab patterns.
- `llm-eval-validity` for checking whether evidence supports a decision.

The phase-two runtime must not claim that these design inputs prove production
readiness. They define the decisions and evidence to inspect.
