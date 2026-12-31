import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { collectionSchema, noteId } from './utils/note-index';

const notes = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/notes',
    generateId: ({ entry }) => noteId(entry),
  }),
  schema: collectionSchema,
});

export const collections = { notes };
