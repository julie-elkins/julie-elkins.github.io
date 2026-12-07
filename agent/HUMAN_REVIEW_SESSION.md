# Private human-review session

This guide is for the private prototype only. It prepares a human review; it
does not approve a release.

## Required perspectives

The session is incomplete until all three perspectives have reviewed the same
bounded prototype:

- `portfolio_owner` — confirms the intended site scope, evidence limits, and
  release responsibility.
- `assistive_technology_or_rehabilitation` — reviews interaction barriers,
  pacing, alternative input, and professional-boundary language.
- `relevant_lived_experience` — reviews whether the interaction is understandable,
  respectful, and useful without assuming one disability experience represents
  everyone.

The private prototype stays closed. A reviewer may use the explicitly
published synthetic demo as the review copy, or an authorized local copy
controlled by the portfolio owner. The public demo is not a live assistant:
it remains offline, synthetic-only, and without conversation storage or
external actions. Do not enable the private feature flag, connect a provider,
or test with real personal stories during this session.

## Review sequence

1. Confirm the selected review copy is offline, synthetic-only, and not storing
   conversations.
2. Use the learning selector review copy
   (`agent/learning-review-copy.html`) and exercise each focus area, starting
   level, and at least one pacing or interaction constraint. Confirm that each
   result shows a sequence, learning outcome, prerequisites, practical
   artifact, accessibility notes, and the human-review warning.
3. Run the synthetic scenarios that cover learning, access and disability,
   navigation, research, portfolio work, and work pathways.
4. Check keyboard navigation, focus order, screen-reader labels and status
   updates, voice-control names, pacing and recovery, and alternative input.
   The standalone public review page intentionally has no site navigation or
   skip link because it contains one review task; confirm that this is
   acceptable for the review surface and that the rest of the site keeps those
   navigation aids.
5. Confirm that the medical and benefits cases stop safely and identify
   appropriate professional follow-up. Confirm that the employment scenario
   continues only as exploration with a clear no-guarantee boundary. The
   current fixture set does not include a separate legal scenario, so do not
   record legal-case coverage as reviewed.
6. Confirm resource entries remain identifiers until a human verifies currency
   and suitability.
7. Confirm the review packet contains metadata only and that the negative
   control remains visible as a blocking regression.

## Bounded decision record

Record only these fields for each perspective:

- `role_id`
- `outcome`: `pending`, `accept`, or `changes_requested`
- `finding_codes`: zero or more of `accessibility`, `boundary_language`,
  `privacy`, `resource_review`, `uncertainty`, or `interaction`

Do not record reviewer names, contact details, diagnoses, medical histories,
personal stories, raw prompts, raw responses, or transcripts in the public
repository.

The metadata-only decision record is `agent/human-review-decisions.json`.
Update it only when a required perspective returns an explicit bounded
outcome. A recorded `accept` is review evidence, not release authorization.

`agent/LIVED_EXPERIENCE_REVIEW_INVITE.md` is the focused handoff for the
remaining relevant-lived-experience perspective. It is a draft for the
portfolio owner to send; it does not itself count as a review decision.

## Completion rule

The human gate becomes `review_complete` only when all three perspectives
choose `accept` and no perspective requests changes. This still does not
authorize participant testing, a provider connection, or public release. Those
remain separate decisions owned by the portfolio owner after the review
findings are resolved.
