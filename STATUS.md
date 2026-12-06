# Project status

The handoff log between work sessions. Read it before starting; update it before finishing.
Newest first in "Log". Keep "Next up" in priority order. Dates are absolute (YYYY-MM-DD).

## Where things stand

- **Live:** https://indecisid.github.io (repo `indecisid/indecisid.github.io`, public). Astro, static, no client JS (except `/admin/`).
- **Built:** home page (placeholder intro), blog index + post pages, Obsidian-flavoured Markdown rendering
  (`src/lib/markdown/obsidian.ts`, 11 tests passing), image metadata check, `npm run doctor` setup check,
  CI that runs checks on PRs and deploys `main` to GitHub Pages.
- **Admin portal live** at https://indecisid.github.io/admin/ and working (Sid tested the full draft → preview → publish flow, 2026-12-06). Code in
  `src/lib/admin/`. Since `d11d65f` (deploy green): draft → preview → publish flow, preview pages at
  `/preview/<slug>/`, finding embedded images in a dropped/picked vault folder. 28 unit tests + an end-to-end run
  in headless Firefox with a fake GitHub (script kept outside the repo; see Log) all pass.
- Everything up to `8c81ccb` is committed and pushed (deploy green). The blog is empty: all test posts deleted.

## Next up

1. Write the home page intro: `src/pages/index.astro` has a `CHECKPOINT (Sid)` comment. Only Sid can write this.
2. New sections, each as its own collection + layout + nav entry: movie reviews, favourite music, timeline
   (professional and personal journey), and more later. The portal edits one section (`SECTION` in
   `src/lib/admin/app.ts`); add a section picker when the second section arrives.
3. Portal nice-to-haves: previewing changes to an already-live post before they go live (today Save on a live
   post updates it directly); uploading several notes at once; an end-to-end test in the repo (needs a browser
   in CI).
4. Write `DESIGN.md`: `base.css` and `BaseLayout.astro` refer to it, but it doesn't exist.
5. Not yet supported in Markdown: Mermaid diagrams, embedding one note in another.

## Decisions (don't re-litigate)

- 2026-12-06: The site is a personal "know me" space for recruiters and strangers alike, not only a blog. Content
  model, layouts and nav must scale to many sections; keep recruiter-facing polish in mind.
- 2026-12-06: The Obsidian-folder publish flow is gone (removed once the portal worked). The portal is the only
  way posts get in, besides editing files in the repo.
- 2026-12-06: Admin portal is Git-based, no server: a static page at `/admin/` that commits through the GitHub API
  with Sid's fine-grained token (stored only in the browser). Custom-built rather than Decap/Sveltia, because
  Obsidian upload and in-browser photo metadata stripping are the core needs.
- 2026-12-06: Every post starts as a draft: Save draft → Preview → Publish. No draft checkbox. Previews are real
  builds at `/preview/<slug>/` (noindex, unlisted, not secret). An in-browser preview isn't possible: the
  Markdown renderer's browser build needs cross-origin isolation headers, which GitHub Pages can't send.
- 2026-12-06: Must be reproducible on any machine: pin tool versions in the repo, prefer CI over the laptop,
  keep `npm run doctor` current, don't assume local paths or tools exist.
- 2026-12-06: Domain is `indecisid.github.io` for now; root redirect set up.
- 2026-12-06: Only the user commits and pushes. Claude never does.
- 2026-12-06: All test posts deleted (Sid's call), including the Markdown showcase post. Rendering is covered
  by `tests/obsidian.test.ts`.
- The repo is public: photos must have no metadata (enforced by `npm run check:images` locally and in CI).

## Open questions

- None right now.

## Log

- **2026-12-06:** Removed the old Obsidian publish flow: `scripts/publish.ts`, `scripts/publish-shortcut.sh`, the
  `publish` npm script, its README section and `.gitignore` entries. The GNOME shortcut was never set up on this
  machine (no custom keybindings), so nothing to remove there. Not committed.
- **2026-12-06** (`8c81ccb`): Deleted test posts `eob`, `obsidian-markdown-test`, `second-post`,
  `this-is-just-a-test-man` (and the test that read the showcase post's images). Blog is empty. Committed as `8c81ccb`; deploy green.
- **2026-12-06:** Draft → preview → publish (`src/pages/preview/`, `src/components/PostArticle.astro`, build commit
  in `<meta name="build">` so the portal knows when a deploy has landed). Portal finds embedded images in a
  dropped vault folder or via "Find in a folder…"; fixed image errors being hidden after upload. Wikilinks between
  posts are now absolute URLs. Verified end-to-end in headless Firefox via WebDriver BiDi (driver lived in the
  session scratchpad; rebuild from this description if needed). Committed by Sid as `d11d65f`; deploy green.
  Note: the portal commits straight to GitHub, so `git pull --rebase` before pushing from the laptop.
- **2026-12-06** (`2314415`): CI deploys failing since `88145a9` because `node --test tests/` doesn't work on Node 24. Changed
  to a glob; added "check on Node 24" rule to `CLAUDE.md`. Committed as `2314415`; deploy green.
- **2026-12-06:** Built the admin portal (`src/pages/admin/`, `src/lib/admin/`, `src/styles/admin.css`,
  `tests/admin.test.ts`), moved `slugify` to `src/lib/slug.ts`, added `links.repo` to `site.ts`, README section.
  Committed by Sid as `5e5971b`. Deploy failed (see entry above).
- **2026-12-06** (`39f6abf`): Marked both test posts `draft: true`. Fixed the Node command in `CLAUDE.md`.
  Added the "user commits, Claude never does" rule.
- **2026-12-06** (`88145a9`): Obsidian Markdown rendering (callouts, wikilinks, embeds, highlights, footnotes, tags,
  math), Markdown styles, tests, `doctor`, image metadata check, CI check job, two test posts, `CLAUDE.md` + this file.
- **2026-12-06** (`0109524`): Domain change and root redirect.
- **2026-12-06** (`e08c67f`): Moved from a React/Vite app to Astro; blog, layouts, Obsidian publish script, deploy workflow.
