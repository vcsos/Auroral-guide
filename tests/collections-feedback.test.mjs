import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  readAllPublishedFiles,
  readChangelogIndex,
  readCheatsheetIndex,
  readDevlogIndex,
  readGlossaryIndex,
  readNoteIndex,
  readOpensourceIndex,
  readPageIndex,
  readPickIndex,
  readProjectIndex,
} from '../scripts/lib/collection.mjs';
import { changeState } from '../scripts/lib/write-note.mjs';
import { importNote } from '../scripts/lib/import-note.mjs';
import { searchPayload } from '../scripts/lib/search.mjs';
import { buildKnowledgeGraph } from '../src/utils/knowledge-graph.ts';
import {
  buildFeedbackAnchorUrl,
  buildFeedbackDraft,
  buildGitHubIssueUrl,
  buildMailtoUrl,
  normalizeRepoSlug,
} from '../src/utils/feedback.ts';
import * as liveSite from '../src/data/site.ts';
import { GLOSSARY_TERMS } from '../src/data/glossary.ts';
import { CHANGELOG_ENTRIES } from '../src/data/changelog.ts';
import { simulateRagChunks } from '../src/utils/labs-sim.ts';

async function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-p4-'));
  try {
    return await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('live workspace loads devlogs, projects and cheatsheets Markdown collections', () => {
  const devlogs = readDevlogIndex(process.cwd());
  const projects = readProjectIndex(process.cwd());
  const cheatsheets = readCheatsheetIndex(process.cwd());

  assert.ok(devlogs.items.length >= 7, 'should have at least 7 migrated devlogs');
  assert.ok(projects.items.some(p => p.id === 'interview'));
  assert.ok(projects.items.some(p => p.id === 'auth'));
  assert.ok(cheatsheets.items.some(c => c.id === 'git-commands'));
  assert.ok(cheatsheets.items.some(c => c.id === 'redis-commands'));

  const noteIndex = readNoteIndex(process.cwd());
  const graph = buildKnowledgeGraph(noteIndex.notes, {
    ...liveSite,
    DEVLOGS: devlogs.items.map(d => ({ ...d.data, id: d.id })),
    PROJECTS: projects.items.map(p => ({ ...p.data, id: p.id })),
  });
  const redisKnowledge = graph.get('redis-core');
  assert.ok(redisKnowledge, 'redis-core should exist in knowledge graph');
  assert.ok(
    redisKnowledge.devlogs.some(d => d.title.includes('旧值')),
    'redis-core should associate with devlog via related field',
  );

  const payload = searchPayload(noteIndex, liveSite, process.cwd());
  assert.equal(payload.devlogs.length, devlogs.items.length);
  assert.equal(payload.cheatsheets.length, cheatsheets.items.length);
  assert.ok(payload.devlogs.every(d => typeof d.id === 'string' && d.id.length > 0));
});

test('Obsidian importer supports devlog, cheatsheet, project and note series/tags options', async () => {
  await withTempDir(async root => {
    const vaultDir = path.join(root, 'vault');
    fs.mkdirSync(vaultDir, { recursive: true });
    fs.mkdirSync(path.join(root, 'src/content/notes'), { recursive: true });
    fs.mkdirSync(path.join(root, 'public'), { recursive: true });

    const srcNote = path.join(vaultDir, 'til-cache.md');
    fs.writeFileSync(
      srcNote,
      [
        '---',
        'title: 为什么删除缓存后仍有旧值',
        'date: 2027-01-02',
        'tags:',
        '  - Redis',
        '  - Java',
        '---',
        '',
        '## 遇到的问题',
        '',
        '修改权限后，部分用户仍然读到旧缓存。',
        '',
        '## 解决方法',
        '',
        '采用 Cache-Aside 搭配延迟双删，并设置合理 TTL 兜底。',
      ].join('\n'),
      'utf8',
    );

    const devlogRes = await importNote(
      srcNote,
      {
        vault: vaultDir,
        type: 'devlog',
        id: 'redis-stale-demo',
        tag: 'Java 与缓存',
        related: ['redis-core'],
        draft: false,
      },
      root,
    );
    assert.equal(devlogRes.type, 'devlog');
    assert.equal(devlogRes.file, 'src/content/devlogs/redis-stale-demo.md');

    const devlogs = readDevlogIndex(root);
    assert.equal(devlogs.items.length, 1);
    assert.equal(devlogs.items[0].id, 'redis-stale-demo');
    assert.deepEqual(devlogs.items[0].data.tags, ['Redis', 'Java']);
    assert.deepEqual(devlogs.items[0].data.related, ['redis-core']);

    const sheetSrc = path.join(vaultDir, 'docker-sheet.md');
    fs.writeFileSync(
      sheetSrc,
      '# Docker 常用命令速查\n\n## 容器管理\n\n```bash\ndocker ps -a\n```\n',
      'utf8',
    );
    const sheetRes = await importNote(
      sheetSrc,
      {
        vault: vaultDir,
        type: 'cheatsheet',
        id: 'docker-commands',
        dir: 'tools',
        tags: ['Docker', '运维'],
        date: '2027-01-02',
        draft: false,
      },
      root,
    );
    assert.equal(sheetRes.file, 'src/content/cheatsheets/docker-commands.md');
    const sheets = readCheatsheetIndex(root);
    assert.equal(sheets.items.length, 1);
    assert.equal(sheets.items[0].data.dir, 'tools');

    const noteSrc = path.join(vaultDir, 'series-note.md');
    fs.writeFileSync(
      noteSrc,
      '# Redis 缓存一致性实践\n\n## 核心思路\n\n先更新数据库再删除缓存。\n',
      'utf8',
    );
    const noteRes = await importNote(
      noteSrc,
      {
        vault: vaultDir,
        type: 'note',
        id: 'redis-consistency-demo',
        dir: 'database',
        series: 'mysql-and-redis',
        seriesOrder: 3,
        difficulty: 'intermediate',
        tags: ['Redis', '缓存一致性'],
        date: '2027-01-02',
        draft: false,
      },
      root,
    );
    assert.equal(noteRes.file, 'src/content/notes/redis-consistency-demo.md');
    const notes = readNoteIndex(root);
    assert.equal(notes.notes.length, 1);
    assert.equal(notes.notes[0].data.series, 'mysql-and-redis');
    assert.equal(notes.notes[0].data.seriesOrder, 3);
    assert.equal(notes.notes[0].data.difficulty, 'intermediate');
    assert.deepEqual(notes.notes[0].data.tags, ['Redis', '缓存一致性']);
  });
});

test('article feedback helpers build draft, GitHub Issue URL and private-repo fallback cleanly', () => {
  assert.equal(normalizeRepoSlug('https://github.com/vcsos/aurora-guide.git'), 'vcsos/aurora-guide');
  assert.equal(normalizeRepoSlug(''), '');
  assert.equal(normalizeRepoSlug('invalid slug'), '');

  assert.equal(
    buildFeedbackAnchorUrl('https://aurora.example/notes/redis-core#old', 'cache-consistency'),
    'https://aurora.example/notes/redis-core#cache-consistency',
  );

  const draft = buildFeedbackDraft({
    title: 'Redis 核心知识',
    noteId: 'redis-core',
    chapterTitle: '缓存一致性',
    chapterId: 'cache-consistency',
    pageUrl: 'https://aurora.example/notes/redis-core',
    type: '事实或代码错误',
    detail: '延迟双删示例代码缺少异常处理说明。',
  });
  assert.equal(draft.subject, '[文章纠错] Redis 核心知识 - 缓存一致性');
  assert.match(draft.body, /文章标题：Redis 核心知识/);
  assert.match(draft.body, /页面地址：https:\/\/aurora\.example\/notes\/redis-core#cache-consistency/);
  assert.match(draft.body, /延迟双删示例代码缺少异常处理说明。/);

  const issueUrl = buildGitHubIssueUrl('vcsos/aurora-guide', draft.subject, draft.body);
  assert.ok(issueUrl.startsWith('https://github.com/vcsos/aurora-guide/issues/new?title='));
  assert.equal(buildGitHubIssueUrl('', draft.subject, draft.body), '');

  const mailto = buildMailtoUrl('auroral.life@outlook.com', draft.subject, draft.body);
  assert.ok(mailto.startsWith('mailto:auroral.life@outlook.com?subject='));
});

test('glossary, changelog and RAG chunk simulator stay valid and indexed', () => {
  const ids = new Set();
  for (const term of GLOSSARY_TERMS) {
    assert.ok(term.id && !ids.has(term.id), `duplicate or empty glossary id: ${term.id}`);
    ids.add(term.id);
    assert.ok(term.term.length > 0 && term.summary.length > 0 && term.intuition.length > 0);
  }
  assert.ok(GLOSSARY_TERMS.length >= 15);

  assert.ok(CHANGELOG_ENTRIES.length >= 4);
  for (const entry of CHANGELOG_ENTRIES) {
    assert.match(entry.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(entry.highlights.length > 0);
  }

  const chunks = simulateRagChunks('0123456789abcdefghij0123456789abcdefghij', 16, 4);
  assert.ok(chunks.length >= 3);
  assert.equal(chunks[0].overlapLen, 0);
  assert.equal(chunks[1].overlapLen, 4);
  assert.equal(chunks[1].text.slice(0, 4), chunks[0].text.slice(-4));

  const noteIndex = readNoteIndex(process.cwd());
  const payload = searchPayload(noteIndex, liveSite, process.cwd());
  assert.equal(payload.glossary.length, GLOSSARY_TERMS.length);
});

test('reader layout preserves wide reading column, CSS cascade order and distinct Aa width steps', () => {
  const layout = fs.readFileSync(path.resolve('src/layouts/PostLayout.astro'), 'utf8');
  const readerCss = fs.readFileSync(path.resolve('src/styles/reader.css'), 'utf8');
  const styleCss = fs.readFileSync(path.resolve('src/styles/style.css'), 'utf8');

  const baseIdx = layout.indexOf("import BaseLayout from './BaseLayout.astro'");
  const readerCssIdx = layout.indexOf("import '../styles/reader.css'");
  assert.ok(baseIdx >= 0 && readerCssIdx > baseIdx, 'BaseLayout must be imported before reader.css');
  assert.doesNotMatch(layout, /class="reading\s+wrap"|class="wrap\s+reading"/, '.reading must not combine with .wrap');
  assert.match(layout, /<div class="reading">/, 'PostLayout should render standalone .reading container');
  assert.match(readerCss, /\.reading\{[^}]*margin-inline:auto/, '.reading must center itself with margin-inline:auto');

  const token = name => {
    const m = styleCss.match(new RegExp(`${name}:\\s*(\\d+)px`));
    assert.ok(m, `missing token ${name}`);
    return Number(m[1]);
  };
  const comfort = token('--reader-comfort');
  const standard = token('--reader-standard');
  const centerMax = token('--reading-center-max');
  const readingMax = token('--reading-max');
  const wrapMax = token('--wrap-max');
  assert.ok(readingMax > wrapMax, 'reading container max must exceed standard .wrap max');
  assert.ok(comfort < standard && standard < centerMax, 'Aa comfort < standard < full width gradient must hold');
});

test('all five migrated Markdown collections load cleanly and support Obsidian import', async () => {
  const glossary = readGlossaryIndex(process.cwd());
  const changelog = readChangelogIndex(process.cwd());
  const picks = readPickIndex(process.cwd());
  const opensource = readOpensourceIndex(process.cwd());
  const pages = readPageIndex(process.cwd());

  assert.ok(glossary.items.length >= 18);
  assert.ok(changelog.items.length >= 5);
  assert.ok(picks.items.length >= 8);
  assert.ok(opensource.items.length >= 4);
  assert.ok(pages.byId.has('about') && pages.byId.has('now') && pages.byId.has('goals'));

  await withTempDir(async root => {
    const vaultDir = path.join(root, 'vault');
    fs.mkdirSync(vaultDir, { recursive: true });
    fs.mkdirSync(path.join(root, 'src/content/notes'), { recursive: true });
    fs.mkdirSync(path.join(root, 'public'), { recursive: true });

    const gFile = path.join(vaultDir, 'rerank.md');
    fs.writeFileSync(
      gFile,
      '---\nterm: Rerank\nfullName: 精排重排序\nintuition: 先粗召回前 50 条，再用交叉编码器挑出最准的 5 条。\n---\n\n用交叉编码器对向量召回的候选片段重新打分排序。\n',
      'utf8',
    );
    const gRes = await importNote(gFile, { vault: vaultDir, type: 'glossary', id: 'rerank', dir: 'ai', draft: false }, root);
    assert.equal(gRes.file, 'src/content/glossary/rerank.md');
    assert.equal(readGlossaryIndex(root).items.length, 1);

    const cFile = path.join(vaultDir, 'v4-6.md');
    fs.writeFileSync(cFile, '# 全部内容集合迁移\n\n- 迁移技术词典、更新记录、精选推荐、开源项目与关于单页。\n', 'utf8');
    const cRes = await importNote(cFile, { vault: vaultDir, type: 'changelog', id: 'v4-6', version: 'v4.6', draft: false }, root);
    assert.equal(cRes.file, 'src/content/changelog/v4-6.md');
    assert.equal(readChangelogIndex(root).items[0].data.version, 'v4.6');

    const pFile = path.join(vaultDir, 'biome.md');
    fs.writeFileSync(pFile, '---\nurl: https://biomejs.dev/\ncategory: 效率开发\n---\n# Biome\n\n极速前端格式化与 Lint 工具。\n', 'utf8');
    const pRes = await importNote(pFile, { vault: vaultDir, type: 'pick', id: 'biome', draft: false }, root);
    assert.equal(pRes.file, 'src/content/picks/biome.md');
    assert.equal(readPickIndex(root).items[0].data.name, 'Biome');

    const oFile = path.join(vaultDir, 'demo-repo.md');
    fs.writeFileSync(oFile, '# Demo 仓库\n\n示例开源仓库简介。\n', 'utf8');
    const oRes = await importNote(oFile, { vault: vaultDir, type: 'opensource', id: 'demo-repo', draft: false }, root);
    assert.equal(oRes.file, 'src/content/opensource/demo-repo.md');
    assert.equal(readOpensourceIndex(root).items[0].data.repo, 'demo-repo');
  });
});

test('lab SVG illustrations strictly follow Aurora technical ink & hatching spec', () => {
  for (const name of ['lab-rag.svg', 'lab-redis.svg', 'lab-sse.svg']) {
    const svg = fs.readFileSync(path.resolve('public/assets/icons', name), 'utf8');
    assert.match(svg, /viewBox="0 0 128 128"/, `${name} must use 128x128 viewBox`);
    assert.match(svg, /stroke="#152134"/, `${name} must use #152134 ink stroke`);
    assert.match(svg, /stroke-width="3\.1"/, `${name} must use 3.1 main stroke width`);
    assert.match(svg, /<pattern id="h"[^>]*rotate\(35\)/, `${name} must include 35deg hatching pattern`);
    assert.match(svg, /fill="#EDF3F8"/, `${name} must use #EDF3F8 hatching base`);
    assert.match(svg, /#235DA3/, `${name} must include #235DA3 accent blue`);
  }
  const pagesCss = fs.readFileSync(path.resolve('src/styles/pages.css'), 'utf8');
  const labsTs = fs.readFileSync(path.resolve('src/scripts/labs.ts'), 'utf8');
  assert.match(pagesCss, /\.lab-deck-track\{[^}]*position:relative/, '.lab-deck-track must establish positioning context');
  assert.doesNotMatch(pagesCss, /scroll-snap-stop:always/, '.lab-card must not block multi-slide jumps with scroll-snap-stop:always');
  assert.match(labsTs, /target\.offsetLeft\s*-\s*first\.offsetLeft/, 'slideLeft must subtract first slide offsetLeft');
});

test('footer filing slot loads standalone HTML and strips comments cleanly', () => {
  const htmlFile = path.resolve('src/data/footer-filing.html');
  assert.ok(fs.existsSync(htmlFile), 'src/data/footer-filing.html must exist');
  const raw = fs.readFileSync(htmlFile, 'utf8');
  assert.match(raw, /beian\.miit\.gov\.cn/, 'footer-filing.html should include ICP filing template comments');

  const footerAstro = fs.readFileSync(path.resolve('src/components/Footer.astro'), 'utf8');
  assert.match(footerAstro, /footer-filing\.html\?raw/, 'Footer.astro must import standalone footer-filing.html');
  assert.match(footerAstro, /class="foot-filing"/, 'Footer.astro must render .foot-filing slot');

  const fontsPy = fs.readFileSync(path.resolve('scripts/build_fonts.py'), 'utf8');
  assert.match(fontsPy, /"data\/\*\.html"/, 'build_fonts.py must scan src/data/*.html for filing characters');
  assert.match(fontsPy, /"content\/\*\*\/\*\.md"/, 'build_fonts.py must scan all 9 Markdown collections');
  assert.match(fontsPy, /"files-all"/, 'build_fonts.py must query files-all for published filtering');
});

test('all-collection CLI helpers list all published files and toggle draft state across collections', async () => {
  const allPublished = readAllPublishedFiles(process.cwd());
  assert.ok(allPublished.length >= 60, `expected >= 60 published markdown files across 9 collections, got ${allPublished.length}`);
  assert.ok(allPublished.some(f => f.startsWith('src/content/devlogs/')));
  assert.ok(allPublished.some(f => f.startsWith('src/content/glossary/')));
  assert.ok(allPublished.some(f => f.startsWith('src/content/pages/')));

  await withTempDir(async root => {
    const vaultDir = path.join(root, 'vault');
    fs.mkdirSync(vaultDir, { recursive: true });
    fs.mkdirSync(path.join(root, 'src/content/notes'), { recursive: true });
    fs.mkdirSync(path.join(root, 'public'), { recursive: true });

    const src = path.join(vaultDir, 'til-draft.md');
    fs.writeFileSync(src, '# 临时排查草稿\n\n## 问题\n\n记录一条草稿短记。\n', 'utf8');
    await importNote(src, { vault: vaultDir, type: 'devlog', id: 'til-draft', draft: true }, root);
    assert.equal(readDevlogIndex(root).items.length, 0);
    assert.equal(readDevlogIndex(root).drafts.length, 1);

    assert.equal(changeState('til-draft', false, root, 'devlog'), true);
    assert.equal(readDevlogIndex(root).items.length, 1);
    assert.equal(readDevlogIndex(root).drafts.length, 0);

    assert.equal(changeState('til-draft', true, root, 'devlog'), true);
    assert.equal(readDevlogIndex(root).items.length, 0);
    assert.equal(readDevlogIndex(root).drafts.length, 1);
  });
});
