// @ts-check
import { defineConfig } from "astro/config"

// GitHub Pages serves the repo named indecisid.github.io at the root of
// https://indecisid.github.io/. With a custom domain later, change `site` to it.
export default defineConfig({
  site: "https://indecisid.github.io",
  trailingSlash: "always",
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
