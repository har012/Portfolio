import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
export const collections = {
  projects: defineCollection({
    loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
    schema: z.object({
      title: z.string(),
      subtitle: z.string(),
      category: z.string(),
      role: z.string(),
      question: z.string(),
      description: z.string(),
      order: z.number(),
    }),
  }),
};
