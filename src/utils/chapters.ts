import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { toString } from 'mdast-util-to-string';

const parser = unified().use(remarkParse).use(remarkGfm);

export function parseMarkdown(body: string) {
  return parser.parse(body);
}

// Mirror the reader's top-level H2 boundaries, including the optional leading section.
export function chaptersOf(body: string) {
  const chapters: { title: string; text: string[] }[] = [];
  for (const node of parseMarkdown(body).children) {
    if (node.type === 'definition') continue;
    if (node.type === 'heading' && node.depth === 2) {
      chapters.push({ title: toString(node).trim(), text: [] });
      continue;
    }
    if (!chapters.length) chapters.push({ title: '导读', text: [] });
    const section = chapters[chapters.length - 1];
    if (node.type === 'html') continue;
    if (node.type === 'table') {
      for (const row of node.children) section.text.push(row.children.map(cell => toString(cell)).join(' '));
    } else {
      section.text.push(toString(node, { includeHtml: false }));
    }
  }
  if (!chapters.length) chapters.push({ title: '导读', text: [] });
  return {
    chapterTitles: chapters.map(c => c.title),
    sections: chapters.map(c => [c.title, ...c.text].join(' ').replace(/\s+/g, ' ').trim()),
  };
}
