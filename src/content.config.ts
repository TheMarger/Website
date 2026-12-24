import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projectDocs = defineCollection({
    loader: glob({
        base: "./src/content/projects",
        pattern: "*.md"
    }),

    schema: z.object({
        title: z.string().optional(),
        showContents: z.boolean().default(false)
    })
});

const courseDocs = defineCollection({
    loader: glob({
        base: "./src/content/courses",
        pattern: "**/*.md"
    }),

    schema: z.object({
        title: z.string(),
        course: z.string(),
        order: z.number().int().nonnegative()
    })
});

export const collections = {
    projectDocs,
    courseDocs
};