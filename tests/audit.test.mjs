import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { runAudit, auditSource, auditDist, auditSearchFile } from '../scripts/lib/audit/index.mjs';
import { excludePrivateCopies } from '../scripts/lib/publication.mjs';
import { imageDir, imageKey } from '../src/utils/read-image.ts';
import { imagePrefix } from '../src/utils/note-images.ts';
import { devlogAnchors } from '../src/utils/knowledge-graph.ts';

function createFixture(t) {
  const parent = path.resolve('.astro');
  fs.mkdirSync(parent, { recursive: true });
  const base = fs.mkdtempSync(path.join(parent, 'audit-test-'));
  t.after(() => {
    if (path.dirname(base) === parent && path.basename(base).startsWith('audit-test-')) {
      fs.rmSync(base, { recursive: true, force: true });
    }
  });
  const root = path.join(base, 'project');
  for (const dir of [
    'src/content/notes',
    'src/data',
    'src/layouts',
    'src/pages/notes/category',
    'src/pages/projects',
    'src/pages/picks',
    'src/components',
    'public/assets/articles/Tools',
    'public/assets/icons',
    imageDir,
  ]) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  }
  return {
    root,
    write(rel, content) {
      const target = path.join(root, rel);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
      return target;
    },
    writeManagedImage(bytes = Buffer.from('RIFF\x1a\x00\x00\x00WEBPVP8L\x0e\x00\x00\x00/\x00\x00\x00\x00\x00', 'binary')) {
      const name = imageKey(bytes);
      const target = path.join(root, imageDir, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, bytes);
      return { name, bytes, url: imagePrefix + name };
    },
  };
}

test('CSS URLs resolve against their stylesheet and respect the deployment prefix and filename case', t => {
  const fx = createFixture(t);
  fx.write('dist/index.html', '<body data-base="/aurora"></body>');
  fx.write('dist/assets/字 体.woff2', 'test');
  fx.write('dist/_astro/site.css', [
    '@font-face{src:url("../assets/字%20体.woff2?v=1")}',
    'a{background:url("/aurora/assets/字 体.woff2");mask:url(#shape)}',
    'b{background:url(data:image/png;base64,abc);content:"url(no.png)"}',
    'c{background:url(/assets/wrong.png)}',
    'd{background:url(missing.png)}',
    'e{--image:url("../assets/字 体.WOFF2")}',
  ].join('\n'));
  const { issues } = auditDist({ root: fx.root, outDir: path.join(fx.root, 'dist'), base: '/aurora' });
  assert.deepEqual(issues.map(i => [i.file, i.line, i.column]), [
    ['dist/_astro/site.css', 4, 14], ['dist/_astro/site.css', 5, 14], ['dist/_astro/site.css', 6, 11],
  ]);
  assert.match(issues[0].reason, /部署路径/);
  assert.match(issues[1].reason, /_astro\/missing.png/);
  assert.match(issues[2].reason, /大小写/);
});

test('source checks locate repeated, reserved and invalid chapter IDs and support stable Markdown links', async t => {
  const fx = createFixture(t);
  seedHealthyWorkspace(fx);
  const rel = 'src/content/notes/anchor-test.md';
  const raw = makeNote({ body: [
    '## 开始 {#start}', '[开始](#start)', '### 重复 {#start}', '## 保留 {#part3}', '## 无效 {#Bad ID}',
  ].join('\n') });
  fx.write(rel, raw);
  const result = await auditSource(fx.root);
  const problems = result.issues.filter(i => i.file === rel);
  assert.deepEqual(problems.map(i => i.line), ['### 重复', '## 保留', '## 无效'].map(
    title => raw.split('\n').findIndex(line => line.startsWith(title)) + 1));
  assert.match(problems[0].reason, /重复/);
});

function makeNote({
  title = '测试笔记：章节检查',
  rawTitle = '测试笔记',
  shortTitle = '测试短题',
  dir = 'tools',
  date = '2026-12-31',
  minutes = 5,
  intro = '一篇用于自动检查回归测试的笔记。',
  draft = false,
  featuredOrder,
  body = '## 第一章\n\n正文段落。\n',
} = {}) {
  const lines = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `rawTitle: ${JSON.stringify(rawTitle)}`,
    `shortTitle: ${JSON.stringify(shortTitle)}`,
    `dir: ${JSON.stringify(dir)}`,
    `date: ${JSON.stringify(date)}`,
    `minutes: ${minutes}`,
    `intro: ${JSON.stringify(intro)}`,
  ];
  if (draft) lines.push('draft: true');
  if (featuredOrder !== undefined) lines.push(`featuredOrder: ${featuredOrder}`);
  lines.push('---', '', body);
  return lines.join('\n');
}

function makeSiteTs({
  tracks = [
    { id: 'java', title: 'Java 后端', goal: 'Java', desc: 'Java', ids: ['java-core'], optional: ['ai-rag'] },
    { id: 'ai', title: 'AI 应用', goal: 'AI', desc: 'AI', ids: ['ai-rag'], optional: [] },
    { id: 'database', title: '数据库与缓存', goal: 'DB', desc: 'DB', ids: [], optional: [] },
    { id: 'tools', title: '开发工具', goal: 'Tools', desc: 'Tools', ids: ['git-guide', 'draft-note'], optional: [] },
  ],
  projects = [
    {
      id: 'interview',
      title: '知链睿答',
      type: '智能面试平台',
      stack: 'Spring AI',
      question: '异步生成报告',
      posts: ['ai-rag', 'draft-note'],
      intro: '项目简介',
      steps: ['切分'],
      detail: '技术细节',
      footStack: 'Java 21',
    },
  ],
  sourceNotes = [
    ['repo-one', '示例仓库', '仓库说明', 'git-guide'],
    ['repo-draft', '草稿关联仓库', '撤稿后自动隐藏笔记链接', 'draft-note'],
  ],
  picks = [
    {
      id: 'spring-ai',
      name: 'Spring AI',
      subtitle: 'AI 框架',
      category: 'AI编程',
      year: 2026,
      url: 'https://spring.io/projects/spring-ai',
      summary: '推荐摘要',
      shareHref: '/picks/spring-ai',
      guide: {
        lead: '导语',
        steps: [{ title: '01', body: '步骤' }],
        tips: '提示',
        related: ['ai-rag', 'draft-note'],
        project: 'interview',
        repo: 'repo-one',
      },
    },
    {
      id: 'draft-tool',
      name: 'Draft Tool',
      subtitle: '草稿工具',
      category: '效率开发',
      year: 2026,
      url: 'https://example.com',
      summary: '分享链接指向已撤回草稿时优雅回退',
      shareHref: '/notes/draft-note',
    },
  ],
  devlogs = [
    {
      date: '2026-12-31',
      tag: 'AI 工程',
      source: '测试',
      title: '短记',
      issue: '问题',
      fix: '修复',
      link: '/notes/ai-rag#part1-0',
      label: '看小节',
    },
  ],
  toolboxLink = '/notes/git-guide#part1',
  nowLink = '/projects/interview',
  goalLink = '/picks/spring-ai',
  wechatQr = '/assets/wechat-qr.webp',
} = {}) {
  return [
    'export const SHELVES = [',
    "  { id: 'java', title: 'Java 后端', hint: 'Java' },",
    "  { id: 'ai', title: 'AI 应用', hint: 'AI' },",
    "  { id: 'database', title: '数据库与缓存', hint: 'DB' },",
    "  { id: 'tools', title: '开发工具', hint: 'Tools' },",
    '];',
    `export const TRACKS = ${JSON.stringify(tracks, null, 2)};`,
    `export const PROJECTS = ${JSON.stringify(projects, null, 2)};`,
    `export const SOURCE_NOTES = ${JSON.stringify(sourceNotes, null, 2)};`,
    `export const PICKS_DATA = ${JSON.stringify(picks, null, 2)};`,
    `export const DEVLOGS = ${JSON.stringify(devlogs, null, 2)};`,
    `export const PROFILE = { email: 'a@example.com', brandTag: 'github.com/vcsos', github: 'https://github.com/vcsos', githubHandle: 'vcsos', wechatQr: ${JSON.stringify(wechatQr)}, wechatHint: '提示' };`,
    `export const TOOLBOX = [{ group: '开发', items: 'Git', link: ${JSON.stringify(toolboxLink)}, label: 'Git' }];`,
    `export const NOW_DATA = { updated: '2027-01', status: '状态', focus: [{ title: '聚焦', detail: '说明', link: ${JSON.stringify(nowLink)}, label: '项目' }], reading: [] };`,
    `export const GOALS_DATA = { year: '2027', updated: '2027-01', motto: '目标', items: [{ tag: '基建', status: '进行中', title: '建设', detail: '详情', link: ${JSON.stringify(goalLink)}, label: '推荐' }] };`,
    'export function shelfById(id: string) { return SHELVES.find(s => s.id === id); }',
    '',
  ].join('\n');
}

function seedHealthyWorkspace(fx, { base = '/' } = {}) {
  const pubImg = fx.writeManagedImage(Buffer.from('published-webp-content-1'));
  const draftImg = fx.writeManagedImage(Buffer.from('draft-only-webp-content-2'));
  fx.write('public/assets/mark.svg', '<svg></svg>');
  fx.write('public/assets/wechat-qr.webp', 'qr');
  fx.write('public/assets/articles/Tools/图 1.webp', 'legacy-space-cn');
  fx.write('public/assets/articles/Tools/draft-legacy.webp', 'legacy-draft-only');

  fx.write(
    'src/content/notes/git-guide.md',
    makeNote({
      title: 'Git 指南：快照与分支',
      dir: 'tools',
      date: '2026-12-30',
      featuredOrder: 2,
      body: [
        '开头导言在首个二级标题之前，阅读器会自动生成导读章节 #part0。',
        '',
        '![中文空格配图](</assets/articles/Tools/图 1.webp> "图一")',
        '![编码配图](/assets/articles/Tools/%E5%9B%BE%201.webp?v=2#view)',
        `![托管图片][managed]`,
        '',
        `[managed]: ${pubImg.url}`,
        '',
        '```md',
        '![代码块示例不触发检查](/assets/articles/missing-in-fence.webp)',
        '[错链示例](/notes/non-existent#part99)',
        '![[unconverted-in-fence.png]]',
        '```',
        '',
        '行内代码 `![](/assets/articles/missing-inline.webp)` 也应跳过。',
        '',
        "## NULL 和 '' 的区别",
        '',
        '测试 smartypants 引号转换章节与跨篇草稿降级链接：[撤稿文章](/notes/draft-note#part0) 与 [外站](https://unreachable.invalid/doc)。',
        '',
      ].join('\n'),
    }),
  );

  fx.write(
    'src/content/notes/ai-rag.md',
    makeNote({
      title: 'RAG 检索增强',
      dir: 'ai',
      date: '2026-12-31',
      featuredOrder: 1,
      body: [
        '## 为什么需要切分',
        '',
        '回到 [本篇小节](#part1-0) 或 [Git 章节](/notes/git-guide?from=rag#part1)。',
        '',
        '## 混合检索实践',
        '',
        '### 召回与重排',
        '',
        '小节正文。',
        '',
      ].join('\n'),
    }),
  );

  fx.write(
    'src/content/notes/java-core.md',
    makeNote({
      title: 'Java 核心笔记',
      dir: 'java',
      date: '2026-12-28',
      body: '## 并发与锁\n\n正文。\n',
    }),
  );

  // Draft note with its own managed & legacy images (also referenced by tracks/projects/templates)
  fx.write(
    'src/content/notes/draft-note.md',
    [
      '---',
      'draft: true',
      'dir: "tools"',
      '---',
      '',
      '## 草稿首章',
      '',
      `![](${draftImg.url})`,
      '![](/assets/articles/Tools/%E5%9B%BE%201.webp)',
      '![](/assets/articles/Tools/draft-legacy.webp)',
      '',
    ].join('\n'),
  );

  fx.write('src/data/site.ts', makeSiteTs());
  fx.write(
    'src/layouts/BaseLayout.astro',
    [
      '---',
      "import { withBase } from '../utils/paths';",
      '---',
      '<html><body><a class="skip" href="#main">跳至内容</a><main id="main"><slot /></main></body></html>',
    ].join('\n'),
  );
  fx.write(
    'src/pages/about.astro',
    [
      '---',
      'const canLink = (_href: string) => true;',
      'const withBase = (href: string) => href;',
      '---',
      '<p>中文前缀测试列号<a href={canLink(\'/notes/draft-note#part0\') ? withBase(\'/notes/draft-note#part0\') : undefined}>草稿安全降级</a><TextLink href="/notes/ai-rag#part1-0">RAG</TextLink></p>',
      '<template id="wechat"><img id="modal-title" src={withBase(\'/assets/wechat-qr.webp\')} alt="二维码" /></template>',
    ].join('\n'),
  );

  // Build synthetic dist matching root or subpath deployment
  const prefix = base === '/' ? '' : base.replace(/\/$/, '');
  const p = u => (prefix + u) || '/';

  const shellHtml = (bodyInner, extraIds = '') =>
    `<!doctype html><html lang="zh-CN"><head><link rel="icon" href="${p('/assets/mark.svg')}"></head><body data-base="${base}"><a href="#main">跳过</a><nav><a href="${p('/')}">首页</a><a href="${p('/notes')}">笔记</a><a href="${p('/paths')}">路线</a><a href="${p('/projects')}">项目</a><a href="${p('/picks')}">推荐</a><a href="${p('/about')}">关于</a></nav><main id="main">${extraIds}${bodyInner}</main></body></html>`;

  function readerHtml(id, chapters, sectionsHtml, knowledgeHtml = '') {
    const toc = chapters.map((t, i) => `<a data-part="${i}" href="#part${i}">${t}</a>`).join('');
    const boot = JSON.stringify({ note: { id }, chapters, chapterIds: chapters.map((_, i) => 'part' + i) });
    return shellHtml(
      `<div class="reading"><article><div class="chapter-list"><div class="toc-tree">${toc}</div></div>${sectionsHtml}${knowledgeHtml}</article><aside class="right"><div class="toc-tree">${toc}</div></aside><script type="application/json" id="reader-boot-data">${boot}</script></div>`,
    );
  }

  const [devlogAnchor] = devlogAnchors([{ date: '2026-12-31', tag: 'AI 工程', source: '测试', title: '短记', issue: '问题', fix: '修复', link: '/notes/ai-rag#part1-0', label: '看小节' }]);

  fx.write('dist/assets/mark.svg', '<svg></svg>');
  fx.write('dist/assets/wechat-qr.webp', 'qr');
  fx.write('dist/assets/articles/Tools/图 1.webp', 'legacy-space-cn');
  fx.write('dist/assets/articles/Tools/draft-legacy.webp', 'legacy-draft-only');
  fx.write(`dist/assets/articles/obsidian/${pubImg.name}`, pubImg.bytes);

  fx.write('dist/index.html', shellHtml(`<a href="${p('/notes/ai-rag')}#part1-0">精选</a>`));
  fx.write('dist/404.html', shellHtml(`<a href="${p('/')}">回首页</a>`));
  fx.write('dist/notes/index.html', shellHtml(`<a href="${p('/notes/git-guide')}">Git</a>`));
  for (const cat of ['java', 'ai', 'database', 'tools']) {
    fx.write(`dist/notes/category/${cat}/index.html`, shellHtml(`<a href="${p('/notes')}">全部</a>`));
  }
  fx.write('dist/paths/index.html', shellHtml('<details id="java"></details><details id="ai"></details><details id="tools"></details>'));
  fx.write('dist/projects/index.html', shellHtml(`<a href="${p('/projects/interview')}">知链睿答</a>`));
  fx.write('dist/projects/interview/index.html', shellHtml(`<a href="${p('/notes/ai-rag')}#part1">关联</a>`));
  fx.write('dist/opensource/index.html', shellHtml(`<a href="${p('/notes/git-guide')}">Git</a>`));
  fx.write('dist/devlog/index.html', shellHtml(`<section id="${devlogAnchor}"><a href="${p('/notes/ai-rag')}#part1-0">短记</a></section>`));
  fx.write('dist/picks/index.html', shellHtml(`<a href="${p('/picks/spring-ai')}">使用分享</a>`));
  fx.write('dist/picks/spring-ai/index.html', shellHtml(`<a href="${p('/projects/interview')}">项目</a>`));
  fx.write(
    'dist/about/index.html',
    shellHtml(
      `<a>草稿文字保留但无 href</a><template id="wechat"><h2 id="modal-title">微信</h2><img src="${p('/assets/wechat-qr.webp')}" alt=""></template>`,
    ),
  );
  fx.write('dist/now/index.html', shellHtml(`<a href="${p('/goals')}">目标</a>`));
  fx.write('dist/goals/index.html', shellHtml(`<a href="${p('/now')}">目前工作</a>`));

  // Reader pages: notice smartypants ” in git-guide part1 heading!
  fx.write(
    'dist/notes/git-guide/index.html',
    readerHtml(
      'git-guide',
      ['导读', "NULL 和 '' 的区别"],
      [
        `<section class="chapter" id="part0"><h2>导读</h2><p><img src="${p('/assets/articles/Tools/%E5%9B%BE%201.webp')}"><img src="${p(pubImg.url)}"></p></section>`,
        `<section class="chapter" id="part1"><h2>NULL 和 ” 的区别</h2><p><a>撤稿文章</a> <a href="https://unreachable.invalid/doc">外站</a></p></section>`,
      ].join(''),
      `<section class="knowledge-links"><div data-knowledge-group="tracks"><a href="${p('/paths')}#tools">Tools</a></div><div data-knowledge-group="backlinks"><a href="${p('/notes/ai-rag')}">RAG</a></div><div data-knowledge-group="repos"><a href="https://github.com/vcsos/repo-one">repo-one</a></div></section>`,
    ),
  );
  fx.write(
    'dist/notes/ai-rag/index.html',
    readerHtml(
      'ai-rag',
      ['为什么需要切分', '混合检索实践'],
      [
        `<section class="chapter" id="part0"><h2>为什么需要切分</h2><p><a href="#part1-0">小节</a> <a href="${p('/notes/git-guide')}?from=rag#part1">Git</a></p></section>`,
        `<section class="chapter" id="part1"><h2>混合检索实践</h2><h3 id="part1-0">召回与重排</h3><p>内容</p></section>`,
      ].join(''),
      `<section class="knowledge-links"><div data-knowledge-group="projects"><a class="related" href="${p('/projects/interview')}">知链睿答</a></div><div data-knowledge-group="tracks"><a href="${p('/paths')}#java">Java</a><a href="${p('/paths')}#ai">AI</a></div><div data-knowledge-group="picks"><a href="${p('/picks/spring-ai')}">Spring AI</a></div><div data-knowledge-group="devlogs"><a href="${p('/devlog')}#${devlogAnchor}">短记</a></div></section>`,
    ),
  );
  fx.write(
    'dist/notes/java-core/index.html',
    readerHtml(
      'java-core',
      ['并发与锁'],
      `<section class="chapter" id="part0"><h2>并发与锁</h2><p>正文</p></section>`,
      `<section class="knowledge-links"><div data-knowledge-group="tracks"><a href="${p('/paths')}#java">Java</a></div></section>`,
    ),
  );

  return { pubImg, draftImg };
}

async function syncIndicesAndPrune(fx) {
  const src = await auditSource(fx.root);
  const { searchPayload } = await import('../scripts/lib/search.mjs');
  const payload = JSON.stringify(searchPayload(src.noteIndex, src.site));
  fx.write('public/search-index.json', payload);
  if (fs.existsSync(path.join(fx.root, 'dist'))) {
    fx.write('dist/search-index.json', payload);
    excludePrivateCopies(path.join(fx.root, 'dist'), src.noteIndex, fx.root);
  }
}

test('healthy workspace passes with drafts, Chinese/space URLs, smartypants quotes, code-fence skips and subpath base', async t => {
  for (const base of ['/', '/aurora']) {
    const fx = createFixture(t);
    seedHealthyWorkspace(fx, { base });
    await syncIndicesAndPrune(fx);

    const res = await runAudit({
      root: fx.root,
      outDir: path.join(fx.root, 'dist'),
      base,
      checkSource: true,
      checkIndex: true,
      checkDist: true,
    });
    assert.deepEqual(
      res.issues.map(i => i.message),
      [],
      `Expected zero issues for base=${base}`,
    );
    assert.equal(res.ok, true);
  }
});

test('source audit catches duplicate IDs (reporting both files), reserved category ID, and frontmatter line offsets', async t => {
  const fx = createFixture(t);
  seedHealthyWorkspace(fx);

  // 1. Duplicate ID across nested directories (even when one is a draft)
  fx.write('src/content/notes/nested/git-guide.md', '---\ndraft: true\n---\n重复 ID 草稿\n');
  // 2. Reserved ID 'category'
  fx.write('src/content/notes/category.md', '---\ndraft: true\n---\n保留名\n');
  // 3. Multi-line CRLF frontmatter + broken inline link, broken image, and broken reference definition
  const brokenLines = [
    '---',                                          // line 1
    'title: "定位测试"',                            // line 2
    'rawTitle: "定位测试"',                         // line 3
    'shortTitle: "定位"',                           // line 4
    'dir: "tools"',                                 // line 5
    'date: "2026-12-31"',                           // line 6
    'minutes: 4',                                   // line 7
    'intro: "测试补齐 frontmatter 行号。"',          // line 8
    '---',                                          // line 9
    '',                                             // line 10
    '## 第一节',                                    // line 11
    '',                                             // line 12
    '```md',                                        // line 13
    '![代码围栏内不报错](/assets/articles/nope.webp)', // line 14
    '```',                                          // line 15
    '',                                             // line 16
    '前置文字 [失效链接](/notes/no-such-note) 后续',  // line 17 (col 6 is '[')
    '![丢失旧图](/assets/articles/Tools/missing.webp)', // line 18 (col 1)
    '![引用式错图][bad-ref]',                       // line 19
    '',                                             // line 20
    '[bad-ref]: /assets/articles/tools/图%201.webp', // line 21 (case mismatch Tools vs tools!)
  ];
  fx.write('src/content/notes/offset-check.md', brokenLines.join('\r\n'));

  const res = await auditSource(fx.root);
  const byFile = file => res.issues.filter(i => i.file === file);

  const dupIssues = byFile('src/content/notes/nested/git-guide.md');
  assert.equal(dupIssues.length, 1);
  assert.match(dupIssues[0].message, /src\/content\/notes\/nested\/git-guide\.md:1:1/);
  assert.match(dupIssues[0].reason, /src\/content\/notes\/git-guide\.md/);

  const catIssues = byFile('src/content/notes/category.md');
  assert.equal(catIssues.length, 1);
  assert.match(catIssues[0].reason, /category/);

  const offsetIssues = byFile('src/content/notes/offset-check.md');
  assert.equal(offsetIssues.length, 3, offsetIssues.map(i => i.message).join('\n'));
  assert.deepEqual(
    offsetIssues.map(i => [i.line, i.column, i.target]),
    [
      [17, 6, '/notes/no-such-note'],
      [18, 1, '/assets/articles/Tools/missing.webp'],
      [21, 1, '/assets/articles/tools/图%201.webp'],
    ],
  );
  assert.match(offsetIssues[2].reason, /大小写/);
});

test('source audit detects missing or corrupt managed WebP hashes and invalid frontmatter fields', async t => {
  const fx = createFixture(t);
  const { pubImg } = seedHealthyWorkspace(fx);

  // Corrupt the managed WebP bytes so SHA-256 no longer matches filename
  fs.writeFileSync(path.join(fx.root, imageDir, pubImg.name), 'tampered-webp-bytes');

  // Invalid schema field on line 7
  fx.write(
    'src/content/notes/bad-schema.md',
    [
      '---',
      'title: "字段错误"',
      'rawTitle: "字段错误"',
      'shortTitle: "字段"',
      'dir: "tools"',
      'date: "2026-12-31"',
      'minutes: -5',
      'intro: "负分钟数"',
      '---',
      '## 正文',
    ].join('\n'),
  );

  const res = await auditSource(fx.root);
  const corrupt = res.issues.find(i => i.file === 'src/content/notes/git-guide.md');
  assert.ok(corrupt, 'Expected corrupt managed WebP to be caught');
  assert.equal(corrupt.line, 18); // [managed]: /assets/articles/obsidian/<hash>.webp
  assert.match(corrupt.reason, /损坏|哈希/);

  const schemaErr = res.issues.find(i => i.file === 'src/content/notes/bad-schema.md');
  assert.ok(schemaErr, 'Expected frontmatter schema error');
  assert.equal(schemaErr.line, 7);
  assert.equal(schemaErr.target, 'minutes');
});

test('association & Astro template audit catches invalid IDs, cross-category main tracks, missing anchors and UTF-8 columns', async t => {
  const fx = createFixture(t);
  seedHealthyWorkspace(fx);

  fx.write(
    'src/data/site.ts',
    makeSiteTs({
      tracks: [
        // Main track 'java' puts an 'ai' note ('ai-rag') -> cross-category error; plus missing ID
        { id: 'java', title: 'Java 后端', goal: 'G', desc: 'D', ids: ['ai-rag', 'ghost-note'], optional: ['ai-rag'] },
      ],
      projects: [
        {
          id: 'interview',
          title: '知链睿答',
          type: '平台',
          stack: 'S',
          question: 'Q',
          posts: ['deleted-post'],
          intro: 'I',
          steps: [],
          detail: 'D',
          footStack: 'F',
        },
      ],
      sourceNotes: [['repo-one', '仓库', '说明', 'typo-repo-note']],
      picks: [
        {
          id: 'no-guide-tool',
          name: 'No Guide',
          subtitle: 'Sub',
          category: 'AI编程',
          year: 2026,
          url: 'https://example.com',
          summary: 'Sum',
          shareHref: '/picks/no-guide-tool',
        },
        {
          id: 'spring-ai',
          name: 'Spring AI',
          subtitle: 'Sub',
          category: 'AI编程',
          year: 2026,
          url: 'https://spring.io',
          summary: 'Sum',
          shareHref: '/picks/spring-ai',
          guide: {
            lead: 'L',
            steps: [],
            tips: 'T',
            related: ['missing-rel'],
            project: 'bad-proj',
            repo: 'bad-repo',
          },
        },
      ],
      devlogs: [
        {
          date: '2026-12-31',
          tag: 'AI',
          source: 'S',
          title: 'T',
          issue: 'I',
          fix: 'F',
          link: '/notes/ai-rag#part99',
          label: '缺失章节锚点',
        },
      ],
    }),
  );

  // Astro template with multi-byte Chinese prefix on the exact same line to verify UTF-8 byte -> char column conversion
  const line5 = '<p>前缀汉字测试列号<a href={canLink(\'/notes/typo-in-guard\') ? withBase(\'/notes/ai-rag#part88\') : undefined}>静默过滤深链</a><a href={withBase(\'/notes/draft-note\')}>未隐藏草稿</a></p>';
  fx.write(
    'src/pages/about.astro',
    [
      '---',
      'const canLink = (_s: string) => false;',
      'const withBase = (s: string) => s;',
      '---',
      line5,
    ].join('\n'),
  );

  const res = await auditSource(fx.root);
  const siteFields = new Set(res.issues.filter(i => i.file === 'src/data/site.ts').map(i => i.field));
  for (const expectedField of [
    'TRACKS[0].ids[0]',
    'TRACKS[0].ids[1]',
    'TRACKS[0].optional[0]',
    'PROJECTS[0].posts[0]',
    'SOURCE_NOTES[0][3]',
    'PICKS_DATA[0].shareHref',
    'PICKS_DATA[1].guide.related[0]',
    'PICKS_DATA[1].guide.project',
    'PICKS_DATA[1].guide.repo',
    'DEVLOGS[0].link',
  ]) {
    assert.ok(siteFields.has(expectedField), `Expected site.ts error at ${expectedField}, got: ${[...siteFields].join(', ')}`);
  }

  const astroIssues = res.issues.filter(i => i.file === 'src/pages/about.astro');
  assert.equal(astroIssues.length, 3, astroIssues.map(i => i.message).join('\n'));
  assert.deepEqual(
    astroIssues.map(i => [i.line, i.column, i.target]),
    [
      [5, line5.indexOf("'/notes/typo-in-guard'") + 1, '/notes/typo-in-guard'],
      [5, line5.indexOf("'/notes/ai-rag#part88'") + 1, '/notes/ai-rag#part88'],
      [5, line5.indexOf("'/notes/draft-note'") + 1, '/notes/draft-note'],
    ],
  );
});

test('dist audit catches broken links, missing anchors, template-only IDs, heading drift, draft leaks and subpath escapes', async t => {
  const fx = createFixture(t);
  seedHealthyWorkspace(fx, { base: '/aurora' });
  await syncIndicesAndPrune(fx);

  // Inject various dist defects:
  // 1) Link escaping subpath '/aurora' (missing withBase), link to ID only inside <template>, and broken image case
  fx.write(
    'dist/about/index.html',
    [
      '<!doctype html><html><body data-base="/aurora"><main id="main">',
      '<a href="/notes/git-guide">漏了子路径前缀</a>',
      '<a href="#only-in-tpl">指向 template 内部 id</a>',
      '<img src="/aurora/assets/articles/tools/%E5%9B%BE%201.webp" alt="">',
      '<template id="t"><div id="only-in-tpl">隐藏</div></template>',
      '</main></body></html>',
    ].join('\n'),
  );

  // 2) Reader heading / anchor mismatch in ai-rag
  fx.write(
    'dist/notes/ai-rag/index.html',
    [
      '<!doctype html><html><body data-base="/aurora"><main id="main"><article>',
      '<section class="chapter" id="part0"><h2>被篡改的标题</h2></section>',
      '<section class="chapter" id="part1"><h2>混合检索实践</h2><h3 id="wrong-sub">召回与重排</h3></section>',
      '</article><script type="application/json" id="reader-boot-data">{"note":{"id":"ai-rag"},"chapters":["为什么需要切分","混合检索实践"]}</script></main></body></html>',
    ].join('\n'),
  );

  // 3) Leaked draft page in dist
  fx.write('dist/notes/draft-note/index.html', '<!doctype html><html><body data-base="/aurora"><main id="main"></main></body></html>');

  const src = await auditSource(fx.root);
  const distRes = auditDist({
    root: fx.root,
    outDir: path.join(fx.root, 'dist'),
    base: '/aurora',
    sourceResult: src,
  });

  const msgs = distRes.issues.map(i => i.message).join('\n');
  assert.match(msgs, /dist\/about\/index\.html:2:4 \[\/notes\/git-guide\] 链接超出部署路径 \/aurora/);
  assert.match(msgs, /dist\/about\/index\.html:3:4 \[#only-in-tpl\] 当前页面缺少锚点 #only-in-tpl/);
  assert.match(msgs, /dist\/about\/index\.html:4:6 .*大小写不匹配/);
  assert.match(msgs, /dist\/index\.html:1:352 \[\/aurora\/notes\/ai-rag#part1-0\] 目标页面 dist\/notes\/ai-rag\/index\.html 缺少锚点 #part1-0/);
  assert.match(msgs, /dist\/notes\/ai-rag\/index\.html:2:37 \[被篡改的标题\] 章节 #part0 标题与源文件/);
  assert.match(msgs, /dist\/notes\/ai-rag\/index\.html:3:52 \[wrong-sub\] 三级标题锚点编号错误，预期为 #part1-0/);
  assert.match(msgs, /dist\/notes\/draft-note\/index\.html:1:1 \[draft-note\] 草稿文章/);
});

test('search index audit and CLI exit non-zero on stale chapters, featured order, draft leak or broken jump href', async t => {
  const fx = createFixture(t);
  seedHealthyWorkspace(fx);
  await syncIndicesAndPrune(fx);

  // Mutate public/search-index.json with pretty formatting to test exact JSON line/column reporting
  const stale = JSON.parse(fs.readFileSync(path.join(fx.root, 'public/search-index.json'), 'utf8'));
  stale.featuredIds = ['git-guide', 'ai-rag']; // wrong order
  stale.notes[0].chapterTitles = ['旧章节标题']; // stale chapters & mismatched sections length
  stale.picks[0].href = '/notes/ai-rag#part99'; // broken jump anchor
  stale.repos[1][3] = 'draft-note'; // leaked draft ID in repo association
  fx.write('public/search-index.json', JSON.stringify(stale, null, 2));

  const src = await auditSource(fx.root);
  const idxIssues = auditSearchFile({
    root: fx.root,
    file: 'public/search-index.json',
    sourceResult: src,
  });

  const fields = idxIssues.map(i => i.field);
  assert.ok(fields.includes('featuredIds[0]'), fields.join(', '));
  assert.ok(fields.includes('notes[0].chapterTitles'), fields.join(', '));
  assert.ok(fields.includes('picks[0].href'), fields.join(', '));
  assert.ok(fields.includes('repos[1][3]'), fields.join(', '));
  assert.ok(idxIssues.every(i => i.file === 'public/search-index.json' && i.line > 1));

  // Verify CLI exit code = 1 on stale index, then exit code = 0 after refreshing
  const cliScript = path.resolve('scripts/audit.mjs');
  const failRun = spawnSync(process.execPath, [cliScript, '--index'], {
    cwd: fx.root,
    encoding: 'utf8',
  });
  assert.equal(failRun.status, 1);
  assert.match(failRun.stderr, /public\/search-index\.json:\d+:\d+/);

  await syncIndicesAndPrune(fx);
  const okRun = spawnSync(process.execPath, [cliScript], {
    cwd: fx.root,
    encoding: 'utf8',
  });
  assert.equal(okRun.status, 0, okRun.stderr);
  assert.match(okRun.stdout, /发布前检查通过/);
});
