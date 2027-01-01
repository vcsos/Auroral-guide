import { SERIES, type SeriesItem } from '../data/site.ts';
import { DIFFICULTY_LABELS, type DifficultyLevel, type NoteData } from './note-index.ts';

export interface SeriesNoteLike {
  id: string;
  data: Pick<NoteData, 'title' | 'shortTitle' | 'date' | 'dir' | 'intro' | 'tags' | 'series' | 'seriesOrder' | 'difficulty'>;
}

export interface SeriesGroup<T extends SeriesNoteLike = SeriesNoteLike> {
  meta: SeriesItem;
  notes: T[];
}

export interface TagGroup<T extends SeriesNoteLike = SeriesNoteLike> {
  tag: string;
  href: string;
  notes: T[];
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

export function buildTagGroups<T extends SeriesNoteLike>(publishedNotes: T[]): TagGroup<T>[] {
  const byTag = new Map<string, T[]>();
  for (const note of publishedNotes) {
    const unique = new Set((note.data.tags || []).map(t => t.trim()).filter(Boolean));
    for (const tag of unique) {
      const list = byTag.get(tag) ?? [];
      list.push(note);
      byTag.set(tag, list);
    }
  }
  return [...byTag.entries()]
    .map(([tag, notes]) => ({ tag, href: tagHref(tag), notes }))
    .sort((a, b) => b.notes.length - a.notes.length || a.tag.localeCompare(b.tag, 'zh-CN'));
}
