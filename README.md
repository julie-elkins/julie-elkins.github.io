# Julie Elkins — public site

This is the small, static personal site for Julie Elkins' public work on AI
evaluation, assurance, and learning.

The site is intentionally separate from project repositories. It is a public
index and explanation layer, not a replacement for the documentation in each
project.

## Why a static site

The core site has no database, server, or build framework. The public learning
guide adds bounded, anonymous aggregate analytics so its usefulness can be
improved without collecting free text, accessibility selections, or personal
details. The whole-site live agent still has no provider connection. This keeps
the site inexpensive to host, easy for a learner to inspect, and easy to deploy
with GitHub Pages.

## Local preview

From this directory, run a simple local web server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## GitHub Pages

The intended repository name is `julie-elkins.github.io`. GitHub Pages can serve
the repository root as the site. A custom domain can be added later by creating
a `CNAME` file containing the chosen domain and configuring the registrar's DNS
records.

## Public-content boundary

The site links only to public repositories and public channels and includes one
headshot supplied for this public site. It must not include private repositories,
employer-specific details, CERTI material, unpublished research, private paths,
internal screenshots, credentials, or internal logs.

## About page

`about.html` is the portfolio's identity anchor. It explains Julie's work across
AI evaluation, assurance, learning, accessibility, and trainer development,
then routes readers to the authoritative public work, learning, video, research,
and trainer pages. It is intentionally concise so it clarifies the portfolio
without becoming another catalog.

## Trainer resource hub

`trainer-hub.html` is the public trainer-facing catalog. It organizes existing
course, strategy, design-guide, harness, workshop, and video resources without
copying their source content into the site. The repositories remain the
authoritative copies.

Each resource entry should name its audience, use case, expected artifact,
verification path, revision owner, and limitation. A catalog entry is a
navigation aid; it is not evidence that a learner completed the work or that a
training activity caused an outcome.

The hub also describes a delivery baseline for each resource: facilitator
guidance, learner materials, setup and recovery, assessment or review guidance,
and a close-out action. It makes trainer metadata, the Prepare → Deliver →
Follow up workflow, partial-progress evidence, support channels, and a
lightweight change record visible without duplicating the source material.

The hub also labels future supports as placeholders rather than implying they
already exist. These include trainer professional development, downloadable
facilitator and learner assets, accessibility checks, governance and
operational support, credits or career pathways, a moderated community, and a
larger content-management system if the catalog eventually needs one.

## Video library

`videos.html` is the curated video library. It selects public recordings by
learning question, date, and related repository or learning path rather than
mirroring the complete YouTube channel. Each entry includes a short text
summary so playback is not the only way to choose a resource. Captions and
transcript availability remain a per-video check because those supports can
change on the hosting platform.

`research.html` is the public Research & Evidence review surface. It records
weekly source discoveries, validation status, bounded decisions, selected links
to research papers and articles, and links to the repositories or Trainer Hub
resources that changed. It is a curated metadata-first page, not an automatic
publication feed.

The template catalog includes the strategy-card template, the course lab
template, the public review-decisions template, and the public
build-intake worksheet. The standards catalog also links the public
design-guide family and its decision records rather than listing only the
general Agent Systems Design Guide.

The hub includes a curated first-party provider directory for OpenAI, Anthropic,
Google, Microsoft, AWS, Hugging Face, Mistral, xAI, and Meta. It separates
official learning pathways from developer documentation and records a review
date for link maintenance. The directory is a navigation aid, not a claim that
completion of an external course proves learner capability.

Stripe is included as a platform-education example with separate labels for
public documentation, partner-only or gated training, and internal material
that was not publicly discoverable. The last label is intentionally cautious:
absence from public search does not prove employee-only access.

