import { getCollection } from 'astro:content';
import { createNoteIndex } from './note-index';
import { sortCheatsheets, sortDevlogs, sortProjects } from './content-schemas';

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
