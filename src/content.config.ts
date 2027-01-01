import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { collectionSchema, noteId } from './utils/note-index';
import {
  changelogSchema,
  cheatsheetSchema,
  devlogSchema,
  entryId,
  glossarySchema,
  opensourceSchema,
  pageSchema,
  pickSchema,
  projectSchema,
} from './utils/content-schemas';

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes', generateId: ({ entry }) => noteId(entry) }),
  schema: collectionSchema,
});

const devlogs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/devlogs', generateId: ({ entry }) => entryId(entry) }),
  schema: devlogSchema,
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects', generateId: ({ entry }) => entryId(entry) }),
  schema: projectSchema,
});

const cheatsheets = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/cheatsheets', generateId: ({ entry }) => entryId(entry) }),
  schema: cheatsheetSchema,
});

const glossary = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/glossary', generateId: ({ entry }) => entryId(entry) }),
  schema: glossarySchema,
});

const changelog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/changelog', generateId: ({ entry }) => entryId(entry) }),
  schema: changelogSchema,
});

const picks = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/picks', generateId: ({ entry }) => entryId(entry) }),
  schema: pickSchema,
});

const opensource = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/opensource', generateId: ({ entry }) => entryId(entry) }),
  schema: opensourceSchema,
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages', generateId: ({ entry }) => entryId(entry) }),
  schema: pageSchema,
});

export const collections = {
  notes,
  devlogs,
  projects,
  cheatsheets,
  glossary,
  changelog,
  picks,
  opensource,
  pages,
};
