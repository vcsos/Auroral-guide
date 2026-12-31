import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    rawTitle: z.string(),
    shortTitle: z.string(),
    dir: z.enum(['java', 'ai', 'database', 'tools']),
    date: z.string(),
    minutes: z.number().int().positive(),
    intro: z.string(),
    author: z.string().default('Aurora'),
    license: z.boolean().default(false),
    featuredOrder: z.number().int().optional(),
    featuredTitle: z.string().optional(),
    featuredIntro: z.string().optional(),
  }),
});

export const collections = { notes };
