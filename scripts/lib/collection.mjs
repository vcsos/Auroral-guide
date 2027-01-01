import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { collectionSchema, createNoteIndex, noteId } from '../../src/utils/note-index.ts';
import {
  cheatsheetSchema,
  devlogSchema,
  entryId,
  projectSchema,
  sortCheatsheets,
  sortDevlogs,
  sortProjects,
} from '../../src/utils/content-schemas.ts';

export const NOTES = 'src/content/notes';
export const DEVLOGS_DIR = 'src/content/devlogs';
export const PROJECTS_DIR = 'src/content/projects';
export const CHEATSHEETS_DIR = 'src/content/cheatsheets';

function markdownFilesUnder(root, relDir) {
  const dir = path.resolve(root, relDir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile() && e.name.endsWith('.md'))
    .map(e => path.relative(root, path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
    .filter(file => !file.split('/').some(part => part.startsWith('.')))
    .sort();
}

export function parseNote(file, raw) {
  const id = noteId(file);
  try {
    const { frontmatter, content } = parseFrontmatter(raw.replace(/^\uFEFF/, ''));
    return { id, file, data: collectionSchema.parse(frontmatter), body: content };
  } catch (error) {
    throw new Error(file + ': ' + error.message, { cause: error });
  }
}

export function noteFiles(root = process.cwd()) {
  return markdownFilesUnder(root, NOTES);
}

export function readNoteIndex(root = process.cwd()) {
  const entries = noteFiles(root)
    .map(file => parseNote(file, fs.readFileSync(path.resolve(root, file), 'utf8')));
  return createNoteIndex(entries);
}

function readGenericCollection(root, relDir, schema, sortFn) {
  const files = markdownFilesUnder(root, relDir);
  const all = [];
  const seen = new Set();
  for (const file of files) {
    const id = entryId(file);
    if (seen.has(id)) throw new Error(`Duplicate ID in ${relDir}: ${id}`);
    seen.add(id);
    const raw = fs.readFileSync(path.resolve(root, file), 'utf8');
    const { frontmatter, content } = parseFrontmatter(raw.replace(/^\uFEFF/, ''));
    all.push({ id, file, data: schema.parse(frontmatter), body: content });
  }
  const items = sortFn(all);
  const drafts = all.filter(item => item.data.draft);
  const byId = new Map(items.map(item => [item.id, item]));
  return { items, drafts, all, byId };
}

export function devlogFiles(root = process.cwd()) {
  return markdownFilesUnder(root, DEVLOGS_DIR);
}

export function readDevlogIndex(root = process.cwd()) {
  return readGenericCollection(root, DEVLOGS_DIR, devlogSchema, sortDevlogs);
}

export function projectFiles(root = process.cwd()) {
  return markdownFilesUnder(root, PROJECTS_DIR);
}

export function readProjectIndex(root = process.cwd()) {
  return readGenericCollection(root, PROJECTS_DIR, projectSchema, sortProjects);
}

export function cheatsheetFiles(root = process.cwd()) {
  return markdownFilesUnder(root, CHEATSHEETS_DIR);
}

export function readCheatsheetIndex(root = process.cwd()) {
  return readGenericCollection(root, CHEATSHEETS_DIR, cheatsheetSchema, sortCheatsheets);
}
