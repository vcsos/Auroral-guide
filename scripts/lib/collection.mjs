import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { collectionSchema, createNoteIndex, noteId } from '../../src/utils/note-index.ts';

export const NOTES = 'src/content/notes';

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
  const dir = path.resolve(root, NOTES);
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile() && e.name.endsWith('.md'))
    .map(e => path.relative(root, path.join(e.parentPath, e.name)).replaceAll('\\', '/'))
    .filter(file => !file.split('/').some(part => part.startsWith('.')))
    .sort();
}

export function readNoteIndex(root = process.cwd()) {
  const entries = noteFiles(root)
    .map(file => parseNote(file, fs.readFileSync(path.resolve(root, file), 'utf8')));
  return createNoteIndex(entries);
}
