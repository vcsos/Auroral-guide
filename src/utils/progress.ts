export interface ReadingEntry {
  at: number;
  updated: number;
  hidden: boolean;
  progress: number;
  part: number;
  anchor?: string;
  sectionOffset?: number;
}

export interface ChapterMap {
  chapterIds?: string[];
  // Only present if a pre-migration chapter has changed position.
  legacyParts?: number[];
}

export function resolvePart(entry: ReadingEntry, note: ChapterMap): number {
  const ids = note.chapterIds;
  if (!ids?.length) return entry.part;
  const stable = entry.anchor ? ids.indexOf(entry.anchor) : -1;
  if (stable >= 0) return stable;
  const position = entry.anchor ? entry.part : (note.legacyParts?.[entry.part] ?? entry.part);
  return Math.max(0, Math.min(position, ids.length - 1));
}
