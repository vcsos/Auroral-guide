import { resolvePart, type ChapterMap, type ReadingEntry } from './progress.ts';

export interface ChapterBookmark {
  id: string;
  noteId: string;
  chapterId: string;
  title: string;
  savedAt: number;
}

export interface HighlightItem {
  id: string;
  noteId: string;
  chapterId: string;
  quote: string;
  note: string;
  createdAt: number;
  updatedAt: number;
}

export interface ReviewItem {
  id: string;
  noteId: string;
  chapterId?: string;
  title: string;
  reason: string;
  addedAt: number;
  reviewedAt?: number;
}

export interface ActivityLog {
  firstVisit?: string;
  days: Record<string, string[]>;
}

export interface StudyData {
  bookmarks: string[];
  completed: string[];
  reading: Record<string, ReadingEntry>;
  savedAt: Record<string, number>;
  chapters?: ChapterBookmark[];
  highlights?: HighlightItem[];
  reviews?: ReviewItem[];
  activity?: ActivityLog;
  reader: Record<string, string | number | null> | null;
  night: boolean | null;
  paused: boolean | null;
}

export type Catalog = Map<string, ChapterMap>;
export const maxBackupBytes = 5 * 1024 * 1024;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function check(valid: unknown, field: string): asserts valid {
  if (!valid) throw new Error('备份字段无效 · ' + field);
}

function object(value: unknown, field: string): Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value), field);
  return value as Record<string, unknown>;
}

function timestamp(value: unknown, field: string) {
  check(typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000, field);
  return value;
}

function preference(value: unknown, field: string) {
  check(value === undefined || value === null || typeof value === 'boolean', field);
  return value ?? null;
}

function shortText(value: unknown, field: string, maxLen: number, allowEmpty = false): string {
  check(typeof value === 'string', field);
  const text = value.trim();
  if (!allowEmpty) check(text.length > 0, field);
  check(text.length <= maxLen, field);
  return text;
}

// Keys and values are allowlisted. Never put arbitrary JSON into CSS or localStorage.
function readerPrefs(value: unknown): StudyData['reader'] {
  if (value == null) return null;
  const prefs = object(value, 'reader');
  const result: NonNullable<StudyData['reader']> = {};
  const bounds = { size: 24, tree: 1, leading: 2, spacing: 3, measure: 2, paper: 2, links: 1 };
  for (const [name, max] of Object.entries(bounds)) {
    const v = prefs[name];
    if (v === undefined) continue;
    if (name === 'paper' && v === null) result.paper = null;
    else {
      check(typeof v === 'number' && Number.isInteger(v) && v >= (name === 'size' ? 14 : 0) && v <= max, 'reader.' + name);
      result[name] = v;
    }
  }
  if (prefs.face !== undefined) {
    const face = prefs.face;
    check(typeof face === 'string' ? ['sans', 'serif', 'misans'].includes(face)
      : typeof face === 'number' && [0, 1, 2].includes(face), 'reader.face');
    result.face = typeof face === 'string' ? face : face === 2 ? 'serif' : 'sans';
  }
  return result;
}

// Damaged local preferences should not block exporting valid bookmarks or reading history.
export function localReaderPrefs(raw: string | null) {
  try { return readerPrefs(JSON.parse(raw || '{}')) ?? {}; }
  catch { return {}; }
}

export function validateData(value: unknown, catalog: Catalog) {
  const raw = object(value, 'data');
  const skipped = new Set<string>();
  function known(id: string) {
    if (catalog.has(id)) return true;
    skipped.add(id);
    return false;
  }
  function ids(list: unknown, field: string) {
    check(Array.isArray(list) && list.every(v => typeof v === 'string'), field);
    return [...new Set<string>(list.filter(known))];
  }
  const bookmarks = ids(raw.bookmarks, 'bookmarks');
  const completed = ids(raw.completed, 'completed');
  const savedAt: StudyData['savedAt'] = Object.create(null);
  const saved = new Set(bookmarks);
  for (const [id, time] of Object.entries(object(raw.savedAt ?? {}, 'savedAt'))) {
    if (known(id) && saved.has(id)) savedAt[id] = timestamp(time, 'savedAt.' + id);
  }
  const reading: StudyData['reading'] = Object.create(null);
  for (const [id, val] of Object.entries(object(raw.reading, 'reading'))) {
    if (!known(id)) continue;
    const field = 'reading.' + id;
    const v = object(val, field);
    const part = v.part ?? 0;
    check(typeof part === 'number' && Number.isSafeInteger(part) && part >= 0, field + '.part');
    check(typeof v.progress === 'number' && v.progress >= 0 && v.progress <= 1, field + '.progress');
    check(v.hidden === undefined || typeof v.hidden === 'boolean', field + '.hidden');
    const at = timestamp(v.at ?? v.updated ?? 0, field + '.at');
    const entry: ReadingEntry = {
      at, updated: timestamp(v.updated ?? at, field + '.updated'), hidden: !!v.hidden,
      part, progress: v.progress,
    };
    if (v.anchor !== undefined) {
      check(typeof v.anchor === 'string', field + '.anchor');
      entry.anchor = v.anchor;
    }
    const note = catalog.get(id)!;
    entry.part = resolvePart(entry, note);
    entry.anchor = note.chapterIds?.[entry.part];
    // Once normalized, the old part number no longer tells the reader the chapter moved.
    if (entry.part !== part) entry.sectionOffset = 0;
    if (v.sectionOffset !== undefined) {
      check(typeof v.sectionOffset === 'number' && v.sectionOffset >= 0 && v.sectionOffset <= 1, field + '.sectionOffset');
      if (v.anchor === entry.anchor) entry.sectionOffset = v.sectionOffset;
    }
    reading[id] = entry;
  }

  // Optional extended study records (backward compatible with schema: 1 backups)
  const chapters: ChapterBookmark[] = [];
  if (raw.chapters !== undefined) {
    check(Array.isArray(raw.chapters), 'chapters');
    const seen = new Set<string>();
    (raw.chapters as unknown[]).forEach((item, i) => {
      const f = `chapters[${i}]`;
      const o = object(item, f);
      const noteId = shortText(o.noteId, f + '.noteId', 120);
      if (!known(noteId)) return;
      const chapterId = shortText(o.chapterId, f + '.chapterId', 120);
      const title = shortText(o.title, f + '.title', 200);
      const savedAtTime = timestamp(o.savedAt ?? 0, f + '.savedAt');
      const cid = `${noteId}#${chapterId}`;
      if (seen.has(cid)) return;
      seen.add(cid);
      chapters.push({ id: cid, noteId, chapterId, title, savedAt: savedAtTime });
    });
  }

  const highlights: HighlightItem[] = [];
  if (raw.highlights !== undefined) {
    check(Array.isArray(raw.highlights), 'highlights');
    const seen = new Set<string>();
    (raw.highlights as unknown[]).forEach((item, i) => {
      const f = `highlights[${i}]`;
      const o = object(item, f);
      const noteId = shortText(o.noteId, f + '.noteId', 120);
      if (!known(noteId)) return;
      const id = shortText(o.id, f + '.id', 120);
      if (seen.has(id)) return;
      seen.add(id);
      const chapterId = shortText(o.chapterId ?? '', f + '.chapterId', 120, true);
      const quote = shortText(o.quote, f + '.quote', 600);
      const note = shortText(o.note ?? '', f + '.note', 1000, true);
      const createdAt = timestamp(o.createdAt ?? 0, f + '.createdAt');
      const updatedAt = timestamp(o.updatedAt ?? createdAt, f + '.updatedAt');
      highlights.push({ id, noteId, chapterId, quote, note, createdAt, updatedAt });
    });
  }

  const reviews: ReviewItem[] = [];
  if (raw.reviews !== undefined) {
    check(Array.isArray(raw.reviews), 'reviews');
    const seen = new Set<string>();
    (raw.reviews as unknown[]).forEach((item, i) => {
      const f = `reviews[${i}]`;
      const o = object(item, f);
      const noteId = shortText(o.noteId, f + '.noteId', 120);
      if (!known(noteId)) return;
      const chapterId = o.chapterId ? shortText(o.chapterId, f + '.chapterId', 120) : undefined;
      const id = chapterId ? `${noteId}#${chapterId}` : noteId;
      if (seen.has(id)) return;
      seen.add(id);
      const title = shortText(o.title, f + '.title', 200);
      const reason = shortText(o.reason ?? '', f + '.reason', 300, true);
      const addedAt = timestamp(o.addedAt ?? 0, f + '.addedAt');
      const reviewedAt = o.reviewedAt !== undefined ? timestamp(o.reviewedAt, f + '.reviewedAt') : undefined;
      reviews.push({ id, noteId, chapterId, title, reason, addedAt, reviewedAt });
    });
  }

  let activity: ActivityLog | undefined;
  if (raw.activity !== undefined) {
    const act = object(raw.activity, 'activity');
    const days: Record<string, string[]> = Object.create(null);
    const rawDays = object(act.days ?? {}, 'activity.days');
    for (const [day, list] of Object.entries(rawDays)) {
      check(DATE_RE.test(day), 'activity.days.' + day);
      check(Array.isArray(list) && list.every(v => typeof v === 'string'), 'activity.days.' + day);
      const valid = [...new Set((list as string[]).filter(known))];
      if (valid.length) days[day] = valid;
    }
    let firstVisit: string | undefined;
    if (act.firstVisit !== undefined) {
      check(typeof act.firstVisit === 'string' && DATE_RE.test(act.firstVisit), 'activity.firstVisit');
      firstVisit = act.firstVisit;
    }
    activity = firstVisit ? { firstVisit, days } : { days };
  }

  const data: StudyData = {
    bookmarks,
    completed,
    reading,
    savedAt,
    reader: readerPrefs(raw.reader),
    night: preference(raw.night, 'night'),
    paused: preference(raw.paused, 'paused'),
  };
  if (raw.chapters !== undefined) data.chapters = chapters;
  if (raw.highlights !== undefined) data.highlights = highlights;
  if (raw.reviews !== undefined) data.reviews = reviews;
  if (activity !== undefined) data.activity = activity;

  return { data, skipped: skipped.size };
}

export function parseBackup(text: string, catalog: Catalog) {
  let raw: unknown;
  try { raw = JSON.parse(text.trimStart()); }
  catch { throw new Error('无法解析 JSON，请选择完整的学习备份文件。'); }
  const obj = object(raw, 'backup');
  if (obj.schema !== 1) throw new Error('不支持此备份版本，请选择 Aurora 学习备份。');
  return validateData(obj, catalog);
}

export function serializeBackup(data: StudyData) {
  return JSON.stringify({ schema: 1, exportedAt: new Date().toISOString(), ...data }, null, 2);
}

function mergeById<T extends { id: string }>(
  base: T[],
  incoming: T[],
  replace: boolean,
  timeOf: (item: T) => number,
): T[] {
  if (replace) return [...incoming];
  const map = new Map<string, T>();
  for (const item of base) map.set(item.id, item);
  for (const item of incoming) {
    const prev = map.get(item.id);
    if (!prev || timeOf(item) > timeOf(prev)) map.set(item.id, item);
  }
  return [...map.values()].sort((a, b) => timeOf(b) - timeOf(a));
}

function mergeActivity(local: ActivityLog | undefined, incoming: ActivityLog | undefined, replace: boolean): ActivityLog | undefined {
  if (!local && !incoming) return undefined;
  if (replace) return incoming ?? { days: {} };
  const days: Record<string, string[]> = Object.create(null);
  for (const src of [local?.days, incoming?.days]) {
    if (!src) continue;
    for (const [day, list] of Object.entries(src)) {
      days[day] = [...new Set([...(days[day] || []), ...list])];
    }
  }
  const candidates = [local?.firstVisit, incoming?.firstVisit].filter((v): v is string => Boolean(v)).sort();
  return candidates.length ? { firstVisit: candidates[0], days } : { days };
}

export function restoreData(local: StudyData, incoming: StudyData, replace: boolean, settings: boolean): StudyData {
  const next = replace ? incoming : local;
  const reading = { ...next.reading };
  const savedAt = { ...next.savedAt };
  for (const [id, entry] of Object.entries(incoming.reading)) {
    const current = Object.hasOwn(reading, id) ? reading[id] : undefined;
    if (!current || entry.updated > current.updated) reading[id] = entry;
  }
  for (const [id, time] of Object.entries(incoming.savedAt)) {
    savedAt[id] = Math.max(savedAt[id] || 0, time);
  }
  const prefs = settings ? incoming : local;
  const out: StudyData = {
    bookmarks: [...new Set([...next.bookmarks, ...incoming.bookmarks])],
    completed: [...new Set([...next.completed, ...incoming.completed])],
    reading, savedAt,
    reader: prefs.reader ?? local.reader,
    night: prefs.night ?? local.night,
    paused: prefs.paused ?? local.paused,
  };
  if (local.chapters !== undefined || incoming.chapters !== undefined) {
    out.chapters = mergeById(local.chapters || [], incoming.chapters || [], replace, c => c.savedAt);
  }
  if (local.highlights !== undefined || incoming.highlights !== undefined) {
    out.highlights = mergeById(local.highlights || [], incoming.highlights || [], replace, h => h.updatedAt);
  }
  if (local.reviews !== undefined || incoming.reviews !== undefined) {
    out.reviews = mergeById(local.reviews || [], incoming.reviews || [], replace, r => Math.max(r.addedAt, r.reviewedAt || 0));
  }
  const mergedAct = mergeActivity(local.activity, incoming.activity, replace);
  if (mergedAct !== undefined) out.activity = mergedAct;
  return out;
}

// Snapshot the affected keys before writing. Roll back earlier writes on a quota failure.
export function writeStudyData(store: Storage, data: StudyData, settings = true) {
  const entries: [string, string][] = [
    ['bookmarks', data.bookmarks.join(',')], ['done', data.completed.join(',')],
    ['reading', JSON.stringify(data.reading)], ['savedAt', JSON.stringify(data.savedAt)],
  ];
  if (data.chapters !== undefined) entries.push(['chapters', JSON.stringify(data.chapters)]);
  if (data.highlights !== undefined) entries.push(['highlights', JSON.stringify(data.highlights)]);
  if (data.reviews !== undefined) entries.push(['review', JSON.stringify(data.reviews)]);
  if (data.activity !== undefined) entries.push(['activity', JSON.stringify(data.activity)]);
  if (settings) entries.push(
    ['reader', JSON.stringify(data.reader ?? {})], ['night', String(data.night ?? false)],
    ['paused', String(data.paused ?? false)],
  );
  const updates = entries.map(([name, value]) => {
    const key = 'a2-' + name;
    return { key, value, old: store.getItem(key) };
  }).filter(item => item.value !== item.old);
  const written = [];
  try {
    for (const item of updates) {
      store.setItem(item.key, item.value);
      written.push(item);
    }
  } catch {
    for (const { key, old } of written.reverse()) {
      if (old === null) store.removeItem(key);
      else store.setItem(key, old);
    }
    throw new Error('浏览器无法保存，已撤回本次写入。请检查存储空间。');
  }
}

export function formatLocalDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseIsoDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export interface FootprintStats {
  firstVisit: string;
  joinedDays: number;
  activeDays: number;
  uniqueNotes: number;
  currentStreak: number;
  longestStreak: number;
  cells: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4; notes: string[] }[];
}

export function computeFootprintStats(activity: ActivityLog, todayStr = formatLocalDate()): FootprintStats {
  const today = parseIsoDay(todayStr);
  const cells: FootprintStats['cells'] = [];
  const seenNotes = new Set<string>();
  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;

  for (let offset = 364; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = formatLocalDate(d);
    const notes = activity.days[key] || [];
    const count = notes.length;
    if (count > 0) {
      activeDays++;
      run++;
      if (run > longestStreak) longestStreak = run;
      for (const id of notes) seenNotes.add(id);
    } else {
      run = 0;
    }
    const level: 0 | 1 | 2 | 3 | 4 = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
    cells.push({ date: key, count, level, notes });
  }

  // Current streak: count backwards from today (or yesterday if today has no activity yet)
  let currentStreak = 0;
  let idx = cells.length - 1;
  if (cells[idx].count === 0) idx--;
  while (idx >= 0 && cells[idx].count > 0) {
    currentStreak++;
    idx--;
  }

  const allDays = Object.keys(activity.days).filter(k => (activity.days[k] || []).length > 0).sort();
  const firstVisit = activity.firstVisit || allDays[0] || todayStr;
  const diffMs = parseIsoDay(todayStr).getTime() - parseIsoDay(firstVisit).getTime();
  const joinedDays = Math.max(1, Math.floor(diffMs / 86400000) + 1);

  return {
    firstVisit,
    joinedDays,
    activeDays,
    uniqueNotes: seenNotes.size,
    currentStreak,
    longestStreak,
    cells,
  };
}
