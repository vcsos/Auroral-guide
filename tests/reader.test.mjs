import test from 'node:test';
import assert from 'node:assert/strict';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { parseFragment } from 'parse5';
import { auroraShikiTransformer, rehypeAuroraArticle } from '../src/plugins/rehype-aurora-article.mjs';
import { walkHtml } from '../scripts/lib/audit/files.mjs';
import { createNoteIndex, noteSchema } from '../src/utils/note-index.ts';
import { matchNote, matchesSearch, searchTerms } from '../src/utils/search-match.ts';

const processor = createMarkdownProcessor({
  shikiConfig: { theme: 'github-light', transformers: [auroraShikiTransformer()] },
  rehypePlugins: [rehypeAuroraArticle],
});

async function render(markdown) {
  const { code } = await (await processor).render(markdown, {
    fileURL: new URL('../src/content/notes/example.md', import.meta.url),
  });
  return code;
}

test('custom H2 and H3 IDs render with static legacy aliases and do not leak into headings', async () => {
  const html = await render('导读\n\n## **章节** {#chapter}\n\n### 详情 {#detail}\n\n正文\n\n~~~md\n## {#sample}\n~~~');
  assert.match(html, /<section class="chapter" id="chapter"><h2 id="part1"><strong>章节<\/strong><\/h2>/);
  assert.match(html, /<h3 id="detail">详情<span id="part1-0"/);
  assert.ok(!html.includes('{#chapter}'));
  assert.ok(!html.includes('{#detail}'));
  assert.ok(html.includes('{#sample}'));
});

test('reader renders code, exact copy text, line ranges and folding before client JS', async () => {
  const lines = Array.from({ length: 29 }, (_, i) => i === 2 ? '' : `  int n = ${i}; // <x> & "y"`);
  const html = await render(['## A', '~~~java title="Test.java" {1,3-4}', ...lines, '~~~',
    '## B', '~~~diff', '-old', '+new', ...lines.slice(0, 26), '~~~'].join('\n'));
  const text = node => node.nodeName === '#text' ? node.value : node.childNodes.map(text).join('');
  const copied = [];
  walkHtml(parseFragment(html), node => {
    if (node.tagName === 'code') copied.push(text(node));
  });
  assert.equal(copied[0], lines.join('\n'));
  assert.equal((html.match(/snippet collapsed/g) || []).length, 1);
  assert.equal((html.match(/class="source-line emphasis"/g) || []).length, 3);
  assert.match(html, /class="source-line removed"/);
  assert.match(html, /class="source-line added"/);
  assert.match(html, /Java · Test.java/);
  assert.match(html, /class="snippet-dots"/);
  assert.match(html, /class="snippet-title"/);
  assert.match(html, /class="snippet-tools"/);
  assert.match(html, /<pre[^>]*class="[^"]*numbered/);
  assert.match(html, /展开全部 29 行/);
  assert.match(html, /id="part1"/);

  // Non-note Markdown collections (e.g. projects/devlogs/cheatsheets) also render windowed compact snippets
  const { code: projHtml } = await (await processor).render('```json\n{"name":"aurora"}\n```', {
    fileURL: new URL('../src/content/projects/example.md', import.meta.url),
  });
  assert.match(projHtml, /class="snippet"/);
  assert.match(projHtml, /class="snippet-dots"/);
  assert.match(projHtml, /<span class="snippet-title">JSON<\/span>/);
  assert.match(projHtml, /data-do="copy-code"/);
  assert.match(projHtml, /<pre[^>]*class="[^"]*numbered/);
});

test('reader produces callouts, numeric cells and measured standalone SVGs without swallowing text', async () => {
  const html = await render([
    '## A', '', '> [!TIP]', '> Keep **this**', '', '| N | Text |', '| --- | --- |',
    '| −1,234.5% | mixed |', '', '![one](/assets/mark.svg)', '',
    'inline ![two](/assets/mark.svg) tail', '', '![three](/assets/mark.svg)',
  ].join('\n'));
  assert.match(html, /class="callout TIP"/);
  assert.match(html, /Keep <strong>this<\/strong>/);
  assert.match(html, /<td class="numeric">−1,234.5%/);
  assert.match(html, /<td>mixed/);
  assert.equal((html.match(/<figure class="plate">/g) || []).length, 2);
  assert.match(html, /data-index="2"/);
  assert.match(html, /<img [^>]*width="\d+" height="\d+"/);
  assert.match(html, /inline <img [^>]+> tail/);
});

const note = {
  title: 'Redis 原理', rawTitle: '', shortTitle: '', category: '数据库', intro: '', author: 'Aurora',
  chapterTitles: ['缓存穿透', '缓存雪崩'],
  sections: ['缓存穿透', '缓存雪崩 Redis Redis Redis 缓存穿透'],
};

test('mixed terms select a specific heading and preserve the original spelling for highlighting', () => {
  const hit = matchNote(note, searchTerms('Redis缓存穿透'));
  assert.equal(hit.part, 0);
  assert.equal(hit.term, '缓存穿透');
  const alias = matchNote({
    ...note, rawTitle: 'Redis 缓存穿透',
    chapterTitles: [...note.chapterTitles, 'Redis 简介'],
    sections: [...note.sections, 'Redis 简介 Redis Redis Redis'],
  }, searchTerms('Redis缓存穿透'));
  assert.equal(alias.part, 0);
  const java = matchNote({
    ...note, title: 'Java 并发与线程池', chapterTitles: ['Java 简介', '什么是线程池'],
    sections: ['Java 简介', '什么是线程池 线程池 线程池'],
  }, searchTerms('java线程池'));
  assert.equal(java.term, '线程池');
  assert.deepEqual(searchTerms('Java21线程池'), ['java', '21', '线程池']);
  assert.equal(matchesSearch('Spring-Boot', searchTerms('springboot')), true);
  assert.equal(matchesSearch('Spring Boot', searchTerms('Spring-Boot')), true);
  const excerpt = matchNote({ ...note, sections: ['使用 Spring Boot'] }, searchTerms('springboot'));
  assert.equal(excerpt.start, 3);
  assert.equal(excerpt.term, 'Spring Boot');
  assert.equal(matchNote(note, searchTerms('Redis不存在')), undefined);
  assert.equal(matchNote(note, searchTerms('--')), undefined);
});

test('title, chapter, summary and body frequency determine descending relevance', () => {
  const base = { ...note, chapterTitles: ['简介'], sections: ['线程池'] };
  const scores = [
    { title: '线程池' }, { title: 'Java 线程池' }, { chapterTitles: ['介绍线程池'] },
    { intro: '线程池' }, { sections: ['线程池'.repeat(1200)] }, {},
  ].map(extra => matchNote({ ...base, ...extra }, searchTerms('线程池')).score);
  assert.ok(scores.every((v, i) => i === 0 || v < scores[i - 1]));
});

test('revision dates are validated and only public revisions appear on the homepage', () => {
  const data = noteSchema.parse({
    ...note, shortTitle: 'Redis', dir: 'database', date: '2026-01-02', minutes: 5,
    updated: new Date('2026-02-01'), env: ' Java 21 ',
  });
  assert.equal(data.env, 'Java 21');
  assert.equal(data.updated, '2026-02-01');
  assert.equal(noteSchema.safeParse({ ...data, updated: '2025-01-01' }).success, false);
  const index = createNoteIndex([
    { id: 'unpublished', data: { ...data, draft: true, updated: '2026-04-01' } },
    { id: 'revised', data },
    { id: 'new', data: { ...data, date: '2026-03-01', updated: undefined } },
  ]);
  assert.equal(index.latestRevision.id, 'revised');
  assert.equal(index.notes[0].id, 'new');
});
