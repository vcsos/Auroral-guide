export interface SearchNoteItem {
  id: string;
  dir: string;
  category: string;
  title: string;
  shortTitle: string;
  rawTitle: string;
  featuredTitle?: string;
  intro: string;
  date: string;
  author: string;
  tags?: string[];
  series?: string;
  seriesTitle?: string;
  difficulty?: string;
  chapterTitles: string[];
  chapterIds?: string[];
  legacyParts?: number[];
  sections: string[];
}

const compact = (s: string) => s.toLowerCase().replace(/[\s‐‑–—-]+/gu, '');

export function searchTerms(query: string): string[] {
  const words = query.toLowerCase().match(/\p{Script=Han}+|[0-9]+|[^\s\p{Script=Han}0-9]+/gu) || [];
  return [...new Set(words.map(compact).filter(Boolean))];
}

export function matchesSearch(text: string, terms: string[]): boolean {
  const normalized = compact(text);
  return terms.length > 0 && terms.every(term => normalized.includes(term));
}

export interface NoteMatch {
  score: number;
  part: number;
  start: number;
  term: string;
}

// Translate a compact match back into an original substring for <mark> and the chapter jump.
function originalHit(text: string, term: string) {
  const startInKey = compact(text).indexOf(term);
  let offset = 0, start = -1, count = 0;
  for (const char of text) {
    const size = compact(char).length;
    if (size && count === startInKey) start = offset;
    count += size;
    offset += char.length;
    if (count >= startInKey + term.length) break;
  }
  return { start, term: text.slice(start, offset) };
}

export function matchNote(note: SearchNoteItem, terms: string[]): NoteMatch | undefined {
  if (!terms.length) return;
  const titles = [note.title, note.shortTitle, note.rawTitle, note.featuredTitle || ''].map(compact);
  const intro = compact(note.intro);
  const chapters = note.chapterTitles.map(compact);
  const sections = note.sections.map(compact);
  const fields = [
    ...titles,
    intro,
    ...chapters,
    ...sections,
    compact(note.category),
    compact(note.author),
    ...(note.tags || []).map(compact),
    compact(note.seriesTitle || ''),
  ];
  if (!terms.every(term => fields.some(field => field.includes(term)))) return;

  // Keep frequency a tie-breaker so a long code example can't outrank a title.
  const all = (field: string) => terms.every(term => field.includes(term));
  const inTitle = (term: string) => titles.some(title => title.includes(term));
  const chapterHit = chapters.some(heading => terms.every(term => heading.includes(term) || inTitle(term)));
  const tier = titles.includes(terms.join('')) ? 5 : terms.every(inTitle) ? 4
    : chapterHit ? 3 : all(intro) ? 2 : 1;
  let part = -1, best = 0;
  const counts = terms.map(() => 0);
  const occurrences = sections.map(text => terms.map((term, j) => {
    const hits = text.split(term).length - 1;
    counts[j] += hits;
    return hits;
  }));
  const frequency = counts.reduce((total, n) => total + n, 0);
  occurrences.forEach((row, i) => {
    let coverage = 0, headings = 0, hits = 0;
    terms.forEach((term, j) => {
      if (!row[j]) return;
      // A common topic word can be in the article title and dozens of other headings.
      coverage += inTitle(term) ? 0.1 : 1;
      if (chapters[i]?.includes(term)) headings += (titles[0].startsWith(term) ? 0.25 : 1) * (1 + 1 / counts[j]);
      hits += row[j];
    });
    const weight = coverage + headings + Math.min(hits, 99) / 1000;
    if (weight > best) {
      best = weight;
      part = i;
    }
  });
  const score = tier * 1000 + Math.min(frequency, 999);
  if (part < 0) return { score, part, start: -1, term: '' };
  // Prefer the more specific term, e.g. 缓存穿透 over Redis.
  const term = terms.map((word, i) => ({ word, count: counts[i], heading: Number(chapters[part]?.includes(word)) }))
    .filter(t => sections[part].includes(t.word))
    .sort((a, b) => b.heading - a.heading || a.count - b.count || b.word.length - a.word.length)[0].word;
  return { score, part, ...originalHit(note.sections[part], term) };
}
