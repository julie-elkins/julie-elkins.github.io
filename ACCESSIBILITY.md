# Accessibility standard

Accessibility is part of quality for this portfolio. It means designing the
content, interface, and learning path so people with different sensory,
physical, cognitive, communication, and technology needs can participate.

## Minimum expectations

For every public page, guide, course, lab, and repository artifact:

- Use a clear heading structure and descriptive link text.
- Provide meaningful alternative text for informative images and mark decorative
  images as decorative.
- Keep keyboard focus visible and make every important action possible without a
  mouse.
- Do not use color alone to communicate meaning.
- Use readable contrast, scalable text, and responsive layouts.
- Explain prerequisites, expected time, tools, and the evidence a learner should
  produce.
- State what the material proves, what it does not prove, and where human review
  is still required.

## Courses and labs

Each course or lab should provide captions or a transcript, accessible downloads,
copyable commands, expected output, troubleshooting, flexible pacing, and an
alternate activity when the primary activity depends on precise mouse movement,
audio, color, or timed interaction.

An alternate activity is an equivalent way to demonstrate the same learning
outcome; it is not a lower standard. A screen reader, which is software that
reads digital text aloud, should be able to reach the instructions, controls,
errors, and learner evidence.

## Design guides and technical repositories

Design guidance should identify accessibility risks before implementation.
Interfaces and examples should include labels, useful error messages, logical
focus order, and status information that does not depend on color or sound.
Documentation should remain usable when copied into a terminal, editor, or
screen-reader workflow.

## Compiled artifact verification

When a source is rendered or compiled into a PDF, HTML page, notebook, slide
deck, or other learner-facing artifact, review the output separately from the
source. A successful build means the artifact was produced; it does not prove
that the artifact is readable, navigable, or accessible.

Use this loop:

1. Audit the source and declare the expected output, reading order, headings,
   links, labels, alternative text, captions, and equivalent participation
   path.
2. Review the rendered or compiled artifact with a keyboard, screen reader or
   accessibility tree, zoom or large text, and a static/text-only path when
   available.
3. Fix the source, not only the generated output, and record known barriers or
   unresolved checks.
4. Recompile or rerender.
5. Check the artifact again and retain the source/output revision pair.

Generated scaffolding can accelerate formatting or inspection, but it does not
replace human review of meaning, citations, data, accessibility, or the final
learning decision.

## Review before release

Before calling an artifact ready:

1. Navigate the critical path with a keyboard only.
2. Check headings, links, labels, focus order, and error text with a screen
   reader or accessibility tree when available.
3. Test zoom or large text and confirm that content remains usable.
4. Check captions, transcripts, code blocks, downloads, labs, quizzes, and
   support instructions as one complete learning path.
5. Record what was tested, what was not tested, known barriers, and the next
   revision.

This file is a working standard, not a certification or a claim that every
artifact is accessible. Report a barrier through the repository’s issue or
feedback path with the affected page or activity, the access method used, and
what happened.

## Video and YouTube publishing

For new videos, use reviewed captions, speak important visual information
aloud, keep on-screen text large and readable, add chapter timestamps, and
provide a short transcript or structured summary with links and downloads.
Review auto-generated captions before publishing when the topic includes
technical terms, names, commands, or numbers.

For older videos, prioritize a targeted backlog: update the videos that are
most useful, most watched, or most likely to be reused in a course. YouTube
Studio supports per-video description updates and a Subtitles editor, but a
whole-channel accessibility retrofit is not a single-step operation.
