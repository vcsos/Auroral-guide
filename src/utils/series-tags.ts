import { SERIES, type SeriesItem } from '../data/site.ts';
import type { CheatsheetData, DevlogData } from './content-schemas.ts';
import { DIFFICULTY_LABELS, type DifficultyLevel, type NoteData } from './note-index.ts';

export interface SeriesNoteLike {
  id: string;
  data: Pick<NoteData, 'title' | 'shortTitle' | 'date' | 'dir' | 'intro' | 'tags' | 'series' | 'seriesOrder' | 'difficulty'>;
}

export interface TaggedDevlogLike {
  id: string;
  data: Pick<DevlogData, 'title' | 'date' | 'tag' | 'tags' | 'source' | 'issue'>;
}

export interface TaggedCheatsheetLike {
  id: string;
  data: Pick<CheatsheetData, 'title' | 'shortTitle' | 'dir' | 'date' | 'intro' | 'tags'>;
}

export interface SeriesGroup<T extends SeriesNoteLike = SeriesNoteLike> {
  meta: SeriesItem;
  notes: T[];
}

export interface TagGroup<
  T extends SeriesNoteLike = SeriesNoteLike,
  D extends TaggedDevlogLike = TaggedDevlogLike,
  C extends TaggedCheatsheetLike = TaggedCheatsheetLike,
> {
  tag: string;
  href: string;
  notes: T[];
  devlogs: D[];
  cheatsheets: C[];
  total: number;
}

export function difficultyLabel(level?: DifficultyLevel): string {
  return level ? DIFFICULTY_LABELS[level] : '';
}

export function tagHref(tag: string): string {
  return '/tags/' + encodeURIComponent(tag);
}

export function seriesHref(seriesId: string): string {
  return '/series/' + seriesId;
}

export function buildSeriesGroups<T extends SeriesNoteLike>(
  publishedNotes: T[],
  seriesDefs: SeriesItem[] = SERIES,
): SeriesGroup<T>[] {
  const bySeries = new Map<string, T[]>();
  for (const note of publishedNotes) {
    const sid = note.data.series;
    if (!sid) continue;
    const list = bySeries.get(sid) ?? [];
    list.push(note);
    bySeries.set(sid, list);
  }

  const groups: SeriesGroup<T>[] = [];
  for (const meta of seriesDefs) {
    const list = bySeries.get(meta.id);
    if (!list || list.length === 0) continue;
    const sorted = [...list].sort((a, b) => {
      const ao = a.data.seriesOrder ?? Number.MAX_SAFE_INTEGER;
      const bo = b.data.seriesOrder ?? Number.MAX_SAFE_INTEGER;
      if (ao !== bo) return ao - bo;
      return a.data.date.localeCompare(b.data.date) || a.id.localeCompare(b.id, 'en');
    });
    groups.push({ meta, notes: sorted });
  }
  return groups;
}

export function buildTagGroups<
  T extends SeriesNoteLike,
  D extends TaggedDevlogLike = TaggedDevlogLike,
  C extends TaggedCheatsheetLike = TaggedCheatsheetLike,
>(
  publishedNotes: T[],
  publishedDevlogs: D[] = [],
  publishedCheatsheets: C[] = [],
): TagGroup<T, D, C>[] {
  const byTag = new Map<string, { notes: T[]; devlogs: D[]; cheatsheets: C[] }>();
  const ensure = (tag: string) => {
    let bucket = byTag.get(tag);
    if (!bucket) {
      bucket = { notes: [], devlogs: [], cheatsheets: [] };
      byTag.set(tag, bucket);
    }
    return bucket;
  };

  for (const note of publishedNotes) {
    const unique = new Set((note.data.tags || []).map(t => t.trim()).filter(Boolean));
    for (const tag of unique) ensure(tag).notes.push(note);
  }
  for (const devlog of publishedDevlogs) {
    const unique = new Set((devlog.data.tags || []).map(t => t.trim()).filter(Boolean));
    for (const tag of unique) ensure(tag).devlogs.push(devlog);
  }
  for (const sheet of publishedCheatsheets) {
    const unique = new Set((sheet.data.tags || []).map(t => t.trim()).filter(Boolean));
    for (const tag of unique) ensure(tag).cheatsheets.push(sheet);
  }

  return [...byTag.entries()]
    .map(([tag, bucket]) => ({
      tag,
      href: tagHref(tag),
      notes: bucket.notes,
      devlogs: bucket.devlogs,
      cheatsheets: bucket.cheatsheets,
      total: bucket.notes.length + bucket.devlogs.length + bucket.cheatsheets.length,
    }))
    .sort((a, b) => b.total - a.total || b.notes.length - a.notes.length || a.tag.localeCompare(b.tag, 'zh-CN'));
}
