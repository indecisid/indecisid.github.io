# sid's site

Static site built with [Astro](https://astro.build). No client-side JavaScript; pages are plain HTML and CSS.
Deployed to GitHub Pages on every push to `main`.

## Publishing from Obsidian

1. Write a note in `~/notes/site/<section>/`. The folder decides the page. Right now the only section is `blog/`.
2. Press **Ctrl+Alt+P** (from anywhere), or run `npm run publish` in a terminal.

### The shortcut

Ctrl+Alt+P is a GNOME custom shortcut (Settings → Keyboard → Custom Shortcuts → "Publish site") that runs
`scripts/publish-shortcut.sh`, which runs `npm run publish -- --ui`:

1. A notification says it started. Every note in `site/` is processed, not just the open one.
2. The site is built and a local preview opens in your browser at the first new or changed post.
3. A dialog lists what's new, changed and removed. **Publish** commits and pushes. **Cancel** undoes everything.
4. Errors show in a dialog. The full log is in `~/.local/state/site-publish.log`.

Obsidian runs as a Flatpak, so a plugin inside it can't run Node or ImageMagick without opening up its sandbox.
That's why this is a desktop shortcut and not an Obsidian hotkey.

### What publishing does

- turns each note into `src/content/<section>/<slug>/index.md` (slug = file name, lowercased and dashed)
- finds the images the note embeds (`![[photo.jpg]]`, `![[photo.jpg|alt text]]`, `![alt](path)`), copies them,
  caps them at 2400px and **strips all metadata, including GPS**, then checks nothing is left
- builds the site as a check, commits **only** `src/content/`, and pushes

If anything fails (missing image, bad date, metadata that won't strip), nothing in `src/content` changes.

### Note properties

```yaml
---
title: My post # optional: defaults to the file name
date: 2026-11-29 # optional if the note starts with the template line "Sunday | 29 November 2026 | 10:41 AM"
description: one line # optional: used for link previews
tags: [games, life] # optional
slug: custom-url # optional
draft: true # optional: skip it (and unpublish it if it was live)
---
```

Any other properties stay private and are not published. Obsidian comments (`%% ... %%`) are removed.
Links to other notes (`[[note]]`) become plain text for now.

### Mirroring

The `site/` folder is the source of truth. Delete a note (or mark it `draft: true`) and its post is removed on the
next publish. Removing every post in a section needs `--allow-empty`.

### Options

| Command                            | Does                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| `npm run publish -- --dry-run`     | Show what would change. Writes nothing.                                           |
| `npm run publish -- --no-push`     | Write `src/content`, but don't build, commit or push. Preview with `npm run dev`. |
| `SITE_VAULT=/path npm run publish` | Use a vault other than `~/notes`.                                                 |

Needs `magick` (ImageMagick) and `exiftool` installed.

## Working on the site

```sh
npm install
npm run dev       # http://localhost:4321/portfolio-website/
npm run check     # type-check
npm run build     # output in dist/
```

- Shared shell (nav, head, base styles): `src/layouts/BaseLayout.astro`, `src/styles/base.css`
- Blog look: `src/layouts/BlogLayout.astro`
- Nav and links: `src/lib/site.ts`
- Content schema: `src/content.config.ts`

### Adding a section

1. Add a collection in `src/content.config.ts` (copy `blog`).
2. Map its folder in `SECTIONS` in `scripts/publish.ts`.
3. Add a layout and pages under `src/pages/<section>/`, and a nav entry in `src/lib/site.ts`.
