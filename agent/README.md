# Private prototype boundary

`prototype-boundary.json` is the first runtime boundary for the future
whole-site pathways assistant.

It is intentionally disabled. The feature flag (`enabled: false`) keeps the
assistant hidden from public visitors while the private prototype is being
built. The configuration also makes the safety limits machine-readable:

- offline mode with network disabled;
- no model provider or browser credential;
- no conversation or raw-transcript storage;
- separate redacted feedback only;
- no external actions;
- human review required;
- release not authorized.

This file does not create a chat surface or connect a model. Future UI code
must read and enforce this configuration rather than duplicating these values.

`prototype-shell.html` is a local offline preview for the synthetic response
contract. It remains closed when this boundary is loaded. It has no provider
connection, no conversation storage, and no external action path.

The structured review form collects only approved signal values. It prepares a
redacted artifact in memory and does not store or send feedback. It deliberately
has no free-text field because free text could reintroduce prompts, transcripts,
medical details, or identifying information into the prototype.

`accessibility-review.js` is a review harness (a repeatable checklist and gate),
not proof that the interface works for every person. It requires manual evidence
for keyboard navigation, focus order, screen-reader output, voice control,
pacing and recovery, and alternative input. Even when all checks pass, release
authorization remains false until the required human reviewers assess the
prototype.

`human-review-packet.js` combines the synthetic harness summary and the
accessibility gate into a metadata-only handoff. Its default state is blocked;
an all-pass accessibility result changes the handoff to `pass_for_human_review`,
not to release approval. The packet contains no prompts, responses, transcripts,
or personal details.

`human-gate.js` records only role IDs, bounded outcomes, and finding codes for
the three required perspectives. It starts pending and never grants participant
testing, provider connection, or release authorization by itself.

`HUMAN_REVIEW_SESSION.md` is the private review-session guide. It explains how
the three perspectives should test the same bounded prototype and which
metadata-only decisions may be recorded without putting personal stories or
transcripts in the public repository.

`provider-decision.js` is a provider-decision guard (a rule that prevents a
live connection before its prerequisites are complete). It defaults to no
provider, disabled network, and no browser credentials. A private trial still
requires completed human and accessibility review and remains unauthorized
until the portfolio owner makes a separate decision.

`prototype-demo.html` is a deliberately separate public synthetic demonstration.
Its `public_demo` flag allows reviewers to exercise the selector and response
surface without opening the private prototype. It accepts no free-text
questions, stores no data, makes no network calls, and does not authorize a
live assistant or release. The selector presents the whole-site focus areas:
navigation, learner and trainer development, work pathways, portfolio work,
research, and access and disability. Access and disability is one route, not
the scope of the assistant.

`PHASE_TWO_AGENT_SPEC.md` defines the next design-only phase: a focused
learning guide behind a small whole-site pathfinder. It specifies accepted
inputs, the response contract, refusal boundaries, evaluation evidence, and
gates before any private runtime or provider decision. It does not enable live
chat, network access, storage, or public release.

`learning-catalog.json` and `learning-navigator.js` are the first private
design slice. They select structured learning paths from site-curated metadata
and keep every resource marked for human currency and suitability review.

`learning-prototype.html` and `learning-prototype.js` add the next private
interface slice. The native select, checkbox, and button controls let an
invited reviewer exercise the navigator without free text, a provider, network
access, or storage. The page remains closed because the private boundary is
still disabled.

`learning-review-copy.html` is the public learning guide. Its
`public-learning-boundary.json` authorizes this narrow, offline release without
authorizing storage, external actions, or a provider connection. The guide
uses bounded anonymous aggregate events described by `analytics-policy.json`;
the policy excludes follow-up text, accessibility selections, medical details,
employment details, and personal identifiers. The policy records a $25 monthly
spend cap, but the cap must also be configured in the analytics provider
account because site code cannot enforce a billing limit.

Reviewers must treat its eight catalog entries as identifiers pending human
currency, accessibility, suitability, and availability review. The whole-site
live agent remains unreleased.

After a learning path is built, the guide offers an optional 240-character
follow-up field. It uses the same provider-free site navigator locally; it does
not send the question to a model or store the text.

`portfolio-guide.html` is the public Portfolio Guide. It uses the reviewed
`portfolio-catalog.json` metadata to answer bounded project questions and map
a public role description to evidence and gaps. It is deterministic, offline,
does not store questions or role descriptions, and does not score fit, make
hiring decisions, or claim that a public artifact proves private production
experience. `portfolio-guide-evaluation.html` exercises the response contract
with synthetic cases.

`site-navigator.html` is the public provider-free beta. It accepts a short
question locally, routes it to a reviewed site pathway, and stops at medical,
benefits, legal, employment-guarantee, and input-boundary cases. It does not
send questions to a model or store transcripts. Its video route points to the
curated `videos.html` library, where each selected recording has a text
summary, a related public repository or learning path, and a currency and
caption-availability boundary.
`FULL_CONVERSATION_RELEASE_GATE.md` defines the evidence required before
replacing this navigator with a provider-backed conversational agent.

`human-review-decisions.json` records only bounded review outcomes. It now
records accepts from the portfolio owner and assistive-technology or
rehabilitation perspective and relevant lived experience. The human review is
complete, but the file cannot authorize release, participant testing, or
provider access.

`LIVED_EXPERIENCE_REVIEW_INVITE.md` is a focused draft for the one remaining
review perspective. It asks only for bounded outcome and finding categories;
it does not ask a reviewer to disclose a personal story or medical details.

`training-coach-trial.html` is the metadata-only lessons-learned report for
the private model-backed trial. It records the deployed boundary, live route
observations, and design changes without exposing raw questions, responses,
credentials, or transcripts. It does not authorize public release.

The public curriculum-update workflow records a source revision, maps changed
areas to affected learning objects, and keeps publication unauthorized until
human review. Its autonomy-platform example is synthetic and does not fetch
live documentation or use proprietary product content. The standalone
[AI Training Coach repository](https://github.com/julie-elkins/ai-training-coach)
contains the runnable contract and the compiled
[C++ debugging lab](https://github.com/julie-elkins/ai-training-coach/tree/main/labs/cpp-debugging).

`release-to-learning-lab.js` may render a recommended learning resource from
the metadata-only `recommended_resources` catalog. Matching is deterministic:
the selected project shape, release family, focus area, and review date produce
the same result. The catalog includes public courses, labs, repositories, and
platforms, including Kesha Williams and Faye Ellis resources and the
mainstream training list on the accessibility guide. It does not fetch course
pages, enroll learners, store learner history, personalize recommendations, or
accept arbitrary URLs.

Every recommendation displays its provider, skill, level, time, cost status,
prerequisites, selection reason, review date, and evidence to collect. The
learner must still check the provider's current page for content, accessibility,
availability, prerequisites, time, and cost. A stale or unmatched record
produces `no_course_selected`; course completion is not treated as proof of
technical correctness, security, production readiness, or release approval.

`intervention-navigator.html` and `intervention-navigator.js` are the public
Learning Intervention Navigator. It accepts only structured planning signals
and routes a need to training, a job aid, a workflow or tool change, coaching,
or more evidence. It does not diagnose people, score performance, publish
training, or replace human approval.

`training-builder.html` and `training-builder.js` are the connected
provider-free Training Builder. After a training route is reviewed, it drafts
a lesson, lab, workshop, or guided-practice artifact with an observable
objective, learner evidence, accessibility path, assessment cases, source
provenance, and a limitation statement. It creates a draft in memory and does
not publish, enroll, call a model, store learner data, or claim learning
impact.

The [Learning Intervention Navigator evaluation report](./intervention-navigator-evaluation.html)
uses synthetic fixtures to check the training, workflow-change, coaching, and
more-evidence routes, the training handoff, and the generated artifact's
evidence and limitation fields. A passing fixture is a deterministic contract
check, not evidence of learner impact or production quality.
