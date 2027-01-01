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
import { simulateRagChunks } from '../src/utils/labs-sim.ts';
import { safeJsonHtml } from '../src/utils/paths.ts';
import {
  RESPONSIVE_WIDTH,
  extractMarkdownArticleImages,
  isResponsiveRasterPath,
  responsiveVariantName,
  responsiveVariantUrl,
} from '../src/utils/responsive-images.ts';
import { checkReadingMinutes, estimateReadingMinutes, estimateReadingStats } from '../src/utils/reading-time.ts';
import { buildTagGroups } from '../src/utils/series-tags.ts';
import { auditSource } from '../scripts/lib/audit/source.mjs';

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
  assert.ok(projects.items.some(p => p.id === 'aurora'));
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
  const glossary = readGlossaryIndex(process.cwd()).items;
  const changelog = readChangelogIndex(process.cwd()).items;
  const ids = new Set();
  for (const term of glossary) {
    assert.ok(term.id && !ids.has(term.id), `duplicate or empty glossary id: ${term.id}`);
    ids.add(term.id);
    assert.ok(term.data.term.length > 0 && term.data.summary.length > 0 && term.data.intuition.length > 0);
  }
  assert.ok(glossary.length >= 15);

  assert.ok(changelog.length >= 5);
  for (const entry of changelog) {
    assert.match(entry.data.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(entry.data.highlights.length > 0);
  }

  const chunks = simulateRagChunks('0123456789abcdefghij0123456789abcdefghij', 16, 4);
  assert.ok(chunks.length >= 3);
  assert.equal(chunks[0].overlapLen, 0);
  assert.equal(chunks[1].overlapLen, 4);
  assert.equal(chunks[1].text.slice(0, 4), chunks[0].text.slice(-4));

  const noteIndex = readNoteIndex(process.cwd());
  const payload = searchPayload(noteIndex, liveSite, process.cwd());
  assert.equal(payload.glossary.length, glossary.length);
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
  assert.match(readerCss, /\.plate,\.chapter p:has\(>img\),\.chapter p:has\(>a>img\)\{[^}]*align-items:center[^}]*margin-inline:auto/, 'article images and .plate must center horizontally');
  assert.match(readerCss, /\.illustration,\.chapter img\{[^}]*width:auto[^}]*margin-inline:auto/, 'article images must center with width:auto and margin-inline:auto');
  const pagesCss = fs.readFileSync(path.resolve('src/styles/pages.css'), 'utf8');
  assert.match(pagesCss, /:is\(\.case-story,\.case-markdown,\.til-body,\.cheatsheet-body,\.letter-body,\.changelog-md,\.logs section\) :is\(\.plate,p:has\(>img\),p:has\(>a>img\)\)\{[^}]*align-items:center/, 'all Markdown image paragraphs must center horizontally');
  assert.match(pagesCss, /:is\(\.case-story,\.case-markdown,\.til-body,\.cheatsheet-body,\.letter-body,\.changelog-md,\.logs section\) img:not\(\.object\)\{[^}]*margin-inline:auto/, 'all Markdown body images must center horizontally');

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
  for (const name of ['lab-rag.svg', 'lab-redis.svg', 'lab-sse.svg', 'aurora.svg']) {
    const svg = fs.readFileSync(path.resolve('public/assets/icons', name), 'utf8');
    assert.match(svg, /viewBox="0 0 128 128"/, `${name} must use 128x128 viewBox`);
    assert.match(svg, /stroke="#152134"/, `${name} must use #152134 ink stroke`);
    assert.match(svg, /stroke-width="3\.1"/, `${name} must use 3.1 main stroke width`);
    assert.match(svg, /<pattern id="h"[^>]*rotate\(35\)/, `${name} must include 35deg hatching pattern`);
    assert.match(svg, /fill="#EDF3F8"/, `${name} must use #EDF3F8 hatching base`);
    assert.match(svg, /#235DA3/, `${name} must include #235DA3 accent blue`);
  }
  for (const diagram of ['architecture-ink.svg', 'evolution-ink.svg']) {
    const svg = fs.readFileSync(path.resolve('public/assets/articles/aurora', diagram), 'utf8');
    assert.match(svg, /stroke="#152134"/, `${diagram} must use #152134 ink stroke`);
    assert.match(svg, /<pattern id="h"[^>]*rotate\(35\)/, `${diagram} must include 35deg hatching pattern`);
    assert.match(svg, /fill="#EDF3F8"/, `${diagram} must use #EDF3F8 hatching base`);
    assert.match(svg, /#235DA3/, `${diagram} must include #235DA3 accent blue`);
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

  const baseLayout = fs.readFileSync(path.resolve('src/layouts/BaseLayout.astro'), 'utf8');
  assert.match(baseLayout, /@fontsource-variable\/noto-sans-sc/, 'BaseLayout must load self-hosted @fontsource Noto Sans SC');
  const postLayout = fs.readFileSync(path.resolve('src/layouts/PostLayout.astro'), 'utf8');
  assert.match(postLayout, /@fontsource-variable\/noto-serif-sc/, 'PostLayout must load self-hosted @fontsource Noto Serif SC');
  assert.doesNotMatch(postLayout, /MiSans/, 'PostLayout must not expose removed MiSans option');
  assert.equal(fs.existsSync(path.resolve('public/assets/fonts/MiSans-Regular.otf')), false, 'MiSans-Regular.otf must be removed');
  assert.equal(fs.existsSync(path.resolve('scripts/build_fonts.py')), false, 'legacy Python font script must be removed');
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

test('deployment security ignores secrets and configures aauroral.cn SEO/RSS/sitemap', () => {
  const gitignore = fs.readFileSync(path.resolve('.gitignore'), 'utf8');
  assert.match(gitignore, /^\.env\.\*$/m, '.gitignore must ignore .env.* files (including .env.deploy)');
  assert.match(gitignore, /^!\.env\.deploy\.example$/m, '.gitignore should allow safe .env.deploy.example template');
  assert.match(gitignore, /^\*\.pem$/m, '.gitignore must ignore TLS/SSH *.pem keys');
  assert.match(gitignore, /^\*\.key$/m, '.gitignore must ignore TLS/SSH *.key files');

  const envExample = fs.readFileSync(path.resolve('.env.deploy.example'), 'utf8');
  assert.match(envExample, /DEPLOY_HOST=your-server-ip-or-host/, '.env.deploy.example must only contain placeholder host');
  assert.match(envExample, /DEPLOY_DIR=\/var\/www\/aauroral\.cn/);

  const astroConfig = fs.readFileSync(path.resolve('astro.config.mjs'), 'utf8');
  assert.match(astroConfig, /site:\s*'https:\/\/aauroral\.cn'/, 'astro.config.mjs must configure production site URL');

  const baseLayout = fs.readFileSync(path.resolve('src/layouts/BaseLayout.astro'), 'utf8');
  assert.match(baseLayout, /rel="canonical"/, 'BaseLayout must emit canonical link');
  assert.match(baseLayout, /application\/rss\+xml/, 'BaseLayout must advertise RSS feed');
  assert.match(baseLayout, /property="og:title"/, 'BaseLayout must emit Open Graph tags');
  assert.match(baseLayout, /application\/ld\+json/, 'BaseLayout must support JSON-LD structured data');

  const postLayout = fs.readFileSync(path.resolve('src/layouts/PostLayout.astro'), 'utf8');
  assert.match(postLayout, /'@type': 'Article'/, 'PostLayout must emit Article JSON-LD');
  assert.match(postLayout, /'@type': 'BreadcrumbList'/, 'PostLayout must emit BreadcrumbList JSON-LD');

  for (const rel of [
    'src/pages/robots.txt.ts',
    'src/pages/sitemap.xml.ts',
    'src/pages/rss.xml.ts',
    'docs/deploy/nginx-aauroral.conf',
    'docs/deploy/Caddyfile',
    'scripts/deploy-server.ps1',
    '.github/workflows/ci.yml',
  ]) {
    assert.ok(fs.existsSync(path.resolve(rel)), `${rel} must exist`);
  }

  const nginx = fs.readFileSync(path.resolve('docs/deploy/nginx-aauroral.conf'), 'utf8');
  assert.match(nginx, /server_tokens off;/);
  assert.match(nginx, /map \$http_user_agent \$aurora_bad_bot/);
  assert.match(nginx, /ssl_reject_handshake on;/);
  assert.match(nginx, /server_name aauroral\.cn;/);
  assert.match(nginx, /error_page 404 \/404\.html;/);
  assert.match(nginx, /location \^~ \/_astro\//, 'bundled Astro assets and @fontsource WOFF2 slices must use ^~ /_astro/');
  assert.match(nginx, /valid_referers none blocked aauroral\.cn \*\.aauroral\.cn;/, 'article images must enable hotlink protection');
  assert.match(nginx, /Content-Security-Policy/);
  assert.match(nginx, /Permissions-Policy/);
  assert.match(nginx, /limit_req_zone\s+\$binary_remote_addr\s+zone=aurora_page/);
  assert.match(nginx, /limit_req_status\s+429;/);
  assert.match(nginx, /immutable/);

  const initSh = fs.readFileSync(path.resolve('docs/deploy/init-nginx-acme.sh'), 'utf8');
  assert.match(initSh, /--harden-host/);
  assert.match(initSh, /fail2ban/);
  assert.match(initSh, /\[nginx-limit-req\]/);
  assert.match(initSh, /unattended-upgrades/);

  const escapedJson = safeJsonHtml({ title: '</script><!--&-->\u2028\u2029' });
  assert.doesNotMatch(escapedJson, /<\/script>|<!--|[<>&\u2028\u2029]/);
  assert.deepEqual(JSON.parse(escapedJson), { title: '</script><!--&-->\u2028\u2029' });

  const deployPs1 = fs.readFileSync(path.resolve('scripts/deploy-server.ps1'), 'utf8');
  assert.match(deployPs1, /git ls-files -- \$relEnv/, 'deploy script must guard against tracked .env.deploy');
  assert.doesNotMatch(deployPs1, /\b\d{1,3}(?:\.\d{1,3}){3}\b/, 'deploy script must not hardcode IP addresses');

  const distRobots = path.resolve('dist/robots.txt');
  const distSitemap = path.resolve('dist/sitemap.xml');
  const distRss = path.resolve('dist/rss.xml');
  if (fs.existsSync(distRobots) && fs.existsSync(distSitemap) && fs.existsSync(distRss)) {
    const robotsTxt = fs.readFileSync(distRobots, 'utf8');
    assert.match(robotsTxt, /Sitemap:\s*https:\/\/aauroral\.cn\/sitemap\.xml/);
    assert.match(robotsTxt, /User-agent:\s*GPTBot\s*\r?\nDisallow:\s*\//);
    assert.match(robotsTxt, /User-agent:\s*Bytespider\s*\r?\nDisallow:\s*\//);
    assert.doesNotMatch(robotsTxt, /Disallow:\s*\/study\//);
    assert.match(robotsTxt, /Disallow:\s*\/search-index\.json/);
    const sitemapXml = fs.readFileSync(distSitemap, 'utf8');
    assert.match(sitemapXml, /<loc>https:\/\/aauroral\.cn\/<\/loc>/);
    assert.match(sitemapXml, /<loc>https:\/\/aauroral\.cn\/notes\/java-concurrency\/<\/loc>/);
    const rssXml = fs.readFileSync(distRss, 'utf8');
    assert.match(rssXml, /<rss version="2\.0"/);
    assert.match(rssXml, /https:\/\/aauroral\.cn\/rss\.xml/);
  }
});

test('P1 enhancements: speculation rules, responsive srcset, extended JSON-LD, footer RSS, slim site.ts and Biome', () => {
  const baseLayout = fs.readFileSync(path.resolve('src/layouts/BaseLayout.astro'), 'utf8');
  assert.match(baseLayout, /type="speculationrules"/, 'BaseLayout must embed native speculation rules');

  const footer = fs.readFileSync(path.resolve('src/components/Footer.astro'), 'utf8');
  assert.match(footer, /href=\{withBase\('\/rss\.xml'\)\}>RSS<\/a>/, 'Footer must include visible RSS link');

  const homePage = fs.readFileSync(path.resolve('src/pages/index.astro'), 'utf8');
  assert.match(homePage, /'@type': 'WebSite'/, 'Homepage must emit WebSite JSON-LD');
  assert.match(homePage, /'@type': 'Person'/, 'Homepage must emit Person JSON-LD');

  const devlogDetail = fs.readFileSync(path.resolve('src/pages/devlog/[id].astro'), 'utf8');
  assert.match(devlogDetail, /'@type': 'TechArticle'/, 'Devlog detail page must emit TechArticle JSON-LD');
  const cheatsheetDetail = fs.readFileSync(path.resolve('src/pages/cheatsheets/[id].astro'), 'utf8');
  assert.match(cheatsheetDetail, /'@type': 'TechArticle'/, 'Cheatsheet detail page must emit TechArticle JSON-LD');

  assert.equal(isResponsiveRasterPath('/assets/articles/AI_Agent/SSE/assets/SSE概念.webp'), true);
  assert.equal(isResponsiveRasterPath('/assets/mark.svg'), false);
  assert.equal(isResponsiveRasterPath('/assets/articles/responsive/abc-800w.webp'), false);
  assert.match(responsiveVariantName('/assets/articles/demo.webp'), new RegExp(`^[0-9a-f]{16}-${RESPONSIVE_WIDTH}w\\.webp$`));
  assert.ok(responsiveVariantUrl('/assets/articles/demo.webp').startsWith('/assets/articles/responsive/'));
  assert.deepEqual(
    extractMarkdownArticleImages('![a](/assets/articles/a.webp)\n\n![b](/assets/mark.svg)'),
    ['/assets/articles/a.webp'],
  );

  // Legacy migrated static data arrays are removed from src/data/site.ts and src/data/
  assert.equal('PROJECTS' in liveSite, false, 'legacy PROJECTS array must be removed from src/data/site.ts');
  assert.equal('DEVLOGS' in liveSite, false, 'legacy DEVLOGS array must be removed from src/data/site.ts');
  assert.equal('PICKS_DATA' in liveSite, false, 'legacy PICKS_DATA array must be removed from src/data/site.ts');
  assert.equal('GOALS_DATA' in liveSite, false, 'legacy GOALS_DATA object must be removed from src/data/site.ts');
  assert.equal(fs.existsSync(path.resolve('src/data/glossary.ts')), false, 'legacy src/data/glossary.ts must be removed');
  assert.equal(fs.existsSync(path.resolve('src/data/changelog.ts')), false, 'legacy src/data/changelog.ts must be removed');
  assert.ok(fs.existsSync(path.resolve('biome.json')), 'biome.json must exist');

  if (fs.existsSync(path.resolve('dist/index.html'))) {
    const indexHtml = fs.readFileSync(path.resolve('dist/index.html'), 'utf8');
    assert.match(indexHtml, /<script type="speculationrules">/, 'dist/index.html must include speculation rules');
    assert.match(indexHtml, /"@type":"WebSite"/, 'dist/index.html must include WebSite JSON-LD');
    assert.match(indexHtml, /href="\/rss\.xml">RSS<\/a>/, 'dist/index.html must include footer RSS link');

    const sseHtml = fs.readFileSync(path.resolve('dist/notes/sse-websocket/index.html'), 'utf8');
    assert.match(sseHtml, /loading="eager"[^>]*fetchpriority="high"/, 'first article image must set eager + fetchpriority=high');
    assert.match(sseHtml, /loading="lazy"/, 'subsequent article images must stay loading=lazy');
    assert.match(sseHtml, /srcset="\/assets\/articles\/responsive\/[0-9a-f]{16}-800w\.webp 800w,/, 'wide article images must emit 800w srcset');
  }
});

test('cross-collection tag aggregation, reading-time estimation and source validation work end-to-end', async () => {
  const { notes } = readNoteIndex(process.cwd());
  const devlogs = readDevlogIndex(process.cwd());
  const cheatsheets = readCheatsheetIndex(process.cwd());

  const groups = buildTagGroups(notes, devlogs.items, cheatsheets.items);
  const redisGroup = groups.find(g => g.tag === 'Redis');
  assert.ok(redisGroup, 'Redis tag group must exist');
  assert.ok(redisGroup.notes.length >= 1, 'Redis tag must aggregate notes');
  assert.ok(redisGroup.devlogs.length >= 1, 'Redis tag must aggregate devlogs');
  assert.ok(redisGroup.cheatsheets.length >= 1, 'Redis tag must aggregate cheatsheets');
  assert.equal(
    redisGroup.total,
    redisGroup.notes.length + redisGroup.devlogs.length + redisGroup.cheatsheets.length,
  );

  const cssGroup = groups.find(g => g.tag === 'CSS');
  assert.ok(cssGroup && cssGroup.devlogs.length >= 1 && cssGroup.notes.length === 0, 'devlog-only tag CSS must be aggregated');

  // Reading time estimation: Chinese chars + English words + fenced code lines
  const sampleMd = [
    '## 示例章节',
    '',
    '这是一段用于测试中文字数统计的技术说明。'.repeat(20),
    '',
    '```java',
    ...Array.from({ length: 60 }, (_, i) => `int value${i} = ${i};`),
    '```',
  ].join('\n');
  const stats = estimateReadingStats(sampleMd);
  assert.ok(stats.cjkChars >= 360, 'should count Chinese characters accurately');
  assert.equal(stats.codeLines, 60, 'should count non-empty fenced code block lines');
  assert.equal(stats.minutes, estimateReadingMinutes(sampleMd));
  assert.ok(stats.minutes >= 3, 'prose + 60 code lines should estimate >= 3 minutes');
  assert.equal(checkReadingMinutes(stats.minutes, stats).ok, true);
  assert.equal(checkReadingMinutes(99, stats).ok, false);

  await withTempDir(async root => {
    const vaultDir = path.join(root, 'vault');
    fs.mkdirSync(vaultDir, { recursive: true });
    fs.mkdirSync(path.join(root, 'src/content/notes'), { recursive: true });
    fs.mkdirSync(path.join(root, 'public'), { recursive: true });

    const mdFile = path.join(vaultDir, 'auto-minutes.md');
    fs.writeFileSync(mdFile, `# 自动估算阅读时长\n\n${sampleMd}\n`, 'utf8');
    const imported = await importNote(mdFile, { vault: vaultDir, dir: 'java', draft: false }, root);
    assert.equal(imported.data.minutes, stats.minutes, 'importNote should auto-estimate minutes when omitted');
    assert.equal(imported.readingStats?.codeLines, 60);

    // Explicit minutes overridden only when recalcMinutes is true
    const explicitFile = path.join(vaultDir, 'explicit-minutes.md');
    fs.writeFileSync(explicitFile, `---\ntitle: 手动时长\nminutes: 99\n---\n\n${sampleMd}\n`, 'utf8');
    const kept = await importNote(explicitFile, { vault: vaultDir, dir: 'java', draft: true }, root);
    assert.equal(kept.data.minutes, 99);
    const recalced = await importNote(
      explicitFile,
      { vault: vaultDir, dir: 'java', draft: true, update: true, recalcMinutes: true },
      root,
    );
    assert.equal(recalced.data.minutes, stats.minutes);

    // Source audit catches grossly mismatched minutes on published note
    const badNote = path.join(root, 'src/content/notes/bad-minutes.md');
    fs.writeFileSync(
      badNote,
      [
        '---',
        'title: 极短文章',
        'rawTitle: 极短文章',
        'shortTitle: 极短文章',
        'dir: tools',
        'date: 2027-01-01',
        'minutes: 60',
        'intro: 测试过大的阅读时长会被源审计拦截。',
        'draft: false',
        '---',
        '',
        '## 正文',
        '',
        '只有一句话。',
      ].join('\n'),
      'utf8',
    );
    const sourceAudit = await auditSource(root);
    assert.ok(
      sourceAudit.issues.some(i => i.location.includes('bad-minutes.md') && i.reason.includes('预计阅读时长')),
      'auditSource should flag grossly mismatched reading minutes',
    );
  });

  if (fs.existsSync(path.resolve('dist/tags/Redis/index.html'))) {
    const redisTagHtml = fs.readFileSync(path.resolve('dist/tags/Redis/index.html'), 'utf8');
    assert.match(redisTagHtml, /data-tag-group="notes"/);
    assert.match(redisTagHtml, /data-tag-group="devlogs"/);
    assert.match(redisTagHtml, /data-tag-group="cheatsheets"/);
    assert.ok(fs.existsSync(path.resolve('dist/tags/CSS/index.html')), 'devlog-only tag page CSS must be built');
    const sitemapXml = fs.readFileSync(path.resolve('dist/sitemap.xml'), 'utf8');
    assert.match(sitemapXml, /<loc>https:\/\/aauroral\.cn\/tags\/CSS\/<\/loc>/);
  }
});
