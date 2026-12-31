import { getCollection } from 'astro:content';
import { createNoteIndex } from './note-index';

// This opt-in preview is never enabled for a static build.
export const previewDrafts = import.meta.env.DEV && process.env.AURORA_DRAFTS === '1';

export async function getNoteIndex() {
  return createNoteIndex(await getCollection('notes'));
}
