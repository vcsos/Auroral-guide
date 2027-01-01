import { safeLink } from './content-policy.ts';
import { z } from 'zod';

const linkField = z.string().trim().refine(value => !value || safeLink(value), '不支持的链接地址');
const dateField = z.preprocess(value => (value instanceof Date ? value.toISOString().slice(0, 10) : value), z.iso.date());
const shelfEnum = z.enum(['java', 'ai', 'database', 'tools']);

export const devlogSchema = z.object({
  title: z.string().trim().min(1),
  date: dateField,
  tag: z.string().trim().min(1).default('工程记录'),
  tags: z.array(z.string().trim().min(1)).default([]),
  source: z.string().trim().default('TIL 每日记录'),
  issue: z.string().default(''),
  fix: z.string().default(''),
  link: linkField.optional(),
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
  dir: shelfEnum,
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

export const glossarySchema = z.object({
  term: z.string().trim().min(1),
  fullName: z.string().trim().optional(),
  category: shelfEnum,
  summary: z.string().trim().min(1),
  intuition: z.string().trim().min(1),
  noteHref: linkField.optional(),
  noteLabel: z.string().trim().optional(),
  order: z.number().int().positive().default(99),
  draft: z.boolean().default(false),
});

export type GlossaryData = z.infer<typeof glossarySchema>;

export const changelogSchema = z.object({
  version: z.string().trim().min(1),
  date: dateField,
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  highlights: z.array(z.string().trim().min(1)).default([]),
  link: linkField.optional(),
  label: z.string().trim().optional(),
  order: z.number().int().positive().default(99),
  draft: z.boolean().default(false),
});

export type ChangelogData = z.infer<typeof changelogSchema>;

const pickGuideSchema = z.object({
  lead: z.string().trim().min(1),
  steps: z.array(z.object({
    title: z.string().trim().min(1),
    body: z.string().trim().min(1),
  })).default([]),
  tips: z.string().trim().min(1),
  related: z.array(z.string().trim().min(1)).default([]),
  project: z.string().trim().min(1).optional(),
  repo: z.string().trim().min(1).optional(),
});

export const pickSchema = z.object({
  name: z.string().trim().min(1),
  subtitle: z.string().trim().min(1),
  category: z.enum(['AI编程', '效率开发']),
  year: z.number().int().min(2000).max(2100),
  url: z.string().trim().pipe(z.httpUrl()),
  summary: z.string().trim().min(1),
  shareHref: linkField.default(''),
  order: z.number().int().positive().default(99),
  hasGuide: z.boolean().default(false),
  guide: pickGuideSchema.optional(),
  draft: z.boolean().default(false),
});

export type PickData = z.infer<typeof pickSchema>;

export const opensourceSchema = z.object({
  repo: z.string().trim().min(1),
  name: z.string().trim().min(1),
  description: z.string().trim().min(1),
  noteId: z.string().trim().default(''),
  order: z.number().int().positive().default(99),
  draft: z.boolean().default(false),
});

export type OpensourceData = z.infer<typeof opensourceSchema>;

export const pageSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().optional(),
  // about.md fields
  quote: z.string().trim().optional(),
  contactNote: z.string().trim().optional(),
  toolbox: z.array(z.object({
    group: z.string().trim().min(1),
    items: z.string().trim().min(1),
    link: linkField.refine(Boolean),
    label: z.string().trim().min(1),
  })).optional(),
  // now.md fields
  updated: z.string().trim().optional(),
  status: z.string().trim().optional(),
  focus: z.array(z.object({
    title: z.string().trim().min(1),
    detail: z.string().trim().min(1),
    link: linkField.optional(),
    label: z.string().trim().optional(),
  })).optional(),
  reading: z.array(z.object({
    title: z.string().trim().min(1),
    note: z.string().trim().min(1),
  })).optional(),
  // goals.md fields
  year: z.string().trim().optional(),
  motto: z.string().trim().optional(),
  items: z.array(z.object({
    tag: z.string().trim().min(1),
    status: z.enum(['进行中', '计划中', '已完成']),
    title: z.string().trim().min(1),
    detail: z.string().trim().min(1),
    link: linkField.optional(),
    label: z.string().trim().optional(),
  })).optional(),
  draft: z.boolean().default(false),
});

export type PageData = z.infer<typeof pageSchema>;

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

export function sortGlossary<T extends { id: string; data: GlossaryData }>(items: T[]): T[] {
  return [...items]
    .filter(item => !item.data.draft)
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id, 'en'));
}

export function sortChangelog<T extends { id: string; data: ChangelogData }>(items: T[]): T[] {
  return [...items]
    .filter(item => !item.data.draft)
    .sort((a, b) => a.data.order - b.data.order || b.data.date.localeCompare(a.data.date) || b.data.version.localeCompare(a.data.version, 'en'));
}

export function sortPicks<T extends { id: string; data: PickData }>(items: T[]): T[] {
  return [...items]
    .filter(item => !item.data.draft)
    .sort((a, b) => a.data.order - b.data.order || b.data.year - a.data.year || a.id.localeCompare(b.id, 'en'));
}

export function sortOpensource<T extends { id: string; data: OpensourceData }>(items: T[]): T[] {
  return [...items]
    .filter(item => !item.data.draft)
    .sort((a, b) => a.data.order - b.data.order || a.id.localeCompare(b.id, 'en'));
}

export function sortPages<T extends { id: string; data: PageData }>(items: T[]): T[] {
  return [...items].filter(item => !item.data.draft).sort((a, b) => a.id.localeCompare(b.id, 'en'));
}
