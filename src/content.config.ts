import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { collectionSchema, noteId } from './utils/note-index';
import { cheatsheetSchema, devlogSchema, entryId, projectSchema } from './utils/content-schemas';

const notes = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/notes',
    generateId: ({ entry }) => noteId(entry),
  }),
  schema: collectionSchema,
});

const devlogs = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/devlogs',
    generateId: ({ entry }) => entryId(entry),
  }),
  schema: devlogSchema,
});

const projects = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/projects',
    generateId: ({ entry }) => entryId(entry),
  }),
  schema: projectSchema,
});

const cheatsheets = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/cheatsheets',
    generateId: ({ entry }) => entryId(entry),
  }),
  schema: cheatsheetSchema,
});

export const collections = { notes, devlogs, projects, cheatsheets };
