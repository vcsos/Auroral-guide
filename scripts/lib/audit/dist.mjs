import { auditDiscovery } from './discovery.mjs';
import { hasSecrets, sensitivePath, trustedScripts, unsafeMarkup } from '../security.mjs';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { parse as parseHtml } from 'parse5';
import { parse as parseCss, walk as walkCss } from 'css-tree';
import { imageFiles, imagePrefix } from '../../../src/utils/note-images.ts';
import { extractMarkdownArticleImages, responsiveVariantName } from '../../../src/utils/responsive-images.ts';
import { buildKnowledgeGraph, devlogAnchors, hasKnowledge } from '../../../src/utils/knowledge-graph.ts';
import { buildSeriesGroups, buildTagGroups } from '../../../src/utils/series-tags.ts';
import { imageKey } from '../../../src/utils/read-image.ts';
import { privateImages } from '../publication.mjs';
import {
  createIssue,
  htmlReferences,
  inventoryOf,
  localTarget,
  location,
  normalizeBase,
  normalizeTypography,
  slash,
  walkHtml,
} from './files.mjs';

// A relative CSS URL resolves against the stylesheet, independent of the HTML route.
function verifyStylesheets(outDir, label, inventory, base, issues) {
  for (const file of inventory.list.filter(f => f.endsWith('.css'))) {
    const ast = parseCss(fs.readFileSync(path.join(outDir, file), 'utf8'), {
      positions: true,
      parseCustomProperty: true,
    });
    walkCss(ast, {
      visit: 'Url',
      enter({ value, loc }) {
        if (value.startsWith('#')) return;
        const where = `${label}/${file}:${loc.start.line}:${loc.start.column}`;
        try {
          const target = localTarget(value, '/' + file, base);
          if (!target) return;
          const rel = target.path.slice(1);
          if (inventory.exact.has(rel)) return;
          const actual = inventory.lower.get(rel.toLowerCase());
          issues.push(createIssue(where, value, actual
            ? 'CSS 资源路径大小写不匹配，实际文件为 ' + actual
            : 'CSS 资源不存在 ' + label + '/' + rel));
        } catch (error) {
          issues.push(createIssue(where, value, error.message));
        }
      },
    });
  }
}

function attrOf(node, name) {
  return node.attrs?.find(a => a.name === name)?.value;
}

function hasClass(node, cls) {
  const raw = attrOf(node, 'class');
  return raw ? raw.split(/\s+/).includes(cls) : false;
}

function textOf(node) {
  let out = '';
  for (const child of node.childNodes || []) {
    if (child.nodeName === '#text') out += child.value;
    else if (child.tagName && child.tagName !== 'button') out += textOf(child);
  }
  return out;
}

function nodeStartOffset(node) {
  return node.sourceCodeLocation?.startTag?.startOffset ?? node.sourceCodeLocation?.startOffset ?? 0;
}

export function detectConfiguredBase(root) {
  const cfgFile = path.resolve(root, 'astro.config.mjs');
  if (!fs.existsSync(cfgFile)) return null;
  const text = fs.readFileSync(cfgFile, 'utf8');
  const sf = ts.createSourceFile('astro.config.mjs', text, ts.ScriptTarget.Latest, true);
  let found = null;
  function visit(node) {
    if (
      ts.isPropertyAssignment(node) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) &&
      node.name.text === 'base' &&
      (ts.isStringLiteral(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer))
    ) {
      found = normalizeBase(node.initializer.text);
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);
  return found;
}

function routeInfoOfHtml(relInDist) {
  if (relInDist === 'index.html') {
    return { routes: ['/'], pageDir: '/' };
  }
  if (relInDist.endsWith('/index.html')) {
    const clean = '/' + relInDist.slice(0, -'/index.html'.length);
    return { routes: [clean, clean + '/'], pageDir: clean + '/' };
  }
  const withHtml = '/' + relInDist;
  const withoutHtml = withHtml.replace(/\.html$/, '');
  return { routes: [withHtml, withoutHtml], pageDir: withHtml };
}

function verifyExpectedOutputFiles({ root, outRel, distInv, noteIndex, site, extraCollections, outDir, issues }) {
  const requiredPages = [
    'index.html',
    '404.html',
    'notes/index.html',
    'paths/index.html',
    'projects/index.html',
    'opensource/index.html',
    'devlog/index.html',
    'picks/index.html',
    'about/index.html',
    'now/index.html',
    'goals/index.html',
  ];
  for (const endpoint of ['robots.txt', 'sitemap.xml', 'rss.xml']) {
    if (
      fs.existsSync(path.resolve(root, 'src/pages', `${endpoint}.ts`)) ||
      fs.existsSync(path.resolve(root, 'src/pages', `${endpoint}.js`))
    ) {
      requiredPages.push(endpoint);
    }
  }
  if (fs.existsSync(path.resolve(outDir, 'study/index.html')) || (site.SERIES && site.SERIES.length > 0)) {
    requiredPages.push('study/index.html', 'series/index.html', 'tags/index.html');
    for (const group of buildSeriesGroups(noteIndex.notes, site.SERIES)) {
      requiredPages.push(`series/${group.meta.id}/index.html`);
    }
    const publishedDevlogs = extraCollections?.devlogs?.present ? extraCollections.devlogs.published : [];
    const publishedCheatsheets = extraCollections?.cheatsheets?.present ? extraCollections.cheatsheets.published : [];
    const publishedTagGroups = buildTagGroups(noteIndex.notes, publishedDevlogs, publishedCheatsheets);
    const publishedTags = new Set(publishedTagGroups.map(tg => tg.tag));
    for (const tg of publishedTagGroups) {
      requiredPages.push(`tags/${tg.tag}/index.html`);
    }
    const draftTaggedItems = [
      ...noteIndex.drafts,
      ...(extraCollections?.devlogs?.present ? extraCollections.devlogs.drafts : []),
      ...(extraCollections?.cheatsheets?.present ? extraCollections.cheatsheets.drafts : []),
    ];
    for (const item of draftTaggedItems) {
      for (const rawTag of item.data?.tags || []) {
        const tag = String(rawTag).trim();
        if (!tag || publishedTags.has(tag)) continue;
        const leaked = `tags/${tag}/index.html`;
        if (distInv.exact.has(leaked)) {
          issues.push(createIssue(`${outRel}/${leaked}:1:1`, tag, `草稿独占标签 ${tag} 被意外输出到了构建目录`));
        }
      }
    }
  }
  for (const s of site.SHELVES || []) requiredPages.push(`notes/category/${s.id}/index.html`);
  const projectList = extraCollections?.projects?.present ? extraCollections.projects.published : site.PROJECTS || [];
  for (const p of projectList) requiredPages.push(`projects/${p.id}/index.html`);
  if (extraCollections?.devlogs?.present) {
    for (const d of extraCollections.devlogs.published) requiredPages.push(`devlog/${d.id}/index.html`);
    for (const d of extraCollections.devlogs.drafts) {
      const p = `devlog/${d.id}/index.html`;
      if (distInv.exact.has(p)) {
        issues.push(createIssue(`${outRel}/${p}:1:1`, d.id, `草稿短记 ${d.file} 被意外输出到了构建目录`));
      }
    }
  }
  if (extraCollections?.projects?.present) {
    for (const p of extraCollections.projects.drafts) {
      const out = `projects/${p.id}/index.html`;
      if (distInv.exact.has(out)) {
        issues.push(createIssue(`${outRel}/${out}:1:1`, p.id, `草稿项目 ${p.file} 被意外输出到了构建目录`));
      }
    }
  }
  if (extraCollections?.cheatsheets?.present) {
    requiredPages.push('cheatsheets/index.html');
    for (const c of extraCollections.cheatsheets.published) requiredPages.push(`cheatsheets/${c.id}/index.html`);
    for (const c of extraCollections.cheatsheets.drafts) {
      const out = `cheatsheets/${c.id}/index.html`;
      if (distInv.exact.has(out)) {
        issues.push(createIssue(`${outRel}/${out}:1:1`, c.id, `草稿速查表 ${c.file} 被意外输出到了构建目录`));
      }
    }
  }
  if (fs.existsSync(path.resolve(outDir, 'glossary/index.html'))) requiredPages.push('glossary/index.html');
  if (fs.existsSync(path.resolve(outDir, 'labs/index.html'))) requiredPages.push('labs/index.html');
  if (fs.existsSync(path.resolve(outDir, 'changelog/index.html'))) requiredPages.push('changelog/index.html');
  if (extraCollections?.picks?.present) {
    for (const item of extraCollections.picks.published) {
      const page = `picks/${item.id}/index.html`;
      if (item.data.guide || item.data.hasGuide) requiredPages.push(page);
      else if (distInv.exact.has(page)) {
        issues.push(createIssue(`${outRel}/${page}:1:1`, page, `未启用指南的推荐条目不应生成独立页面`));
      }
    }
    for (const draft of extraCollections.picks.drafts) {
      const page = `picks/${draft.id}/index.html`;
      if (distInv.exact.has(page)) {
        issues.push(createIssue(`${outRel}/${page}:1:1`, draft.id, `草稿精选推荐 ${draft.file} 被意外输出到了构建目录`));
      }
    }
  } else {
    for (const item of site.PICKS_DATA || []) {
      const page = `picks/${item.id}/index.html`;
      if (item.guide) requiredPages.push(page);
      else if (distInv.exact.has(page)) {
        issues.push(createIssue(`${outRel}/${page}:1:1`, page, `未配置 guide 的推荐条目不应生成独立页面`));
      }
    }
  }
  for (const note of noteIndex.notes) requiredPages.push(`notes/${note.id}/index.html`);

  for (const page of requiredPages) {
    if (!distInv.exact.has(page)) {
      issues.push(createIssue(`${outRel}:1:1`, `${outRel}/${page}`, '缺少预期的构建页面（构建产物可能不完整或已过期）'));
    }
  }

  // Ensure drafts and draft-only assets are never emitted into dist
  for (const draft of noteIndex.drafts) {
    const draftPage = `notes/${draft.id}/index.html`;
    if (distInv.exact.has(draftPage)) {
      issues.push(createIssue(`${outRel}/${draftPage}:1:1`, draft.id, `草稿文章 ${draft.file} 被意外输出到了构建目录`));
    }
  }

  const collections = Object.values(extraCollections || {});
  const images = {
    notes: [...noteIndex.notes, ...collections.flatMap(c => c.published)],
    drafts: [...noteIndex.drafts, ...collections.flatMap(c => c.drafts)],
  };
  const publishedManaged = new Set();
  for (const note of images.notes) {
    let names;
    try {
      names = imageFiles(note.body);
    } catch {
      continue;
    }
    for (const name of names) {
      publishedManaged.add(name);
      const relAsset = `assets/articles/obsidian/${name}`;
      if (!distInv.exact.has(relAsset)) {
        issues.push(createIssue(`${note.file}:1:1`, imagePrefix + name, `公开文章引用的托管图片未输出到 ${outRel}/${relAsset}`));
      } else {
        const bytes = fs.readFileSync(path.join(outDir, relAsset));
        if (imageKey(bytes) !== name) {
          issues.push(createIssue(`${outRel}/${relAsset}:1:1`, relAsset, '输出的托管图片已损坏或哈希与文件名不一致'));
        }
      }
    }
  }

  const publishedResponsive = new Set();
  const responsiveSources = [
    ...noteIndex.notes,
    ...(extraCollections?.projects?.present ? extraCollections.projects.published : []),
    ...(extraCollections?.devlogs?.present ? extraCollections.devlogs.published : []),
    ...(extraCollections?.cheatsheets?.present ? extraCollections.cheatsheets.published : []),
  ];
  for (const entry of responsiveSources) {
    for (const decodedUrl of extractMarkdownArticleImages(entry.body || '')) {
      publishedResponsive.add(responsiveVariantName(decodedUrl));
    }
  }

  for (const file of distInv.list) {
    if (file.startsWith('assets/articles/obsidian/')) {
      const name = file.slice('assets/articles/obsidian/'.length);
      if (!publishedManaged.has(name)) {
        issues.push(createIssue(`${outRel}/${file}:1:1`, file, '构建目录包含未被任何公开文章引用的托管图片（草稿图片泄漏或过期产物）'));
      }
    } else if (file.startsWith('assets/articles/responsive/')) {
      const name = file.slice('assets/articles/responsive/'.length);
      if (!publishedResponsive.has(name)) {
        issues.push(createIssue(`${outRel}/${file}:1:1`, file, '构建目录包含未被任何公开文章引用的响应式图片变体（草稿泄漏或过期产物）'));
      }
    }
  }

  const blockedLegacy = privateImages(images);
  for (const blockedUrl of blockedLegacy) {
    const rel = blockedUrl.replace(/^\/+/, '');
    if (distInv.exact.has(rel)) {
      issues.push(createIssue(`${outRel}/${rel}:1:1`, blockedUrl, '仅供草稿引用的旧版文章图片残留在构建目录中'));
    }
  }
}

function normalizeInternalHref(rawHref, pageDir, base) {
  const target = localTarget(rawHref, pageDir, base);
  if (!target) return null;
  const clean = target.path === '/' ? '/' : target.path.replace(/\/+$/, '');
  return clean + (target.hash ? '#' + target.hash : '');
}

function verifyKnowledgeSection(note, page, expected, effectiveBase, site, draftIds, issues) {
  const { relFile, raw, doc } = page;
  let articleNode = null;
  walkHtml(doc, (node, inTemplate) => {
    if (!inTemplate && node.tagName === 'article' && !articleNode) articleNode = node;
  });
  if (!articleNode) return;

  const sections = [];
  walkHtml(articleNode, (node, inTemplate) => {
    if (!inTemplate && node.tagName === 'section' && hasClass(node, 'knowledge-links')) {
      sections.push(node);
    }
  });

  const shouldShow = expected && hasKnowledge(expected);
  if (!shouldShow) {
    if (sections.length > 0) {
      issues.push(
        createIssue(
          location(relFile, raw, nodeStartOffset(sections[0])),
          'knowledge-links',
          `文章 ${note.id} 没有任何公开知识关联，不应渲染空的关联容器`,
        ),
      );
    }
    return;
  }

  if (sections.length === 0) {
    issues.push(
      createIssue(
        location(relFile, raw, nodeStartOffset(articleNode)),
        note.id,
        '阅读页缺少预期的知识关联区域 .knowledge-links',
      ),
    );
    return;
  }
  if (sections.length > 1) {
    issues.push(
      createIssue(
        location(relFile, raw, nodeStartOffset(sections[1])),
        'knowledge-links',
        '阅读页包含重复的知识关联区域 .knowledge-links',
      ),
    );
  }

  const rootSec = sections[0];
  const groupNodes = new Map();
  walkHtml(rootSec, (node, inTemplate) => {
    if (inTemplate) return;
    const g = attrOf(node, 'data-knowledge-group');
    if (g) {
      if (groupNodes.has(g)) {
        issues.push(createIssue(location(relFile, raw, nodeStartOffset(node)), g, `知识关联分组 ${g} 重复渲染`));
      } else {
        groupNodes.set(g, node);
      }
    }
  });

  const githubBase = String(site.PROFILE?.github || 'https://github.com/vcsos').replace(/\/+$/, '');
  const expectedByGroup = {
    projects: expected.projects.map(p => p.href),
    series: expected.series ? [expected.series.href] : [],
    tracks: expected.tracks.map(t => t.href),
    backlinks: expected.backlinks.map(n => `/notes/${n.id}`),
    picks: expected.picks.map(p => p.href),
    devlogs: expected.devlogs.map(d => d.href),
    repos: expected.repos.map(r => `${githubBase}/${r.repo}`),
  };

  for (const [group, expectedList] of Object.entries(expectedByGroup)) {
    const node = groupNodes.get(group);
    if (expectedList.length === 0) {
      if (node) {
        issues.push(
          createIssue(
            location(relFile, raw, nodeStartOffset(node)),
            group,
            `知识关联分组 ${group} 无公开内容，不应渲染空分组`,
          ),
        );
      }
      continue;
    }

    if (!node) {
      issues.push(
        createIssue(
          location(relFile, raw, nodeStartOffset(rootSec)),
          group,
          `知识关联缺少预期分组 ${group}（预期 ${expectedList.length} 项）`,
        ),
      );
      continue;
    }

    const anchors = [];
    walkHtml(node, (child, inTemplate) => {
      if (!inTemplate && child.tagName === 'a') {
        const href = attrOf(child, 'href');
        if (href !== undefined) anchors.push({ node: child, href });
      }
    });

    const isExternalGroup = group === 'repos';
    const seen = new Set();
    const expectedSet = new Set(expectedList);

    for (const { node: aNode, href } of anchors) {
      const where = location(relFile, raw, aNode.sourceCodeLocation?.attrs?.href?.startOffset ?? nodeStartOffset(aNode));
      let normalized = href.trim();
      if (!isExternalGroup) {
        try {
          normalized = normalizeInternalHref(href, page.pageDir, effectiveBase) || href.trim();
        } catch {
          continue;
        }
        const noteMatch = /^\/notes\/([^/#?]+)/.exec(normalized);
        if (noteMatch && draftIds.has(noteMatch[1])) {
          issues.push(createIssue(where, href, `知识关联分组 ${group} 泄漏了草稿笔记 ${noteMatch[1]}`));
          continue;
        }
      }
      if (seen.has(normalized)) {
        issues.push(createIssue(where, href, `知识关联分组 ${group} 包含重复入口 ${normalized}`));
        continue;
      }
      seen.add(normalized);
      if (!expectedSet.has(normalized)) {
        issues.push(createIssue(where, href, `知识关联分组 ${group} 包含非预期入口 ${normalized}`));
      }
    }

    for (const expTarget of expectedList) {
      if (!seen.has(expTarget)) {
        issues.push(
          createIssue(
            location(relFile, raw, nodeStartOffset(node)),
            expTarget,
            `知识关联分组 ${group} 缺少预期入口 ${expTarget}`,
          ),
        );
      }
    }
  }
}

function verifyReaderPage(note, page, issues, draftIds = new Set()) {
  const { relFile, raw, doc } = page;
  let articleNode = null;
  let bootScriptNode = null;
  const tocTrees = [];

  walkHtml(doc, (node, inTemplate) => {
    if (inTemplate) return;
    if (node.tagName === 'article' && !articleNode) articleNode = node;
    if (node.tagName === 'script' && attrOf(node, 'id') === 'reader-boot-data') bootScriptNode = node;
    if (node.tagName === 'div' && hasClass(node, 'toc-tree')) tocTrees.push(node);
  });

  if (!articleNode) {
    issues.push(createIssue(`${relFile}:1:1`, note.id, '阅读页缺少 <article> 容器'));
    return;
  }

  const chapterSections = [];
  walkHtml(articleNode, (node, inTemplate) => {
    if (!inTemplate && node.tagName === 'section' && hasClass(node, 'chapter')) {
      chapterSections.push(node);
    }
  });

  const expectedChapters = note.chapterTitles;
  if (chapterSections.length !== expectedChapters.length) {
    issues.push(
      createIssue(
        location(relFile, raw, nodeStartOffset(articleNode)),
        `chapters(${chapterSections.length})`,
        `阅读页章节数（${chapterSections.length}）与源文件 ${note.file} 章节数（${expectedChapters.length}）不一致`,
      ),
    );
  }

  const limit = Math.min(chapterSections.length, expectedChapters.length);
  for (let i = 0; i < limit; i++) {
    const sec = chapterSections[i];
    const chapter = note.chapters[i];
    const expectedId = chapter.id;
    const actualId = attrOf(sec, 'id') || '';
    if (actualId !== expectedId) {
      issues.push(
        createIssue(
          location(relFile, raw, nodeStartOffset(sec)),
          actualId || '(无 id)',
          `章节锚点编号错误，预期为 #${expectedId}`,
        ),
      );
    }

    const h2 = (sec.childNodes || []).find(c => c.tagName === 'h2');
    if (!h2) {
      issues.push(createIssue(location(relFile, raw, nodeStartOffset(sec)), expectedId, `章节 #${expectedId} 缺少 <h2> 标题`));
    } else {
      if (chapter.alias && attrOf(h2, 'id') !== chapter.alias) {
        issues.push(createIssue(location(relFile, raw, nodeStartOffset(h2)), chapter.alias, '缺失或错位的旧章节锚点'));
      }
      const actualTitle = textOf(h2);
      const expTitle = expectedChapters[i];
      if (normalizeTypography(actualTitle) !== normalizeTypography(expTitle)) {
        issues.push(
          createIssue(
            location(relFile, raw, nodeStartOffset(h2)),
            actualTitle.trim() || expectedId,
            `章节 #${expectedId} 标题与源文件 ${note.file} 不一致（预期：「${expTitle}」）`,
          ),
        );
      }
    }

    const h3Nodes = [];
    for (const child of sec.childNodes || []) {
      if (child.tagName === 'h3') h3Nodes.push(child);
    }
    const expectedSubs = note.subheadings[i] || [];
    if (h3Nodes.length !== expectedSubs.length) {
      issues.push(
        createIssue(
          location(relFile, raw, nodeStartOffset(sec)),
          expectedId,
          `章节 #${expectedId} 的三级标题数量（${h3Nodes.length}）与源文件（${expectedSubs.length}）不一致`,
        ),
      );
    }
    const subLimit = Math.min(h3Nodes.length, expectedSubs.length);
    for (let j = 0; j < subLimit; j++) {
      const h3 = h3Nodes[j];
      const { id: expectedSubId, alias } = chapter.subs[j];
      if (alias && !h3.childNodes.some(child => attrOf(child, 'id') === alias)) {
        issues.push(createIssue(location(relFile, raw, nodeStartOffset(h3)), alias, '缺失或错位的旧小节锚点'));
      }
      const actualSubId = attrOf(h3, 'id') || '';
      if (actualSubId !== expectedSubId) {
        issues.push(
          createIssue(
            location(relFile, raw, nodeStartOffset(h3)),
            actualSubId || '(无 id)',
            `三级标题锚点编号错误，预期为 #${expectedSubId}`,
          ),
        );
      }
      const actualSubTitle = textOf(h3);
      if (normalizeTypography(actualSubTitle) !== normalizeTypography(expectedSubs[j])) {
        issues.push(
          createIssue(
            location(relFile, raw, nodeStartOffset(h3)),
            actualSubTitle.trim() || expectedSubId,
            `三级标题 #${expectedSubId} 与源文件 ${note.file} 不一致（预期：「${expectedSubs[j]}」）`,
          ),
        );
      }
    }
  }

  for (const tree of tocTrees) {
    const links = (tree.childNodes || []).filter(c => c.tagName === 'a' && attrOf(c, 'data-part') !== undefined);
    if (links.length !== expectedChapters.length) {
      issues.push(
        createIssue(
          location(relFile, raw, nodeStartOffset(tree)),
          `toc(${links.length})`,
          `目录章节条目数（${links.length}）与源文件（${expectedChapters.length}）不一致`,
        ),
      );
      continue;
    }
    links.forEach((a, i) => {
      const href = attrOf(a, 'href');
      const title = textOf(a).trim();
      if (href !== '#' + note.chapterIds[i] || title !== expectedChapters[i]) {
        issues.push(
          createIssue(
            location(relFile, raw, nodeStartOffset(a)),
            href || title,
            `目录第 ${i + 1} 项与章节 #${note.chapterIds[i]}（「${expectedChapters[i]}」）不一致`,
          ),
        );
      }
    });
  }

  if (!bootScriptNode) {
    issues.push(createIssue(`${relFile}:1:1`, 'reader-boot-data', '阅读页缺少 #reader-boot-data 启动数据'));
  } else {
    try {
      const bootJson = JSON.parse(textOf(bootScriptNode));
      if (
        bootJson.note?.id !== note.id ||
        JSON.stringify(bootJson.chapterIds) !== JSON.stringify(note.chapterIds) ||
        JSON.stringify(bootJson.legacyParts) !== JSON.stringify(note.legacyParts) ||
        !Array.isArray(bootJson.chapters) ||
        bootJson.chapters.length !== expectedChapters.length ||
        bootJson.chapters.some((t, idx) => t !== expectedChapters[idx])
      ) {
        issues.push(
          createIssue(
            location(relFile, raw, nodeStartOffset(bootScriptNode)),
            'reader-boot-data',
            `阅读页启动数据 chapters 与源文件 ${note.file} 不一致`,
          ),
        );
      }
      if (draftIds.size > 0) {
        const bootIds = [
          ...(bootJson.notesOrder || []).map(item => item?.id),
          ...(bootJson.tracks || []).flatMap(t => t?.ids || []),
        ];
        const leaked = bootIds.find(id => draftIds.has(id));
        if (leaked) {
          issues.push(
            createIssue(
              location(relFile, raw, nodeStartOffset(bootScriptNode)),
              leaked,
              `阅读页启动数据 #reader-boot-data 泄漏了草稿笔记 ${leaked}`,
            ),
          );
        }
      }
    } catch (error) {
      issues.push(
        createIssue(
          location(relFile, raw, nodeStartOffset(bootScriptNode)),
          'reader-boot-data',
          `阅读页启动 JSON 解析失败：${error.message}`,
        ),
      );
    }
  }
}

export function auditDist({
  root = process.cwd(),
  outDir = path.resolve(root, 'dist'),
  base,
  sourceResult,
  checkCompleteness = true,
} = {}) {
  const issues = [];
  const absRoot = path.resolve(root);
  const absOut = path.resolve(outDir);
  const relOut = slash(path.relative(absRoot, absOut)) || 'dist';
  const outLabel = relOut.startsWith('..') ? slash(absOut) : relOut;

  if (!fs.existsSync(absOut)) {
    issues.push(createIssue(`${outLabel}:1:1`, outLabel, '静态构建输出目录不存在（请先运行 npm run build）'));
    return { issues, pagesByRoute: new Map(), distInv: { list: [], exact: new Set(), lower: new Map() }, base: normalizeBase(base || '/') };
  }

  const distInv = inventoryOf(absOut);
  const hashes = trustedScripts();
  for (const file of distInv.list) {
    if (sensitivePath(file) || file.split('/').some(p => p.startsWith('.')) ||
        hasSecrets(fs.readFileSync(path.join(absOut, file), 'utf8'))) {
      issues.push(createIssue(outLabel + ':1:1', file, '禁止发布隐藏文件、凭据或证书'));
    }
  }
  const htmlFiles = distInv.list.filter(f => f.endsWith('.html'));
  if (!htmlFiles.length) {
    issues.push(createIssue(`${outLabel}:1:1`, outLabel, '构建输出目录中没有任何 HTML 文件'));
    return { issues, pagesByRoute: new Map(), distInv, base: normalizeBase(base || '/') };
  }

  const configuredBase = base !== undefined ? normalizeBase(base) : detectConfiguredBase(absRoot);
  let detectedBodyBase = null;

  const pages = [];
  const pagesByRoute = new Map();

  for (const relInDist of htmlFiles) {
    const absHtml = path.join(absOut, relInDist);
    const raw = fs.readFileSync(absHtml, 'utf8');
    const relFile = outLabel + '/' + relInDist;
    const doc = parseHtml(raw, { sourceCodeLocationInfo: true });
    const anchors = new Set(['top']);
    const refs = [];

    walkHtml(doc, (node, inTemplate) => {
      if (unsafeMarkup(node, hashes)) {
        issues.push(createIssue(location(relFile, raw, nodeStartOffset(node)), node.tagName, '不符合站点 CSP 的标签或属性'));
      }
      if (!inTemplate && node.tagName === 'body' && detectedBodyBase === null) {
        const db = attrOf(node, 'data-base');
        if (db !== undefined) detectedBodyBase = normalizeBase(db);
      }
      if (!inTemplate) {
        const idAttr = node.attrs?.find(a => a.name === 'id');
        if (idAttr) {
          if (!idAttr.value.trim()) {
            const off = node.sourceCodeLocation?.attrs?.id?.startOffset ?? nodeStartOffset(node);
            issues.push(createIssue(location(relFile, raw, off), 'id=""', 'HTML 元素包含空 id 属性'));
          } else {
            anchors.add(idAttr.value);
          }
        }
        if (node.tagName === 'a') {
          const nameVal = attrOf(node, 'name');
          if (nameVal) anchors.add(nameVal);
        }
      }
      for (const ref of htmlReferences(node)) refs.push(ref);
    });

    const { routes, pageDir } = routeInfoOfHtml(relInDist);
    const page = { relInDist, relFile, raw, doc, anchors, refs, routes, pageDir };
    pages.push(page);
    for (const r of routes) {
      if (!pagesByRoute.has(r)) pagesByRoute.set(r, page);
    }
  }

  const effectiveBase = configuredBase ?? detectedBodyBase ?? '/';
  verifyStylesheets(absOut, outLabel, distInv, effectiveBase, issues);
  if (configuredBase !== null && detectedBodyBase !== null && configuredBase !== detectedBodyBase) {
    issues.push(
      createIssue(
        `${outLabel}/index.html:1:1`,
        `data-base="${detectedBodyBase}"`,
        `构建产物的部署前缀（${detectedBodyBase}）与当前配置（${configuredBase}）不一致，请重新运行 npm run build`,
      ),
    );
  }

  if (sourceResult && checkCompleteness) {
    if (fs.existsSync(path.join(absRoot, 'src/pages/og/[...slug].png.ts'))) {
      auditDiscovery(absOut, outLabel, effectiveBase, pages, distInv.exact, sourceResult.noteIndex.notes, issues);
    }
    verifyExpectedOutputFiles({
      root: absRoot,
      outRel: outLabel,
      distInv,
      noteIndex: sourceResult.noteIndex,
      site: sourceResult.site,
      extraCollections: sourceResult.extraCollections,
      outDir: absOut,
      issues,
    });
  }

  // Verify every HTML reference (links, images, stylesheets, scripts, preloads, anchors)
  for (const page of pages) {
    for (const ref of page.refs) {
      const where = location(page.relFile, page.raw, ref.attr.startOffset);
      let target;
      try {
        target = localTarget(ref.url, page.pageDir, effectiveBase);
      } catch (error) {
        issues.push(createIssue(where, ref.url, error.message));
        continue;
      }
      if (!target) continue;

      const isPureHash = String(ref.url).trim().startsWith('#');
      if (isPureHash) {
        if (target.hash && !page.anchors.has(target.hash)) {
          issues.push(createIssue(where, ref.url, `当前页面缺少锚点 #${target.hash}`));
        }
        continue;
      }

      const isAssetTag = ref.image || ref.tag === 'script' || ref.tag === 'link';
      if (isAssetTag) {
        const relAsset = target.path.replace(/^\/+/, '');
        if (!relAsset || target.path.endsWith('/')) {
          issues.push(createIssue(where, ref.url, `静态资源不存在：${outLabel}/${relAsset}`));
          continue;
        }
        if (!distInv.exact.has(relAsset)) {
          const wrongCase = distInv.lower.get(relAsset.toLowerCase());
          const reason = wrongCase
            ? `资源路径大小写不匹配，实际文件为 ${outLabel}/${wrongCase}`
            : `${ref.image ? '图片' : '静态资源'}不存在：${outLabel}/${relAsset}`;
          issues.push(createIssue(where, ref.url, reason));
        }
        continue;
      }

      const cleanPath = target.path === '/' ? '/' : target.path.replace(/\/$/, '');
      const targetPage = pagesByRoute.get(target.path) || pagesByRoute.get(cleanPath);
      if (targetPage) {
        if (target.hash && !targetPage.anchors.has(target.hash)) {
          issues.push(createIssue(where, ref.url, `目标页面 ${targetPage.relFile} 缺少锚点 #${target.hash}`));
        }
        continue;
      }

      if (!target.path.endsWith('/')) {
        const relAsset = target.path.replace(/^\/+/, '');
        if (distInv.exact.has(relAsset)) continue;
        const wrongCase = distInv.lower.get(relAsset.toLowerCase());
        if (wrongCase) {
          issues.push(createIssue(where, ref.url, `链接资源路径大小写不匹配，实际文件为 ${outLabel}/${wrongCase}`));
          continue;
        }
      }

      issues.push(createIssue(where, ref.url, `站内链接指向的页面不存在：${target.path}`));
    }
  }

  // Verify reader chapters, subheadings, smartypants typography, TOC, boot data and knowledge links
  if (sourceResult) {
    const draftIds = new Set(sourceResult.noteIndex.drafts.map(d => d.id));
    const extra = sourceResult.extraCollections;
    const effectiveDevlogs = extra?.devlogs?.present
      ? extra.devlogs.published.map(d => ({ ...d.data, id: d.id }))
      : sourceResult.site.DEVLOGS || [];
    const effectiveProjects = extra?.projects?.present
      ? extra.projects.published.map(p => ({ ...p.data, id: p.id }))
      : sourceResult.site.PROJECTS || [];
    const effectivePicks = extra?.picks?.present
      ? extra.picks.published.map(p => ({ ...p.data, id: p.id }))
      : sourceResult.site.PICKS_DATA || [];
    const effectiveRepos = extra?.opensource?.present
      ? extra.opensource.published.map(r => [r.data.repo, r.data.name, r.data.description, r.data.noteId])
      : sourceResult.site.SOURCE_NOTES || [];
    const graphSite = {
      ...sourceResult.site,
      DEVLOGS: effectiveDevlogs,
      PROJECTS: effectiveProjects,
      PICKS_DATA: effectivePicks,
      SOURCE_NOTES: effectiveRepos,
    };
    const knowledgeGraph = buildKnowledgeGraph(sourceResult.noteIndex.notes, graphSite);
    const devlogPage = pagesByRoute.get('/devlog');
    if (devlogPage && checkCompleteness) {
      for (const anchorId of devlogAnchors(effectiveDevlogs)) {
        if (!devlogPage.anchors.has(anchorId)) {
          issues.push(createIssue(`${devlogPage.relFile}:1:1`, `#${anchorId}`, '开发短记页面缺少预期的稳定锚点'));
        }
      }
    }
    for (const note of sourceResult.noteIndex.notes) {
      const page = pagesByRoute.get(`/notes/${note.id}`);
      if (page) {
        verifyReaderPage(note, page, issues, draftIds);
        if (checkCompleteness) {
          verifyKnowledgeSection(note, page, knowledgeGraph.get(note.id), effectiveBase, graphSite, draftIds, issues);
        }
      }
    }
  }

  return { issues, pagesByRoute, distInv, base: effectiveBase };
}
