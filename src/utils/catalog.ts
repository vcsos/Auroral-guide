import { getCollection } from 'astro:content';
import { createNoteIndex } from './note-index';
import {
  sortChangelog,
  sortCheatsheets,
  sortDevlogs,
  sortGlossary,
  sortOpensource,
  sortPages,
  sortPicks,
  sortProjects,
} from './content-schemas';

// This opt-in preview is never enabled for a static build.
export const previewDrafts = import.meta.env.DEV && process.env.AURORA_DRAFTS === '1';

export async function getNoteIndex() {
  return createNoteIndex(await getCollection('notes'));
}

export async function getDevlogIndex() {
  const all = await getCollection('devlogs');
  const items = sortDevlogs(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}

export async function getProjectIndex() {
  const all = await getCollection('projects');
  const items = sortProjects(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}

export async function getCheatsheetIndex() {
  const all = await getCollection('cheatsheets');
  const items = sortCheatsheets(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}

export async function getGlossaryIndex() {
  const all = await getCollection('glossary');
  const items = sortGlossary(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}

export async function getChangelogIndex() {
  const all = await getCollection('changelog');
  const items = sortChangelog(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}

export async function getPickIndex() {
  const all = await getCollection('picks');
  const items = sortPicks(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}

export async function getOpensourceIndex() {
  const all = await getCollection('opensource');
  const items = sortOpensource(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}

export async function getPageIndex() {
  const all = await getCollection('pages');
  const items = sortPages(all);
  const drafts = all.filter(item => item.data.draft);
  return { items, drafts, byId: new Map(items.map(i => [i.id, i])) };
}
