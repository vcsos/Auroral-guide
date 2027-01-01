import { z } from 'zod';

const dateField = z.preprocess(value => value instanceof Date ? value.toISOString().slice(0, 10) : value, z.string().date());

export const DIFFICULTY_LABELS = {
  beginner: '入门',
  intermediate: '进阶',
  advanced: '深入',
} as const;

export type DifficultyLevel = keyof typeof DIFFICULTY_LABELS;

// Shared by the Astro collection, search, fonts and the Obsidian importer.
export const noteSchema = z.object({
  title: z.string().trim().min(1),
  rawTitle: z.string(),
  shortTitle: z.string().trim().min(1),
  dir: z.enum(['java', 'ai', 'database', 'tools']),
  date: dateField,
  updated: dateField.optional(),
  env: z.string().trim().min(1).optional(),
  minutes: z.number().int().positive(),
  intro: z.string(),
  author: z.string().default('Aurora'),
  license: z.boolean().default(false),
  draft: z.boolean().default(false),
  featuredOrder: z.number().int().positive().optional(),
  featuredTitle: z.string().optional(),
  featuredIntro: z.string().optional(),
  tags: z.array(z.string().trim().min(1)).default([]),
  series: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  seriesOrder: z.number().int().positive().optional(),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
}).refine(data => !data.updated || data.updated >= data.date, {
  path: ['updated'], message: '修订日期不能早于发布日期',
}).refine(data => data.seriesOrder === undefined || Boolean(data.series), {
  path: ['seriesOrder'], message: '设置 seriesOrder 时必须同时指定 series',
});

export type NoteData = z.infer<typeof noteSchema>;

// Let unfinished drafts omit presentation fields. Publishing always uses the strict schema.
export const collectionSchema = z.preprocess(value => {
  if (value && typeof value === 'object' && 'draft' in value && value.draft === true) {
    return {
      title: '草稿', rawTitle: '', shortTitle: '草稿', dir: 'tools', date: '1970-01-01',
      minutes: 1, intro: '', ...value,
    };
  }
  return value;
}, noteSchema);

export function noteId(file: string): string {
  const id = file.split(/[\\/]/).pop()!.replace(/\.md$/, '');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id === 'category') {
    throw new Error('Invalid note ID in ' + file + ' (expected lower-case kebab-case)');
  }
  return id;
}

export function createNoteIndex<T extends { id: string; data: NoteData }>(entries: T[]) {
  const seen = new Set<string>();
  for (const { id } of entries) {
    if (seen.has(id)) throw new Error('Duplicate note ID: ' + id);
    seen.add(id);
  }
  const byDate = (a: T, b: T) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id, 'en');
  const notes = entries.filter(n => !n.data.draft).sort(byDate);
  const drafts = entries.filter(n => n.data.draft).sort(byDate);
  const featured = notes.filter(n => n.data.featuredOrder !== undefined)
    .sort((a, b) => a.data.featuredOrder! - b.data.featuredOrder! || byDate(a, b));
  const byId = new Map(notes.map(n => [n.id, n]));
  function canLink(href: string) {
    const match = /^\/notes\/([^/#?]+)(?:[/?#]|$)/.exec(href);
    return !match || match[1] === 'category' || byId.has(match[1]);
  }
  const latestRevision = notes.filter(n => n.data.updated)
    .sort((a, b) => b.data.updated!.localeCompare(a.data.updated!) || byDate(a, b))[0];
  return { notes, drafts, byId, featured, latestRevision, canLink };
}
