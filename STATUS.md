# Project status

The handoff log between work sessions. Read it before starting; update it before finishing.
Newest first in "Log". Keep "Next up" in priority order. Dates are absolute (YYYY-MM-DD).

## Where things stand

- **Live:** https://indecisid.github.io (repo `indecisid/indecisid.github.io`, public). Astro, static, no client JS.
- **Built:** home page (placeholder intro), blog index + post pages, Obsidian-flavoured Markdown rendering
  (`src/lib/markdown/obsidian.ts`, 11 tests passing), image metadata check, `npm run doctor` setup check,
  CI that runs checks on PRs and deploys `main` to GitHub Pages.
- Everything up to `88145a9` is committed and pushed. Uncommitted: test posts marked `draft: true`, CLAUDE.md fixes.

## Next up

1. Write the home page intro: `src/pages/index.astro` has a `CHECKPOINT (Sid)` comment. Only Sid can write this.
2. Decide how the admin portal works (Git-based CMS vs. a real backend), then build it: upload Obsidian Markdown,
   convert to posts, create/edit/delete posts.
3. Once the portal works, delete the Obsidian publish flow: `scripts/publish.ts`, `scripts/publish-shortcut.sh`,
   the Ctrl+Alt+P GNOME shortcut, the `publish` npm script and its README section.
4. New sections, each as its own collection + layout + nav entry: movie reviews, favourite music, timeline
   (professional and personal journey), and more later.
5. Write `DESIGN.md`: `base.css`, `BaseLayout.astro` and `publish.ts` refer to it, but it doesn't exist.
6. Not yet supported in Markdown: Mermaid diagrams, embedding one note in another.

## Decisions (don't re-litigate)

- 2026-12-06: The site is a personal "know me" space for recruiters and strangers alike, not only a blog. Content
  model, layouts and nav must scale to many sections; keep recruiter-facing polish in mind.
- 2026-12-06: Drop the Obsidian-folder publish flow once the admin portal works.
- 2026-12-06: Must be reproducible on any machine: pin tool versions in the repo, prefer CI over the laptop,
  keep `npm run doctor` current, don't assume local paths or tools exist.
- 2026-12-06: Domain is `indecisid.github.io` for now; root redirect set up.
- 2026-12-06: Only the user commits and pushes. Claude never does.
- 2026-12-06: The test posts `obsidian-markdown-test` and `second-post` stay in the repo as `draft: true`
  (hidden from the site; useful for checking Markdown rendering).
- The repo is public: photos must have no metadata (enforced by `npm run check:images` locally and in CI).

## Open questions

- Admin portal: Git-based CMS (e.g. commits via GitHub API, no server) or a real backend?

## Log

- **2026-12-06:** Marked both test posts `draft: true`. Fixed the Node command in `CLAUDE.md`.
- **2026-12-06:** Added the "user commits, Claude never does" rule to `CLAUDE.md`.
- **2026-12-06** (`88145a9`): Obsidian Markdown rendering (callouts, wikilinks, embeds, highlights, footnotes, tags,
  math), Markdown styles, tests, `doctor`, image metadata check, CI check job, two test posts, `CLAUDE.md` + this file.
- **2026-12-06** (`0109524`): Domain change and root redirect.
- **2026-12-06** (`e08c67f`): Moved from a React/Vite app to Astro; blog, layouts, Obsidian publish script, deploy workflow.
