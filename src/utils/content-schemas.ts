import { z } from 'zod';

const dateField = z.preprocess(value => (value instanceof Date ? value.toISOString().slice(0, 10) : value), z.string().date());

export const devlogSchema = z.object({
  title: z.string().trim().min(1),
  date: dateField,
  tag: z.string().trim().min(1).default('工程记录'),
  tags: z.array(z.string().trim().min(1)).default([]),
  source: z.string().trim().default('TIL 每日记录'),
  issue: z.string().default(''),
  fix: z.string().default(''),
  link: z.string().trim().optional(),
  label: z.string().trim().optional(),
  related: z.array(z.string().trim().min(1)).default([]),
  draft: z.boolean().default(false),
});

export type DevlogData = z.infer<typeof devlogSchema>;

export const projectSchema = z.object({
  title: z.string().trim().min(1),
  type: z.string().trim().min(1),
  stack: z.string().trim().min(1),
  question: z.string().trim().min(1),
  posts: z.array(z.string().trim().min(1)).default([]),
  intro: z.string().trim().min(1),
  steps: z.array(z.string().trim().min(1)).default([]),
  detail: z.string().trim().min(1),
  footStack: z.string().trim().min(1),
  order: z.number().int().positive().default(99),
  demo: z.enum(['interview', 'auth', 'none']).default('none'),
  draft: z.boolean().default(false),
});

export type ProjectData = z.infer<typeof projectSchema>;

export const cheatsheetSchema = z.object({
  title: z.string().trim().min(1),
  shortTitle: z.string().trim().min(1),
  dir: z.enum(['java', 'ai', 'database', 'tools']),
  date: dateField,
  updated: dateField.optional(),
  intro: z.string().trim().min(1),
  tags: z.array(z.string().trim().min(1)).default([]),
  related: z.array(z.string().trim().min(1)).default([]),
  draft: z.boolean().default(false),
}).refine(data => !data.updated || data.updated >= data.date, {
  path: ['updated'],
  message: '修订日期不能早于发布日期',
});

export type CheatsheetData = z.infer<typeof cheatsheetSchema>;

export function entryId(file: string): string {
  const id = file.split(/[\\/]/).pop()!.replace(/\.md$/, '');
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new Error('Invalid content ID in ' + file + ' (expected lower-case kebab-case)');
  }
  return id;
}

export function sortDevlogs<T extends { id: string; data: DevlogData }>(items: T[]): T[] {
  return [...items]
    .filter(item => !item.data.draft)
    .sort((a, b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id, 'en'));
}

export function sortProjects<T extends { id: string; data: ProjectData }>(items: T[]): T[] {
  return [...items]
    .filter(item => !item.data.draft)
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id, 'en'));
}

export function sortCheatsheets<T extends { id: string; data: CheatsheetData }>(items: T[]): T[] {
  return [...items]
    .filter(item => !item.data.draft)
    .sort((a, b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id, 'en'));
}
