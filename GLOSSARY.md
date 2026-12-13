# guilherr.me

The personal site of Guilherme Mota.

## Language

**Work**:
Something Guilherme built or wrote and the site exposes: a project or a post.
_Avoid_: portfolio item, case

**Project**:
A GitHub repository shown in the Projects section, or a published paper (kind `paper`), whose URL is the publisher page or its DOI. Its data is a JSON file in `content/projects/` (name, description, URL, kind, optional cover and order); the card shows the kind as a chip, changed through a pull request.
_Avoid_: repo card

**Post**:
A Markdown file in `content/posts/` shown in the blog. It has front-matter (title, date, summary, tags) and a body.
_Avoid_: article, entry

**Post cover**:
The SVG in `public/covers/` that heads a post and its card: flat overlapping shapes drawn by `scripts/render-cover.mjs` from the post's slug, in one of 12 compositions, never the one of the post before it.
_Avoid_: thumbnail, banner

**Diagram**:
A `mermaid` code block in a post, drawn at build time into a picture with the site's colors and font (ADR 0010).

**Draft post**:
A post written by the AI pipeline and opened as a pull request. It becomes a post only when the owner merges it.

**Content**:
Posts and projects together. It is data, checked by schemas at build.

**E2e share**:
The part of the executed test cases that run in a browser: e2e cases over unit and e2e cases, measured by `pnpm check:pyramid`. Its goal is 5%, and `scripts/pyramid.json` holds the limit, which only goes down (ADR 0011).
_Avoid_: browser test ratio, e2e coverage

**Design system**:
The tokens and components approved for the site, kept in the guilherr.me Design System artifact and mirrored in code by `design/system/` (`tokens.json` is the source of the Tailwind theme).
