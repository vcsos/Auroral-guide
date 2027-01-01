export const CJK_CHARS_PER_MINUTE = 350;
export const LATIN_WORDS_PER_MINUTE = 200;
export const CODE_LINES_PER_MINUTE = 30;

export interface ReadingStats {
  cjkChars: number;
  latinWords: number;
  wordCount: number;
  codeLines: number;
  minutes: number;
}

const FENCE_RE = /^([ \t]*)(`{3,}|~{3,})[^\n]*\r?\n([\s\S]*?)^\1\2[ \t]*$/gm;
const CJK_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g;
const LATIN_WORD_RE = /[A-Za-z0-9]+(?:[-_./+#][A-Za-z0-9]+)*/g;

/**
 * Estimate reading time from Markdown body using Chinese character count,
 * Latin/technical word count, and non-empty fenced code block line count.
 */
export function estimateReadingStats(markdown: string): ReadingStats {
  const source = String(markdown || '');
  let codeLines = 0;

  const withoutCode = source.replace(FENCE_RE, (_full, _indent, _fence, body: string) => {
    for (const line of body.split(/\r?\n/)) {
      if (line.trim().length > 0) codeLines++;
    }
    return '\n';
  });

  const prose = withoutCode
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]+\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\{#[a-zA-Z0-9_-]+\}/g, ' ');

  const cjkChars = (prose.match(CJK_RE) || []).length;
  const latinWords = (prose.match(LATIN_WORD_RE) || []).length;
  const wordCount = cjkChars + latinWords;

  const rawMinutes =
    cjkChars / CJK_CHARS_PER_MINUTE +
    latinWords / LATIN_WORDS_PER_MINUTE +
    codeLines / CODE_LINES_PER_MINUTE;

  const minutes = Math.max(1, Math.round(rawMinutes));
  return { cjkChars, latinWords, wordCount, codeLines, minutes };
}

export function estimateReadingMinutes(markdown: string): number {
  return estimateReadingStats(markdown).minutes;
}

/**
 * Sanity check for declared `minutes` against estimated reading stats.
 * Allows reasonable author discretion (diagrams, density) while catching gross mismatches.
 */
export function checkReadingMinutes(
  declared: number,
  stats: ReadingStats,
): { ok: boolean; min: number; max: number } {
  const est = stats.minutes;
  const min = est <= 3 ? 1 : Math.max(1, Math.floor(est * 0.35));
  const max = Math.max(8, Math.ceil(est * 2.8));
  return {
    ok: declared >= min && declared <= max,
    min,
    max,
  };
}
