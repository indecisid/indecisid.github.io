// @ts-check
import { defineConfig } from "astro/config"

// GitHub Pages serves this repo at https://sidd233.github.io/portfolio-website/.
// When a custom domain is added, change `site` to it and delete `base`.
export default defineConfig({
  site: "https://sidd233.github.io",
  base: "/portfolio-website",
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
