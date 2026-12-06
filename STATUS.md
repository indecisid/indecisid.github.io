# Project status

The handoff log between work sessions. Read it before starting; update it before finishing.
Newest first in "Log". Keep "Next up" in priority order. Dates are absolute (YYYY-MM-DD).

## Where things stand

- **Live:** https://indecisid.github.io (repo `indecisid/indecisid.github.io`, public). Astro, static, no client JS.
- **Built:** home page (placeholder intro), blog index + post pages, Obsidian-flavoured Markdown rendering
  (`src/lib/markdown/obsidian.ts`, 11 tests passing), image metadata check, `npm run doctor` setup check,
  CI that runs checks on PRs and deploys `main` to GitHub Pages.
- **Deploys were failing** since `88145a9`: `npm test` passed a folder, which Node 24 (CI) can't run. Fixed in
  `package.json` (uncommitted); verified on Node 24. Until it's pushed, the live site is from before 2026-12-06.
- **Admin portal committed (`5e5971b`), not yet tried for real** (2026-12-06): `/admin/`, code in `src/lib/admin/`.
  Sign in with a fine-grained GitHub token; upload Obsidian notes, create/edit/delete posts, photos cleaned in
  the browser. 27 tests pass (conversion, metadata detection, commits against a fake GitHub); photo cleaning
  verified in headless Firefox. Never exercised against the real repo: the first real save is Sid's.
- Everything up to `39f6abf` is committed and pushed. The blog has no published posts yet (test posts are drafts).

## Next up

1. Sid: push the test-command fix and check the deploy goes green. Then make a token (README → Admin portal), and try it for real: one new post, one
   Obsidian upload with a photo, one edit, one delete. Fix whatever breaks.
2. Once that works, delete the Obsidian publish flow: `scripts/publish.ts`, `scripts/publish-shortcut.sh`,
   the Ctrl+Alt+P GNOME shortcut, the `publish` npm script and its README section. Until then, don't use both:
   publish.ts deletes posts that aren't notes in `~/notes/site`, including portal posts.
3. Write the home page intro: `src/pages/index.astro` has a `CHECKPOINT (Sid)` comment. Only Sid can write this.
4. New sections, each as its own collection + layout + nav entry: movie reviews, favourite music, timeline
   (professional and personal journey), and more later. The portal edits one section (`SECTION` in
   `src/lib/admin/app.ts`); add a section picker when the second section arrives.
5. Portal nice-to-haves: preview before saving (rendering is build-time only now), uploading several notes at once.
6. Write `DESIGN.md`: `base.css`, `BaseLayout.astro` and `publish.ts` refer to it, but it doesn't exist.
7. Not yet supported in Markdown: Mermaid diagrams, embedding one note in another.

## Decisions (don't re-litigate)

- 2026-12-06: The site is a personal "know me" space for recruiters and strangers alike, not only a blog. Content
  model, layouts and nav must scale to many sections; keep recruiter-facing polish in mind.
- 2026-12-06: Drop the Obsidian-folder publish flow once the admin portal works.
- 2026-12-06: Admin portal is Git-based, no server: a static page at `/admin/` that commits through the GitHub API
  with Sid's fine-grained token (stored only in the browser). Custom-built rather than Decap/Sveltia, because
  Obsidian upload and in-browser photo metadata stripping are the core needs.
- 2026-12-06: Must be reproducible on any machine: pin tool versions in the repo, prefer CI over the laptop,
  keep `npm run doctor` current, don't assume local paths or tools exist.
- 2026-12-06: Domain is `indecisid.github.io` for now; root redirect set up.
- 2026-12-06: Only the user commits and pushes. Claude never does.
- 2026-12-06: The test posts `obsidian-markdown-test` and `second-post` stay in the repo as `draft: true`
  (hidden from the site; useful for checking Markdown rendering).
- The repo is public: photos must have no metadata (enforced by `npm run check:images` locally and in CI).

## Open questions

- None right now.

## Log

- **2026-12-06:** CI deploys failing since `88145a9` because `node --test tests/` doesn't work on Node 24. Changed
  to a glob; added "check on Node 24" rule to `CLAUDE.md`. Not committed.
- **2026-12-06:** Built the admin portal (`src/pages/admin/`, `src/lib/admin/`, `src/styles/admin.css`,
  `tests/admin.test.ts`), moved `slugify` to `src/lib/slug.ts`, added `links.repo` to `site.ts`, README section.
  Committed by Sid as `5e5971b`. Deploy failed (see entry above).
- **2026-12-06** (`39f6abf`): Marked both test posts `draft: true`. Fixed the Node command in `CLAUDE.md`.
  Added the "user commits, Claude never does" rule.
- **2026-12-06** (`88145a9`): Obsidian Markdown rendering (callouts, wikilinks, embeds, highlights, footnotes, tags,
  math), Markdown styles, tests, `doctor`, image metadata check, CI check job, two test posts, `CLAUDE.md` + this file.
- **2026-12-06** (`0109524`): Domain change and root redirect.
- **2026-12-06** (`e08c67f`): Moved from a React/Vite app to Astro; blog, layouts, Obsidian publish script, deploy workflow.
