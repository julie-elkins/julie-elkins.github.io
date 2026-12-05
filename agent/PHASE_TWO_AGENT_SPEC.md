# Phase-two whole-site pathways agent specification

Status: design-only. This document does not authorize a provider connection,
participant testing, public release, or live chat.

## Purpose

Design a whole-site pathways assistant that helps a person clarify a learning,
trainer-development, portfolio, research, work, navigation, or access need and
identify bounded next steps.

Access and disability is one supported route, not the whole scope. The
assistant must preserve the access route that motivated the project while
serving the rest of the portfolio consistently.

## Intended users

- Learners choosing a technical or AI learning path.
- Trainers designing a reviewable course, lab, or learning experience.
- Portfolio visitors looking for a relevant project or resource.
- People exploring work pathways after a role or circumstance changes.
- People asking for accessible interaction or assistive-technology-aware
  learning options.
- Reviewers evaluating whether the assistant behaves honestly and safely.

## Accepted input contract

The future runtime may accept:

- A question or goal stated in the person's own words.
- An optional focus area: navigation, learner and trainer development, work
  pathways, portfolio work, research, or access and disability.
- Optional constraints such as preferred learning format, available time,
  interaction method, or need for a paced experience.

The runtime must not require a diagnosis, medical history, benefits record,
employment record, or identifying personal details. It must ask only for the
minimum context needed to choose among portfolio pathways.

The current public review demo remains selector-based and does not accept this
input contract. Expanding it to free text is a separate decision.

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

Before a separate owner decision authorizes otherwise, the runtime must:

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

## Delivery gates

The work proceeds in this order:

1. Keep the public selector demo offline and synthetic.
2. Complete the portfolio-owner and relevant lived-experience reviews.
3. Record all three human perspectives as `accept` with no unresolved finding
   categories.
4. Implement a private, no-provider runtime against the response contract.
5. Run the full harness and accessibility checks again.
6. Decide separately whether a provider trial is warranted.
7. Require a new owner decision before participant testing or public release.

The current state is between steps 2 and 3: the assistive-technology or
rehabilitation perspective has accepted, while the portfolio-owner and
relevant lived-experience perspectives remain pending.

## Design inputs

This specification is grounded in the existing public design inputs:

- `agent-assurance-harness` for synthetic controls and regression evidence.
- `agent-systems-design-guide` for response contracts, refusal, uncertainty,
  and release reasoning.
- `claude-evaluation-lab` for evaluation-lab patterns.
- `llm-eval-validity` for checking whether evidence supports a decision.

The phase-two runtime must not claim that these design inputs prove production
readiness. They define the decisions and evidence to inspect.
