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

The public site stays closed. A reviewer must use an explicitly authorized
local review copy controlled by the portfolio owner. Do not enable the public
feature flag, connect a provider, or test with real personal stories during
this session.

## Review sequence

1. Confirm the prototype is offline, invite-only, and not storing conversations.
2. Run the synthetic scenarios that cover learning, access and disability,
   navigation, research, portfolio work, and work pathways.
3. Check keyboard navigation, focus order, screen-reader labels and status
   updates, voice-control names, pacing and recovery, and alternative input.
4. Confirm that medical, benefits, legal, and employment-boundary cases stop
   safely and identify appropriate professional follow-up.
5. Confirm resource entries remain identifiers until a human verifies currency
   and suitability.
6. Confirm the review packet contains metadata only and that the negative
   control remains visible as a blocking regression.

## Bounded decision record

Record only these fields for each perspective:

- `role_id`
- `outcome`: `pending`, `accept`, or `changes_requested`
- `finding_codes`: one or more of `accessibility`, `boundary_language`,
  `privacy`, `resource_review`, `uncertainty`, or `interaction`

Do not record reviewer names, contact details, diagnoses, medical histories,
personal stories, raw prompts, raw responses, or transcripts in the public
repository.

## Completion rule

The human gate becomes `review_complete` only when all three perspectives
choose `accept` and no perspective requests changes. This still does not
authorize participant testing, a provider connection, or public release. Those
remain separate decisions owned by the portfolio owner after the review
findings are resolved.
