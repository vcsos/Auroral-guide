import { resolvePart, type ChapterMap, type ReadingEntry } from './progress.ts';

export interface StudyData {
  bookmarks: string[];
  completed: string[];
  reading: Record<string, ReadingEntry>;
  savedAt: Record<string, number>;
  reader: Record<string, string | number | null> | null;
  night: boolean | null;
  paused: boolean | null;
}

export type Catalog = Map<string, ChapterMap>;
export const maxBackupBytes = 5 * 1024 * 1024;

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
  for (const [id, value] of Object.entries(object(raw.reading, 'reading'))) {
    if (!known(id)) continue;
    const field = 'reading.' + id;
    const v = object(value, field);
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
  return {
    data: { bookmarks, completed, reading, savedAt, reader: readerPrefs(raw.reader),
      night: preference(raw.night, 'night'), paused: preference(raw.paused, 'paused') },
    skipped: skipped.size,
  };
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
  return {
    bookmarks: [...new Set([...next.bookmarks, ...incoming.bookmarks])],
    completed: [...new Set([...next.completed, ...incoming.completed])],
    reading, savedAt,
    reader: prefs.reader ?? local.reader,
    night: prefs.night ?? local.night,
    paused: prefs.paused ?? local.paused,
  };
}

// Snapshot the affected keys before writing. Roll back earlier writes on a quota failure.
export function writeStudyData(store: Storage, data: StudyData, settings = true) {
  const entries = [
    ['bookmarks', data.bookmarks.join(',')], ['done', data.completed.join(',')],
    ['reading', JSON.stringify(data.reading)], ['savedAt', JSON.stringify(data.savedAt)],
  ];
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
