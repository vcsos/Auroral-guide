import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { collectionSchema, createNoteIndex, noteId } from '../../src/utils/note-index.ts';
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
  sortChangelog,
  sortCheatsheets,
  sortDevlogs,
  sortGlossary,
  sortOpensource,
  sortPages,
  sortPicks,
  sortProjects,
} from '../../src/utils/content-schemas.ts';

export const NOTES = 'src/content/notes';
export const DEVLOGS_DIR = 'src/content/devlogs';
export const PROJECTS_DIR = 'src/content/projects';
export const CHEATSHEETS_DIR = 'src/content/cheatsheets';
export const GLOSSARY_DIR = 'src/content/glossary';
export const CHANGELOG_DIR = 'src/content/changelog';
export const PICKS_DIR = 'src/content/picks';
export const OPENSOURCE_DIR = 'src/content/opensource';
export const PAGES_DIR = 'src/content/pages';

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

export function devlogFiles(root = process.cwd()) { return markdownFilesUnder(root, DEVLOGS_DIR); }
export function readDevlogIndex(root = process.cwd()) { return readGenericCollection(root, DEVLOGS_DIR, devlogSchema, sortDevlogs); }

export function projectFiles(root = process.cwd()) { return markdownFilesUnder(root, PROJECTS_DIR); }
export function readProjectIndex(root = process.cwd()) { return readGenericCollection(root, PROJECTS_DIR, projectSchema, sortProjects); }

export function cheatsheetFiles(root = process.cwd()) { return markdownFilesUnder(root, CHEATSHEETS_DIR); }
export function readCheatsheetIndex(root = process.cwd()) { return readGenericCollection(root, CHEATSHEETS_DIR, cheatsheetSchema, sortCheatsheets); }

export function glossaryFiles(root = process.cwd()) { return markdownFilesUnder(root, GLOSSARY_DIR); }
export function readGlossaryIndex(root = process.cwd()) { return readGenericCollection(root, GLOSSARY_DIR, glossarySchema, sortGlossary); }

export function changelogFiles(root = process.cwd()) { return markdownFilesUnder(root, CHANGELOG_DIR); }
export function readChangelogIndex(root = process.cwd()) { return readGenericCollection(root, CHANGELOG_DIR, changelogSchema, sortChangelog); }

export function pickFiles(root = process.cwd()) { return markdownFilesUnder(root, PICKS_DIR); }
export function readPickIndex(root = process.cwd()) { return readGenericCollection(root, PICKS_DIR, pickSchema, sortPicks); }

export function opensourceFiles(root = process.cwd()) { return markdownFilesUnder(root, OPENSOURCE_DIR); }
export function readOpensourceIndex(root = process.cwd()) { return readGenericCollection(root, OPENSOURCE_DIR, opensourceSchema, sortOpensource); }

export function pageFiles(root = process.cwd()) { return markdownFilesUnder(root, PAGES_DIR); }
export function readPageIndex(root = process.cwd()) { return readGenericCollection(root, PAGES_DIR, pageSchema, sortPages); }

export const COLLECTION_REGISTRY = {
  note: { dir: NOTES, label: '技术笔记', schema: null, read: readNoteIndex },
  devlog: { dir: DEVLOGS_DIR, label: '开发短记', schema: devlogSchema, read: readDevlogIndex },
  cheatsheet: { dir: CHEATSHEETS_DIR, label: '速查手册', schema: cheatsheetSchema, read: readCheatsheetIndex },
  project: { dir: PROJECTS_DIR, label: '实战项目', schema: projectSchema, read: readProjectIndex },
  glossary: { dir: GLOSSARY_DIR, label: '技术词典', schema: glossarySchema, read: readGlossaryIndex },
  changelog: { dir: CHANGELOG_DIR, label: '更新记录', schema: changelogSchema, read: readChangelogIndex },
  pick: { dir: PICKS_DIR, label: '精选推荐', schema: pickSchema, read: readPickIndex },
  opensource: { dir: OPENSOURCE_DIR, label: '开源项目', schema: opensourceSchema, read: readOpensourceIndex },
  page: { dir: PAGES_DIR, label: '站点单页', schema: pageSchema, read: readPageIndex },
};

export function readCollectionEntries(type, root = process.cwd()) {
  const cfg = COLLECTION_REGISTRY[type];
  if (!cfg) {
    throw new Error('不支持的内容类型：' + type + '（可选 ' + Object.keys(COLLECTION_REGISTRY).join(' | ') + '）');
  }
  const index = cfg.read(root);
  const published = type === 'note' ? index.notes : index.items;
  return { ...cfg, type, published, drafts: index.drafts };
}

export function readImageIndex(root = process.cwd()) {
  const collections = Object.keys(COLLECTION_REGISTRY).map(type => readCollectionEntries(type, root));
  return { notes: collections.flatMap(c => c.published), drafts: collections.flatMap(c => c.drafts) };
}

export function readAllPublishedFiles(root = process.cwd()) {
  const files = [];
  for (const type of Object.keys(COLLECTION_REGISTRY)) {
    const { published } = readCollectionEntries(type, root);
    for (const item of published) files.push(item.file);
  }
  return files.sort();
}
