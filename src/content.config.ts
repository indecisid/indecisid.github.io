import { defineCollection } from "astro:content"
import { glob } from "astro/loaders"
import { z } from "astro/zod"

// Each section is one collection. Notes land here through `npm run publish`:
//   ~/notes/site/blog/my-post.md  ->  src/content/blog/my-post/index.md
// Add the next section (adventures, games, ...) the same way, and map its
// folder in scripts/publish.ts.

const blog = defineCollection({
  loader: glob({
    pattern: "*/index.md",
    base: "./src/content/blog",
    // The post's folder name is its URL slug.
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
    draft: z.boolean().default(false),
  }),
})

export const collections = { blog }
