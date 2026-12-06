// @ts-check
import { satteri } from "@astrojs/markdown-satteri"
import { defineConfig } from "astro/config"
import { obsidian } from "./src/lib/markdown/obsidian.ts"

// GitHub Pages serves the repo named indecisid.github.io at the root of
// https://indecisid.github.io/. With a custom domain later, change `site` to it.
export default defineConfig({
  site: "https://indecisid.github.io",
  trailingSlash: "always",
  markdown: {
    // Posts may be written in Obsidian: see src/lib/markdown/obsidian.ts.
    processor: satteri({
      features: { math: true },
      mdastPlugins: [obsidian],
    }),
    // Both themes are emitted; base.css picks one with prefers-color-scheme.
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
    },
  },
  image: {
    // Images in posts get several sizes (srcset), so phones download small files.
    layout: "constrained",
    responsiveStyles: true,
  },
  build: {
    // Small CSS goes straight into each page: one less request, faster first paint.
    inlineStylesheets: "auto",
  },
})
