# Project status

The handoff log between work sessions. Read it before starting; update it before finishing.
Newest first in "Log". Keep "Next up" in priority order. Dates are absolute (YYYY-MM-DD).

## Where things stand

- **Live:** https://indecisid.github.io (repo `indecisid/indecisid.github.io`, public). Astro, static, no client JS.
- **Built:** home page (placeholder intro), blog index + post pages, Obsidian-flavoured Markdown rendering
  (`src/lib/markdown/obsidian.ts`, 11 tests passing), image metadata check, `npm run doctor` setup check,
  CI that runs checks on PRs and deploys `main` to GitHub Pages.
- **Uncommitted on `main` (as of 2026-12-06):** the Markdown pipeline, `markdown.css`, tests, doctor, image check,
  `.nvmrc`/`.npmrc`, CI check job, README updates, and two test posts. All checks pass. Needs a commit.

## Next up

1. Commit the uncommitted work above (decide first whether the two test posts ship; see open questions).
2. Write the home page intro: `src/pages/index.astro` has a `CHECKPOINT (Sid)` comment. Only Sid can write this.
3. Decide how the admin portal works (Git-based CMS vs. a real backend), then build it: upload Obsidian Markdown,
   convert to posts, create/edit/delete posts.
4. Once the portal works, delete the Obsidian publish flow: `scripts/publish.ts`, `scripts/publish-shortcut.sh`,
   the Ctrl+Alt+P GNOME shortcut, the `publish` npm script and its README section.
5. New sections, each as its own collection + layout + nav entry: movie reviews, favourite music, timeline
   (professional and personal journey), and more later.
6. Write `DESIGN.md`: `base.css`, `BaseLayout.astro` and `publish.ts` refer to it, but it doesn't exist.
7. Not yet supported in Markdown: Mermaid diagrams, embedding one note in another.

## Decisions (don't re-litigate)

- 2026-12-06: The site is a personal "know me" space for recruiters and strangers alike, not only a blog. Content
  model, layouts and nav must scale to many sections; keep recruiter-facing polish in mind.
- 2026-12-06: Drop the Obsidian-folder publish flow once the admin portal works.
- 2026-12-06: Must be reproducible on any machine: pin tool versions in the repo, prefer CI over the laptop,
  keep `npm run doctor` current, don't assume local paths or tools exist.
- 2026-12-06: Domain is `indecisid.github.io` for now; root redirect set up.
- The repo is public: photos must have no metadata (enforced by `npm run check:images` locally and in CI).

## Open questions

- Admin portal: Git-based CMS (e.g. commits via GitHub API, no server) or a real backend?
- Should `obsidian-markdown-test` and `second-post` be published, kept as drafts, or moved to test fixtures?

## Log

- **2026-12-06:** Added `CLAUDE.md` + this file so every session starts with full context.
- **2026-12-06:** Obsidian Markdown rendering (callouts, wikilinks, embeds, highlights, footnotes, tags, math),
  Markdown styles, tests, `doctor`, image metadata check, CI check job. Not yet committed.
- **2026-12-06** (`0109524`): Domain change and root redirect.
- **2026-12-06** (`e08c67f`): Moved from a React/Vite app to Astro; blog, layouts, Obsidian publish script, deploy workflow.
