import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildKnowledgeGraph,
  devlogAnchors,
  extractNoteReferences,
  hasKnowledge,
  resolveNoteLinkId,
} from '../src/utils/knowledge-graph.ts';
import { auditDist, auditSource } from '../scripts/lib/audit/index.mjs';
import {
  readDevlogIndex,
  readNoteIndex,
  readOpensourceIndex,
  readPickIndex,
  readProjectIndex,
} from '../scripts/lib/collection.mjs';
import * as liveSite from '../src/data/site.ts';

function emptySite() {
  return {
    TRACKS: [],
    PROJECTS: [],
    SOURCE_NOTES: [],
    DEVLOGS: [],
    PICKS_DATA: [],
  };
}

test('extractNoteReferences handles inline, reference links, queries, slashes, legacy/stable anchors and ignores noise', () => {
  const body = [
    '## 正文',
    '',
    '普通链接 [B1](/notes/note-b)、带末尾斜杠 [B2](/notes/note-b/)、带查询与旧锚点 [B3](/notes/note-b?from=1#part0)、新锚点 [B4](/notes/note-b#intro)。',
    '引用式链接 [C][ref-c]，以及同篇自引用 [self](/notes/note-a#part0) 和 [hash](#part0)。',
    '图片 ![图](/notes/note-img) 与外链 [外站](https://example.com/notes/note-ext) 以及分类 [分类](/notes/category/ai) 不应计入。',
    '',
    '```markdown',
    '[代码围栏内](/notes/note-fence)',
    '```',
    '',
    '行内代码 `[行内](/notes/note-inline)` 不应计入。',
    '',
    '[ref-c]: /notes/note-c#details',
    '[unused]: /notes/note-unused',
  ].join('\n');

  assert.deepEqual(extractNoteReferences(body, 'note-a'), ['note-b', 'note-c']);
  assert.equal(resolveNoteLinkId('/notes/rag-basics?tab=1#document-splitting'), 'rag-basics');
  assert.equal(resolveNoteLinkId('/notes/rag-basics/#part9'), 'rag-basics');
  assert.equal(resolveNoteLinkId('/notes/category/ai'), null);
  assert.equal(resolveNoteLinkId('https://example.com/notes/rag-basics'), null);
  assert.equal(resolveNoteLinkId('#part0'), null);
});

test('buildKnowledgeGraph covers A->B, A<->B, deduping, tracks filtering, multi-projects, devlogs, picks and empty state', () => {
  const notes = [
    { id: 'note-a', body: '[去 B](/notes/note-b#part0) 和 [再去 B](/notes/note-b/?x=1#new-id)' },
    { id: 'note-b', body: '[回 A][a-ref]\n\n[a-ref]: /notes/note-a#part0' },
    { id: 'note-alone', body: '## 独立文章\n\n没有任何关联。' },
  ];

  const site = {
    TRACKS: [
      {
        id: 'ai',
        title: 'AI 应用开发',
        goal: '接入知识库',
        desc: 'desc',
        // note-draft is unpublished -> must be filtered before computing 1-based position & total
        ids: ['note-draft', 'note-a', 'note-b'],
        optional: ['note-a', 'note-draft'],
      },
      {
        id: 'tools',
        title: '工程工具',
        goal: '搭环境',
        desc: 'desc',
        ids: [],
        optional: ['note-b'],
      },
    ],
    PROJECTS: [
      {
        id: 'interview',
        title: '知链睿答',
        type: '面试平台',
        stack: 'S',
        question: 'Q',
        posts: ['note-a', 'note-a'],
        intro: 'I',
        steps: [],
        detail: 'D',
        footStack: 'F',
      },
      {
        id: 'auth',
        title: 'UniAuth',
        type: '权限中台',
        stack: 'S',
        question: 'Q',
        posts: ['note-a'],
        intro: 'I',
        steps: [],
        detail: 'D',
        footStack: 'F',
      },
    ],
    SOURCE_NOTES: [
      ['repo-1', '仓库一', '说明', 'note-b'],
      ['repo-1', '仓库一重复', '说明', 'note-b'],
    ],
    DEVLOGS: [
      {
        date: '2026-12-31',
        tag: 'AI 工程',
        source: 'S1',
        title: '短记一',
        issue: 'I',
        fix: 'F',
        link: '/notes/note-a',
        label: 'L1',
      },
      {
        date: '2026-12-30',
        tag: 'AI 工程',
        source: 'S2',
        title: '短记二',
        issue: 'I',
        fix: 'F',
        link: '/notes/note-a#part0',
        label: 'L2',
      },
    ],
    PICKS_DATA: [
      {
        id: 'with-guide',
        name: 'With Guide',
        subtitle: '带指南',
        category: 'AI编程',
        year: 2026,
        url: 'https://example.com',
        summary: 'S',
        shareHref: '/picks/with-guide',
        guide: {
          lead: 'L',
          steps: [],
          tips: 'T',
          related: ['note-a', 'note-a'],
        },
      },
      {
        id: 'no-guide',
        name: 'No Guide',
        subtitle: '无指南',
        category: '效率开发',
        year: 2026,
        url: 'https://example.com',
        summary: 'S',
        shareHref: '/notes/note-a',
      },
    ],
  };

  const graph = buildKnowledgeGraph(notes, site);
  const a = graph.get('note-a');
  const b = graph.get('note-b');
  const alone = graph.get('note-alone');

  // Mutual backlinks A <-> B, deduped
  assert.deepEqual(a.backlinks.map(n => n.id), ['note-b']);
  assert.deepEqual(b.backlinks.map(n => n.id), ['note-a']);

  // Track position computed after filtering draft ('note-draft')
  assert.deepEqual(a.tracks, [
    { id: 'ai', title: 'AI 应用开发', goal: '接入知识库', kind: 'main', position: 1, total: 2, href: '/paths#ai' },
  ]);
  assert.deepEqual(b.tracks, [
    { id: 'ai', title: 'AI 应用开发', goal: '接入知识库', kind: 'main', position: 2, total: 2, href: '/paths#ai' },
    { id: 'tools', title: '工程工具', goal: '搭环境', kind: 'optional', href: '/paths#tools' },
  ]);

  // Multi-projects deduped by project ID
  assert.deepEqual(a.projects.map(p => p.id), ['interview', 'auth']);

  // Repos deduped by repo name
  assert.deepEqual(b.repos.map(r => r.repo), ['repo-1']);

  // Distinct devlogs pointing to the same note are both preserved with unique stable anchors
  assert.equal(a.devlogs.length, 2);
  assert.notEqual(a.devlogs[0].id, a.devlogs[1].id);
  assert.equal(a.devlogs[0].href, `/devlog#${a.devlogs[0].id}`);

  // Picks only include items with guide, never shareHref self-loop
  assert.deepEqual(a.picks.map(p => p.id), ['with-guide']);

  // Empty note has no knowledge at all
  assert.equal(hasKnowledge(alone), false);
});

test('withdraw and republish update backlinks cleanly without leaking drafts', () => {
  const pubOnlyBefore = [
    { id: 'note-b', body: '## 目标' },
  ];
  const graphWithDraftExcluded = buildKnowledgeGraph(pubOnlyBefore, emptySite());
  assert.deepEqual(graphWithDraftExcluded.get('note-b').backlinks, []);
  assert.equal(graphWithDraftExcluded.has('note-a'), false);

  const afterRepublish = [
    { id: 'note-a', body: '[指向 B](/notes/note-b)' },
    { id: 'note-b', body: '## 目标' },
  ];
  const graphAfter = buildKnowledgeGraph(afterRepublish, emptySite());
  assert.deepEqual(graphAfter.get('note-b').backlinks.map(n => n.id), ['note-a']);
});

test('live repository knowledge graph matches documented acceptance samples', () => {
  const { notes } = readNoteIndex();
  const liveDevlogs = readDevlogIndex().items.map(d => ({ ...d.data, id: d.id }));
  const liveProjects = readProjectIndex().items.map(p => ({ ...p.data, id: p.id }));
  const livePicks = readPickIndex().items.map(p => ({ ...p.data, id: p.id }));
  const liveRepos = readOpensourceIndex().items.map(r => [r.data.repo, r.data.name, r.data.description, r.data.noteId]);
  const graph = buildKnowledgeGraph(notes, {
    ...liveSite,
    DEVLOGS: liveDevlogs,
    PROJECTS: liveProjects,
    PICKS_DATA: livePicks,
    SOURCE_NOTES: liveRepos,
  });

  const rag = graph.get('rag-basics');
  assert.deepEqual(rag.tracks, [
    { id: 'ai', title: 'AI 应用开发', goal: '给应用接入知识库', kind: 'main', position: 2, total: 5, href: '/paths#ai' },
  ]);
  assert.deepEqual(rag.projects.map(p => p.id), ['interview']);
  assert.ok(rag.devlogs.length >= 2, 'rag-basics should link to live devlog entries');
  assert.deepEqual(rag.picks.map(p => p.id), ['spring-ai']);

  const sse = graph.get('sse-websocket');
  assert.deepEqual(sse.tracks, [
    { id: 'ai', title: 'AI 应用开发', goal: '给应用接入知识库', kind: 'optional', href: '/paths#ai' },
  ]);

  const mem = graph.get('memory');
  assert.deepEqual(mem.repos.map(r => r.repo), ['langchain4j-atguiguV5']);
  assert.deepEqual(mem.picks.map(p => p.id), ['langchain4j']);

  // Devlog anchors remain stable when prepending a new entry
  const before = devlogAnchors(liveDevlogs);
  const after = devlogAnchors([
    { date: '2027-01-01', tag: '前端与工具', source: '测试', title: '新增短记', issue: 'I', fix: 'F', link: '/notes/git', label: 'L' },
    ...liveDevlogs,
  ]);
  assert.deepEqual(after.slice(1), before);
});

test('source and dist audits catch missing target links, duplicate/missing knowledge entries, empty container and draft leaks', async t => {
  const parent = path.resolve('.astro');
  fs.mkdirSync(parent, { recursive: true });
  const baseDir = fs.mkdtempSync(path.join(parent, 'kg-audit-'));
  t.after(() => fs.rmSync(baseDir, { recursive: true, force: true }));

  const root = path.join(baseDir, 'project');
  const write = (rel, text) => {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };

  write('public/assets/mark.svg', '<svg></svg>');
  write('public/assets/wechat-qr.webp', 'qr');
  write(
    'src/content/notes/note-a.md',
    [
      '---',
      'title: "文章 A"',
      'rawTitle: "文章 A"',
      'shortTitle: "A"',
      'dir: "ai"',
      'date: "2026-12-31"',
      'minutes: 3',
      'intro: "A"',
      '---',
      '## 首章 {#first}',
      '',
      '[指向 B](/notes/note-b#intro) 与 [缺失目标](/notes/missing-target)',
    ].join('\n'),
  );
  write(
    'src/content/notes/note-b.md',
    [
      '---',
      'title: "文章 B"',
      'rawTitle: "文章 B"',
      'shortTitle: "B"',
      'dir: "ai"',
      'date: "2026-12-30"',
      'minutes: 3',
      'intro: "B"',
      '---',
      '## 简介 {#intro}',
      '',
      '正文。',
    ].join('\n'),
  );
  write(
    'src/content/notes/note-alone.md',
    [
      '---',
      'title: "独立文章"',
      'rawTitle: "独立文章"',
      'shortTitle: "独立"',
      'dir: "tools"',
      'date: "2026-12-29"',
      'minutes: 2',
      'intro: "独立"',
      '---',
      '## 独立章节 {#solo}',
      '',
      '正文。',
    ].join('\n'),
  );
  write('src/content/notes/note-draft.md', '---\ndraft: true\n---\n## 草稿\n');

  write(
    'src/data/site.ts',
    [
      "export const SHELVES = [{ id: 'ai', title: 'AI', hint: 'AI' }, { id: 'tools', title: 'Tools', hint: 'T' }];",
      "export const TRACKS = [{ id: 'ai', title: 'AI', goal: '学 AI', desc: 'D', ids: ['note-a'], optional: [] }];",
      "export const PROJECTS = [{ id: 'interview', title: '知链睿答', type: '平台', stack: 'S', question: 'Q', posts: ['note-a'], intro: 'I', steps: [], detail: 'D', footStack: 'F' }];",
      'export const SOURCE_NOTES = [];',
      'export const PICKS_DATA = [];',
      'export const DEVLOGS = [];',
      "export const PROFILE = { email: 'a@b.c', brandTag: 'g', github: 'https://github.com/vcsos', githubHandle: 'vcsos', wechatQr: '/assets/wechat-qr.webp', wechatHint: 'H' };",
      'export const TOOLBOX = [];',
      "export const NOW_DATA = { updated: '2027-01', status: 'S', focus: [], reading: [] };",
      "export const GOALS_DATA = { year: '2027', updated: '2027-01', motto: 'M', items: [] };",
      'export function shelfById(id: string) { return SHELVES.find(s => s.id === id); }',
    ].join('\n'),
  );

  // Source audit must report missing target link rather than hiding it
  const srcRes = await auditSource(root);
  assert.ok(
    srcRes.issues.some(i => i.file === 'src/content/notes/note-a.md' && i.target === '/notes/missing-target'),
    'Missing target link must still be reported by source audit',
  );

  // Build synthetic subpath /aurora dist with intentional knowledge-link defects
  const shell = inner => `<!doctype html><html><body data-base="/aurora"><main id="main">${inner}</main></body></html>`;
  for (const p of ['index.html', '404.html', 'notes/index.html', 'notes/category/ai/index.html', 'notes/category/tools/index.html', 'paths/index.html', 'projects/index.html', 'projects/interview/index.html', 'opensource/index.html', 'devlog/index.html', 'picks/index.html', 'about/index.html', 'now/index.html', 'goals/index.html']) {
    write('dist/' + p, shell(p === 'paths/index.html' ? '<details id="ai"></details>' : ''));
  }

  // note-a: duplicate project entry + missing tracks group + leaked draft in boot data
  write(
    'dist/notes/note-a/index.html',
    shell([
      '<article>',
      '<section class="chapter" id="first"><h2 id="part0">首章</h2></section>',
      '<section class="knowledge-links">',
      '<div data-knowledge-group="projects"><a class="related" href="/aurora/projects/interview">知链睿答</a><a class="related" href="/aurora/projects/interview">重复项目</a></div>',
      '</section>',
      '</article>',
      '<script type="application/json" id="reader-boot-data">{"note":{"id":"note-a"},"chapters":["首章"],"chapterIds":["first"],"notesOrder":[{"id":"note-draft"}]}</script>',
    ].join('\n')),
  );

  // note-b: backlinks group leaks draft note-draft instead of note-a
  write(
    'dist/notes/note-b/index.html',
    shell([
      '<article>',
      '<section class="chapter" id="intro"><h2 id="part0">简介</h2></section>',
      '<section class="knowledge-links">',
      '<div data-knowledge-group="backlinks"><a href="/aurora/notes/note-draft">草稿泄漏</a></div>',
      '</section>',
      '</article>',
      '<script type="application/json" id="reader-boot-data">{"note":{"id":"note-b"},"chapters":["简介"],"chapterIds":["intro"]}</script>',
    ].join('\n')),
  );

  // note-alone: has no relations, must not render empty .knowledge-links
  write(
    'dist/notes/note-alone/index.html',
    shell([
      '<article>',
      '<section class="chapter" id="solo"><h2 id="part0">独立章节</h2></section>',
      '<section class="knowledge-links"></section>',
      '</article>',
      '<script type="application/json" id="reader-boot-data">{"note":{"id":"note-alone"},"chapters":["独立章节"],"chapterIds":["solo"]}</script>',
    ].join('\n')),
  );

  const distRes = auditDist({
    root,
    outDir: path.join(root, 'dist'),
    base: '/aurora',
    sourceResult: srcRes,
  });
  const msgs = distRes.issues.map(i => i.message).join('\n');
  assert.match(msgs, /dist\/notes\/note-a\/index\.html:\d+:\d+ .*包含重复入口 \/projects\/interview/);
  assert.match(msgs, /dist\/notes\/note-a\/index\.html:\d+:\d+ .*缺少预期分组 tracks/);
  assert.match(msgs, /dist\/notes\/note-a\/index\.html:\d+:\d+ .*泄漏了草稿笔记 note-draft/);
  assert.match(msgs, /dist\/notes\/note-b\/index\.html:\d+:\d+ .*泄漏了草稿笔记 note-draft/);
  assert.match(msgs, /dist\/notes\/note-b\/index\.html:\d+:\d+ .*缺少预期入口 \/notes\/note-a/);
  assert.match(msgs, /dist\/notes\/note-alone\/index\.html:\d+:\d+ .*不应渲染空的关联容器/);
});
