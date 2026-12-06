# sid's site

Static site built with [Astro](https://astro.build). No client-side JavaScript; pages are plain HTML and CSS.
Deployed to GitHub Pages on every push to `main`.

## Admin portal

Write, upload and manage posts from any browser at **https://indecisid.github.io/admin/**. No server: the page
talks to GitHub directly, and every save is one commit on `main`, which deploys like any other push.

**Sign in** with a GitHub fine-grained personal access token
([make one](https://github.com/settings/personal-access-tokens/new)):

- Repository access: **Only select repositories** → `indecisid.github.io`
- Permissions: **Contents: Read and write** (Metadata: read-only is added automatically)
- Expiry: your call; when it expires, make a new one and sign in again

The token stays in your browser (only sent to GitHub). Tick "remember on this device" to skip signing in next time.

**How posts go live: draft → preview → publish**

1. **New post** or **Upload from Obsidian**: every post starts as a draft. **Save draft** commits it; it's not on
   the site.
2. **Preview** saves any changes, waits for the deploy (usually 1–2 minutes), then links to
   `/preview/<post>/`: the post exactly as it will look when published.
3. **Publish** makes it live at `/blog/<post>/`. If you haven't previewed the latest version, it asks first.

A live post has **Save** (updates the live post straight away) and **Unpublish** (back to a draft).
**Delete** removes a post and its images.

Preview pages aren't linked anywhere and are hidden from search engines, but they aren't secret: anyone with the
link can open one, and drafts are in the public repo anyway. Don't put anything in a draft you wouldn't publish.

**Uploading from Obsidian**

- Drop a note (`.md`) together with its photos, **or together with your vault folder** (or its `assets`
  folder): the portal finds the photos the note embeds and reads nothing else. Clicking the box picks files only.
- If a photo is still missing, the editor says which, with **Find in a folder…** to pick your vault.
- It keeps the public properties (title, date, description, tags, slug), drops the rest, removes
  `%% comments %%`, reads the date from your header line, and renames photos to clean names.
- **Photos** are resized to at most 2400px and re-encoded in the browser, which drops all metadata (including
  GPS), then checked byte by byte before upload. CI checks again before deploying. HEIC only works from Safari.

If the site changed since you opened the page (a push from your laptop, say), saving refuses and asks you to reload,
so nothing is overwritten. The "deploys" link shows the deploy run for each save.

The code is in `src/lib/admin/` (`app.ts` the UI, `convert.ts` the note conversion, `images.ts` the photo
cleaning, `github.ts` the commits) and `src/pages/admin/index.astro`. Previews: `src/pages/preview/`.

## Working on the site

Needs Node 24 or newer (the version is in `.nvmrc`; with nvm, run `nvm use`).

```sh
npm ci            # install exactly what package-lock.json says
npm run doctor    # is this machine set up right? says how to fix anything that isn't
npm run dev       # http://localhost:4321/
npm test          # Markdown rendering tests
npm run check     # type-check
npm run build     # output in dist/
```

Every push to `main` runs the same checks on GitHub (`.github/workflows/deploy.yml`) before deploying:
image metadata, tests, type-check. A failing check means nothing is deployed.

- Shared shell (nav, head, base styles): `src/layouts/BaseLayout.astro`, `src/styles/base.css`
- Styles for anything written in Markdown: `src/styles/markdown.css`
- Blog look: `src/layouts/BlogLayout.astro`
- Nav and links: `src/lib/site.ts`
- Content schema: `src/content.config.ts`

### Writing posts

A post is `src/content/<section>/<slug>/index.md`, with its images in the same folder. Posts can use Obsidian
syntax; it is rendered at build time by `src/lib/markdown/obsidian.ts`:

| Write                              | Get                                                       |
| ---------------------------------- | --------------------------------------------------------- |
| `%% note to self %%`               | removed, even across paragraphs                           |
| `==text==`                         | highlighted                                               |
| `[[Post Title]]`, `[[Post\|text]]` | a link if that post is published, plain text if not       |
| `![[photo.jpg\|alt text]]`         | the image from the post's folder (`\|300` sets a width)   |
| `> [!note] Title`                  | a callout; `[!tip]-` starts folded, `[!tip]+` starts open |
| `text^[a note]`                    | a footnote                                                |
| `#tag`                             | a styled tag                                              |
| `$x^2$`, `$$...$$`                 | math (MathML: no extra CSS, fonts or JavaScript)          |

Not supported yet: Mermaid diagrams (shown as code) and embedding one note in another (shown as its name).

**Photos must have no metadata.** The repo is public, and a photo's EXIF can include where it was taken.
`npm run check:images` fails if any image still has EXIF, GPS, XMP or IPTC data, and the deploy runs it too.

### Adding a section

1. Add a collection in `src/content.config.ts` (copy `blog`).
2. In the admin portal, `SECTION` in `src/lib/admin/app.ts` (it edits one section for now).
3. Add a layout and pages under `src/pages/<section>/`, and a nav entry in `src/lib/site.ts`.
