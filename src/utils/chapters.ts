import legacy from '../data/legacy-anchors.json' with { type: 'json' };
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { toString } from 'mdast-util-to-string';

const parser = unified().use(remarkParse).use(remarkGfm);

export function parseMarkdown(body: string) {
  return parser.parse(body);
}

// Each frozen row starts with the former #partN and continues with #partN-M.
const history = new Map<string, string[][]>(Object.entries(legacy));
const reserved = new Set(['main', 'aa', 'preferences', 'reader-boot-data', 'sr-status', 'site-dialog', 'top']);
export const headingMarker = /(?:^|\s+)\{#([^{}]*)\}\s*$/;
type Heading = { title: string; id: string; alias?: string; offset: number };
type Chapter = Heading & { subs: Heading[]; text: string[] };

export function chapterDetails(body: string, noteId = '') {
  const tree = parseMarkdown(body);
  const chapters: Chapter[] = [];
  const problems: { offset: number; message: string; value: string }[] = [];
  const rows = history.get(noteId) || [];
  const aliases = new Map<string, string>();
  rows.forEach((row, i) => row.forEach((id, j) => aliases.set(id, j ? `part${i}-${j - 1}` : `part${i}`)));
  const seen = new Set<string>();
  let next = rows.length;
  function heading(title: string, offset: number, numeric: string, allowMarker: boolean): Heading {
    const marker = allowMarker ? title.match(headingMarker) : null;
    const key = marker?.[1];
    const clean = marker ? title.slice(0, marker.index).trim() : title;
    if (key !== undefined && (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(key)
        || /^part\d+(?:-\d+)?$/.test(key) || reserved.has(key) || headingMarker.test(clean))) {
      problems.push({ offset, value: marker![0].trim(), message: '章节 ID 需为小写英文开头的短横线标识，不能使用保留值或多个标记' });
    }
    const id = key || numeric;
    if (seen.has(id)) problems.push({ offset, value: id, message: '同篇文章章节 ID 重复' });
    seen.add(id);
    const alias = aliases.get(id) ?? (key && !rows.length ? numeric : undefined);
    return { title: clean, id, alias, offset };
  }

  function begin(title: string, offset: number, allowMarker = false) {
    const h = heading(title, offset, 'part' + next++, allowMarker);
    chapters.push({ ...h, text: [], subs: [] });
  }

  for (const node of tree.children) {
    if (node.type === 'definition') continue;
    const offset = node.position?.start.offset ?? 0;
    if (node.type === 'heading' && node.depth === 2) {
      begin(toString(node).trim(), offset, node.children.at(-1)?.type === 'text');
      continue;
    }
    if (!chapters.length) begin('导读', offset);
    const section = chapters[chapters.length - 1];
    if (node.type === 'html') continue;
    if (node.type === 'heading' && node.depth === 3) {
      const sub = heading(toString(node).trim(), offset, `part${next - 1}-${section.subs.length}`,
        node.children.at(-1)?.type === 'text');
      section.subs.push(sub);
      section.text.push(sub.title);
    } else if (node.type === 'table') {
      for (const row of node.children) section.text.push(row.children.map(cell => toString(cell)).join(' '));
    } else {
      section.text.push(toString(node, { includeHtml: false }));
    }
  }
  if (!chapters.length) begin('导读', 0);
  for (const [id, alias] of aliases) {
    if (!seen.has(id)) problems.push({ offset: 0, value: id, message: `旧锚点 #${alias} 缺少稳定目标，请保留 {#${id}}` });
  }
  const chapterIds = chapters.map(c => c.id);
  const oldParts = rows.map(([id]) => chapters.findIndex(c => c.id === id || c.subs.some(sub => sub.id === id)));
  const legacyParts = oldParts.some((n, i) => n !== i) ? oldParts : undefined;
  return { tree, chapters, problems, chapterIds, legacyParts };
}

export function chaptersOf(body: string, noteId = '') {
  const { chapters, chapterIds, legacyParts } = chapterDetails(body, noteId);
  return {
    chapterIds, legacyParts,
    chapterTitles: chapters.map(c => c.title),
    sections: chapters.map(c => [c.title, ...c.text].join(' ').replace(/\s+/g, ' ').trim()),
  };
}
