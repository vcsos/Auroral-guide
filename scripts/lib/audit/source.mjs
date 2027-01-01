import { contentIssues } from '../../../src/plugins/content-policy.mjs';
import { parseMarkdown } from '../../../src/utils/chapters.ts';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { parse as parseAstro } from '@astrojs/compiler';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { parseFragment } from 'parse5';
import { visit } from 'unist-util-visit';
import * as defaultSite from '../../../src/data/site.ts';
import { chapterDetails } from '../../../src/utils/chapters.ts';
import { devlogAnchors } from '../../../src/utils/knowledge-graph.ts';
import { mapV4Href } from '../../../src/utils/paths.ts';
import { articleImages, imageName, imagePrefix } from '../../../src/utils/note-images.ts';
import { collectionSchema, createNoteIndex, noteId } from '../../../src/utils/note-index.ts';
import { checkReadingMinutes, estimateReadingStats } from '../../../src/utils/reading-time.ts';
import {
  changelogSchema,
  cheatsheetSchema,
  devlogSchema,
  entryId,
  glossarySchema,
  opensourceSchema,
  pageSchema,
  pickSchema,
  projectSchema,
  sortChangelog,
  sortCheatsheets,
  sortDevlogs,
  sortGlossary,
  sortOpensource,
  sortPages,
  sortPicks,
  sortProjects,
} from '../../../src/utils/content-schemas.ts';
import { imageDir, readImage } from '../../../src/utils/read-image.ts';
import {
  CHANGELOG_DIR,
  CHEATSHEETS_DIR,
  DEVLOGS_DIR,
  GLOSSARY_DIR,
  NOTES,
  OPENSOURCE_DIR,
  PAGES_DIR,
  PICKS_DIR,
  PROJECTS_DIR,
  changelogFiles,
  cheatsheetFiles,
  devlogFiles,
  glossaryFiles,
  noteFiles,
  opensourceFiles,
  pageFiles,
  pickFiles,
  projectFiles,
} from '../collection.mjs';
import {
  byteToCharOffset,
  createIssue,
  dataLocations,
  filesUnder,
  htmlReferences,
  inventoryOf,
  localTarget,
  location,
  read,
  walkHtml,
} from './files.mjs';

const READER_SHELL_IDS = ['main', 'aa', 'preferences', 'reader-boot-data', 'sr-status', 'site-dialog', 'top'];
const SHELL_IDS = ['main', 'sr-status', 'site-dialog', 'top'];

let importSeq = 0;

export async function loadSiteModule(root) {
  const siteFile = path.resolve(root, 'src/data/site.ts');
  if (!fs.existsSync(siteFile)) return { site: defaultSite, hasSiteFile: false, siteText: '' };
  const siteText = fs.readFileSync(siteFile, 'utf8');
  if (path.resolve(root) === path.resolve(process.cwd())) {
    const stat = fs.statSync(siteFile);
    const mod = await import(pathToFileURL(siteFile).href + `?v=${stat.mtimeMs}-${++importSeq}`);
    return { site: mod, hasSiteFile: true, siteText };
  }
  const mod = await import(pathToFileURL(siteFile).href + `?v=${++importSeq}`);
  return { site: mod, hasSiteFile: true, siteText };
}

export function extractInlineHtmlIds(htmlText) {
  const ids = [];
  const frag = parseFragment(htmlText);
  walkHtml(frag, (node, inTemplate) => {
    if (inTemplate) return;
    const id = node.attrs?.find(a => a.name === 'id')?.value;
    if (id) ids.push(id);
  });
  return ids;
}

export function noteStructure(body, id) {
  const { tree, chapters, problems, chapterIds, legacyParts } = chapterDetails(body, id);
  const anchors = new Set(READER_SHELL_IDS);
  for (const h of chapters.flatMap(c => [c, ...c.subs])) {
    anchors.add(h.id);
    if (h.alias) anchors.add(h.alias);
  }
  visit(tree, 'html', node => {
    for (const value of extractInlineHtmlIds(node.value)) {
      if (anchors.has(value)) problems.push({ offset: node.position.start.offset, value, message: 'HTML ID 与已有锚点重复' });
      anchors.add(value);
    }
  });
  const chapterTitles = chapters.map(c => c.title);
  const subheadings = chapters.map(c => c.subs.map(s => s.title));
  return { tree, chapters, chapterTitles, chapterIds, legacyParts, subheadings, anchors, problems };
}

function frontmatterFieldOffset(cleanText, rawFrontmatter, fieldName) {
  if (!fieldName || !rawFrontmatter) return 0;
  const escaped = String(fieldName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^[ \\t]*${escaped}[ \\t]*:`, 'm');
  const match = re.exec(rawFrontmatter);
  if (!match) return 0;
  const fmStart = cleanText.indexOf(rawFrontmatter);
  return (fmStart >= 0 ? fmStart : 0) + match.index + match[0].search(/\S/);
}

function yamlErrorOffset(cleanText, err) {
  const cause = err?.cause || err;
  const pos = cause?.linePos?.[0] || cause?.mark;
  if (pos && typeof pos.line === 'number') {
    const lineIdx = Math.max(0, (pos.line || 1) - 1);
    const colIdx = Math.max(0, (pos.col ?? pos.column ?? 1) - 1);
    const lines = cleanText.split('\n');
    let offset = 0;
    for (let i = 0; i < Math.min(lineIdx, lines.length); i++) offset += lines[i].length + 1;
    return offset + colIdx;
  }
  return 0;
}

export function collectNotes(root, issues) {
  const notesDir = path.resolve(root, NOTES);
  if (!fs.existsSync(notesDir)) {
    issues.push(createIssue(`${NOTES}:1:1`, NOTES, '笔记目录不存在'));
    return { entries: [], allById: new Map(), noteIndex: createNoteIndex([]) };
  }

  const files = noteFiles(root);
  const firstFileById = new Map();
  const entries = [];
  const validForIndex = [];

  for (const file of files) {
    const raw = read(root, file);
    const clean = raw.replace(/^\uFEFF/, '');
    const stem = path.posix.basename(file, '.md');

    let id = null;
    try {
      id = noteId(file);
    } catch {
      const reason = stem === 'category'
        ? '笔记 ID 不能使用保留词 category'
        : '笔记文件名必须使用小写英文、数字与单短横线（kebab-case）';
      issues.push(createIssue(location(file, clean, 0), stem, reason));
    }

    let duplicate = false;
    if (id) {
      if (firstFileById.has(id)) {
        duplicate = true;
        issues.push(
          createIssue(
            location(file, clean, 0),
            id,
            `笔记 ID 与 ${firstFileById.get(id)} 重复（含草稿必须全局唯一）`,
          ),
        );
      } else {
        firstFileById.set(id, file);
      }
    }

    let parsedFm;
    try {
      parsedFm = parseFrontmatter(clean);
    } catch (error) {
      const off = yamlErrorOffset(clean, error);
      issues.push(createIssue(location(file, clean, off), 'frontmatter', `YAML 解析失败：${error.message}`));
      continue;
    }

    if (/^---[ \t]*\r?\n/.test(clean) && !parsedFm.rawFrontmatter) {
      issues.push(createIssue(location(file, clean, 0), 'frontmatter', 'YAML frontmatter 缺少结束标记 ---'));
      continue;
    }

    const fmObj = parsedFm.frontmatter && typeof parsedFm.frontmatter === 'object' ? parsedFm.frontmatter : {};
    const hasExplicitDir = Object.prototype.hasOwnProperty.call(fmObj, 'dir');
    const validated = collectionSchema.safeParse(parsedFm.frontmatter);
    if (!validated.success) {
      for (const issue of validated.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : '';
        const off = frontmatterFieldOffset(clean, parsedFm.rawFrontmatter, key);
        const where = location(file, clean, off) + (key ? ` ${key}` : '');
        issues.push(createIssue(where, key || 'frontmatter', `字段校验失败：${issue.message}`));
      }
      continue;
    }

    const body = parsedFm.content;
    const bodyOffset = clean.endsWith(body) ? clean.length - body.length : 0;
    const structure = noteStructure(body, id);
    for (const issue of contentIssues(structure.tree)) {
      issues.push(createIssue(location(file, clean, bodyOffset + issue.offset), issue.value, issue.message));
    }
    if (!validated.data.draft) {
      for (const error of structure.problems) {
        issues.push(createIssue(location(file, clean, bodyOffset + error.offset), error.value, error.message));
      }
      const stats = estimateReadingStats(body);
      const readingCheck = checkReadingMinutes(validated.data.minutes, stats);
      if (!readingCheck.ok) {
        const off = frontmatterFieldOffset(clean, parsedFm.rawFrontmatter, 'minutes');
        issues.push(
          createIssue(
            location(file, clean, off) + ' minutes',
            String(validated.data.minutes),
            `预计阅读时长 ${validated.data.minutes} 分钟与正文体量偏差过大（约 ${stats.wordCount} 字/词 + ${stats.codeLines} 行代码，建议约 ${stats.minutes} 分钟，合理范围 ${readingCheck.min}–${readingCheck.max} 分钟）`,
          ),
        );
      }
    }
    const entry = {
      id: id || stem,
      validId: Boolean(id) && !duplicate,
      file,
      clean,
      body,
      bodyOffset,
      data: validated.data,
      hasExplicitDir,
      ...structure,
    };
    entries.push(entry);
    if (entry.validId) validForIndex.push(entry);
  }

  const noteIndex = createNoteIndex(validForIndex);
  const allById = new Map(validForIndex.map(e => [e.id, e]));
  return { entries, allById, noteIndex };
}

function collectCollectionEntries(root, dir, files, schema, label, issues) {
  const absDir = path.resolve(root, dir);
  if (!fs.existsSync(absDir)) return { present: false, published: [], drafts: [], all: [] };
  const seen = new Map();
  const published = [];
  const drafts = [];
  const all = [];
  for (const file of files) {
    const raw = read(root, file);
    const clean = raw.replace(/^\uFEFF/, '');
    const stem = path.posix.basename(file, '.md');
    let id = null;
    try {
      id = entryId(file);
    } catch {
      issues.push(createIssue(location(file, clean, 0), stem, `${label}文件名必须使用小写英文、数字与单短横线（kebab-case）`));
    }
    let duplicate = false;
    if (id) {
      if (seen.has(id)) {
        duplicate = true;
        issues.push(createIssue(location(file, clean, 0), id, `${label} ID 与 ${seen.get(id)} 重复`));
      } else {
        seen.set(id, file);
      }
    }
    let parsedFm;
    try {
      parsedFm = parseFrontmatter(clean);
    } catch (error) {
      issues.push(createIssue(location(file, clean, yamlErrorOffset(clean, error)), 'frontmatter', `YAML 解析失败：${error.message}`));
      continue;
    }
    if (/^---[ \t]*\r?\n/.test(clean) && !parsedFm.rawFrontmatter) {
      issues.push(createIssue(location(file, clean, 0), 'frontmatter', 'YAML frontmatter 缺少结束标记 ---'));
      continue;
    }
    for (const issue of contentIssues(parseMarkdown(parsedFm.content))) {
      const start = clean.length - parsedFm.content.length;
      issues.push(createIssue(location(file, clean, start + issue.offset), issue.value, issue.message));
    }
    const validated = schema.safeParse(parsedFm.frontmatter);
    if (!validated.success) {
      for (const issue of validated.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : '';
        const off = frontmatterFieldOffset(clean, parsedFm.rawFrontmatter, key);
        const where = location(file, clean, off) + (key ? ` ${key}` : '');
        issues.push(createIssue(where, key || 'frontmatter', `${label}字段校验失败：${issue.message}`));
      }
      continue;
    }
    const entry = {
      id: id || stem,
      file,
      clean,
      body: parsedFm.content,
      data: validated.data,
    };
    if (id && !duplicate) {
      all.push(entry);
      if (validated.data.draft) drafts.push(entry);
      else published.push(entry);
    }
  }
  return { present: true, published, drafts, all };
}

function discoverStaticPageRoutes(root, site, entries = [], extra = {}) {
  const routes = new Set([
    '/',
    '/notes',
    '/paths',
    '/series',
    '/tags',
    '/study',
    '/projects',
    '/opensource',
    '/devlog',
    '/cheatsheets',
    '/glossary',
    '/labs',
    '/changelog',
    '/picks',
    '/about',
    '/now',
    '/goals',
    '/404',
    '/404.html',
  ]);
  const pagesDir = path.resolve(root, 'src/pages');
  if (fs.existsSync(pagesDir)) {
    for (const rel of filesUnder(pagesDir)) {
      if (!rel.endsWith('.astro') || rel.includes('[')) continue;
      if (rel === 'index.astro') routes.add('/');
      else if (rel.endsWith('/index.astro')) routes.add('/' + rel.slice(0, -'/index.astro'.length));
      else {
        const stem = '/' + rel.slice(0, -'.astro'.length);
        routes.add(stem);
        if (stem === '/404') routes.add('/404.html');
      }
    }
  }
  for (const s of site.SHELVES || []) routes.add(`/notes/category/${s.id}`);
  const projectList = extra.projects?.present ? extra.projects.published : site.PROJECTS || [];
  for (const p of projectList) routes.add(`/projects/${p.id}`);
  for (const d of extra.devlogs?.published || []) routes.add(`/devlog/${d.id}`);
  for (const c of extra.cheatsheets?.published || []) routes.add(`/cheatsheets/${c.id}`);
  for (const s of site.SERIES || []) routes.add(`/series/${s.id}`);
  for (const entry of entries) {
    for (const tag of entry.data?.tags || []) routes.add(`/tags/${tag}`);
  }
  for (const item of extra.picks?.present ? extra.picks.published : site.PICKS_DATA || []) {
    const hasGuide = extra.picks?.present ? Boolean(item.data.guide || item.data.hasGuide) : Boolean(item.guide);
    if (hasGuide) routes.add(`/picks/${item.id}`);
  }
  return routes;
}

function createSourceValidators({ root, site, extraCollections = {}, allById, publicInv, managedInv, staticRoutes, pageAnchors, issues }) {
  const pickList = extraCollections.picks?.present
    ? extraCollections.picks.published.map(p => ({ id: p.id, guide: Boolean(p.data.guide || p.data.hasGuide) }))
    : site.PICKS_DATA || [];
  const pickById = new Map(pickList.map(p => [p.id, p]));
  const shelfIds = new Set((site.SHELVES || []).map(s => s.id));
  const projectList = extraCollections.projects?.present ? extraCollections.projects.published : site.PROJECTS || [];
  const projectIds = new Set(projectList.map(p => p.id));

  function checkImage(rawUrl, currentPage, where, { requireAssetsPrefix = false } = {}) {
    let target;
    try {
      target = localTarget(rawUrl, currentPage, '/');
    } catch (error) {
      issues.push(createIssue(where, rawUrl, error.message));
      return;
    }
    if (!target) return;

    const urlPath = target.path;
    if (urlPath === '/public' || urlPath.startsWith('/public/')) {
      issues.push(createIssue(where, rawUrl, '站内图片路径不要包含 /public 前缀，请改用 /assets/...'));
      return;
    }
    if (requireAssetsPrefix && !String(rawUrl).trim().startsWith('/assets/')) {
      issues.push(createIssue(where, rawUrl, '笔记配图请使用 /assets/... 站内路径，以便适配部署前缀'));
      return;
    }

    if (/^\/assets\/articles\/obsidian(?:\/|$)/i.test(urlPath)) {
      if (!urlPath.startsWith(imagePrefix)) {
        issues.push(createIssue(where, rawUrl, `托管图片路径大小写无效，应以 ${imagePrefix} 开头`));
        return;
      }
      const name = urlPath.slice(imagePrefix.length);
      if (!imageName.test(name)) {
        issues.push(createIssue(where, rawUrl, '托管图片文件名必须是 64 位小写十六进制 SHA-256 + .webp'));
        return;
      }
      if (!managedInv.exact.has(name)) {
        const wrongCase = managedInv.lower.get(name.toLowerCase());
        const reason = wrongCase
          ? `托管图片文件名大小写不匹配，实际文件为 ${imageDir}/${wrongCase}`
          : `托管图片不存在：${imageDir}/${name}`;
        issues.push(createIssue(where, rawUrl, reason));
        return;
      }
      try {
        readImage(name, root);
      } catch {
        issues.push(createIssue(where, rawUrl, `托管图片校验失败（文件损坏或哈希不一致）：${imageDir}/${name}`));
      }
      return;
    }

    const rel = urlPath.replace(/^\/+/, '');
    if (!rel || urlPath.endsWith('/')) {
      issues.push(createIssue(where, rawUrl, `图片不存在：public/${rel}`));
      return;
    }
    if (!publicInv.exact.has(rel)) {
      const wrongCase = publicInv.lower.get(rel.toLowerCase());
      const reason = wrongCase
        ? `图片路径大小写不匹配，实际文件为 public/${wrongCase}`
        : `图片不存在：public/${rel}`;
      issues.push(createIssue(where, rawUrl, reason));
    }
  }

  function checkStaticAsset(rawUrl, currentPage, where) {
    let target;
    try {
      target = localTarget(rawUrl, currentPage, '/');
    } catch (error) {
      issues.push(createIssue(where, rawUrl, error.message));
      return;
    }
    if (!target) return;
    if (/^\/assets\/articles\/obsidian(?:\/|$)/i.test(target.path)) {
      checkImage(rawUrl, currentPage, where);
      return;
    }
    const rel = target.path.replace(/^\/+/, '');
    if (!rel || target.path.endsWith('/')) {
      issues.push(createIssue(where, rawUrl, `静态资源不存在：public/${rel}`));
      return;
    }
    const pagesRoot = path.resolve(root, 'src/pages');
    if (
      fs.existsSync(path.resolve(pagesRoot, `${rel}.ts`)) ||
      fs.existsSync(path.resolve(pagesRoot, `${rel}.js`))
    ) {
      return;
    }
    if (!publicInv.exact.has(rel)) {
      const wrongCase = publicInv.lower.get(rel.toLowerCase());
      const reason = wrongCase
        ? `静态资源路径大小写不匹配，实际文件为 public/${wrongCase}`
        : `静态资源不存在：public/${rel}`;
      issues.push(createIssue(where, rawUrl, reason));
    }
  }

  function checkLink(rawUrl, currentPage, where, { allowDraft = true, localAnchors = null } = {}) {
    let target;
    try {
      target = localTarget(rawUrl, currentPage, '/');
    } catch (error) {
      issues.push(createIssue(where, rawUrl, error.message));
      return;
    }
    if (!target) return;

    const rawTrimmed = String(rawUrl).trim();
    if (rawTrimmed.startsWith('#') && localAnchors) {
      if (target.hash && !localAnchors.anchors.has(target.hash) && !localAnchors.hasDynamicId) {
        issues.push(createIssue(where, rawUrl, `当前模板缺少锚点 #${target.hash}`));
      }
      return;
    }

    const cleanPath = target.path === '/' ? '/' : target.path.replace(/\/$/, '');
    if (cleanPath === '/public' || cleanPath.startsWith('/public/')) {
      issues.push(createIssue(where, rawUrl, '站内路径不要包含 /public 前缀'));
      return;
    }

    // 1. Check /notes/... routes
    const noteMatch = /^\/notes\/([^/]+)$/.exec(cleanPath);
    if (noteMatch) {
      const seg = noteMatch[1];
      if (seg === 'category') {
        issues.push(createIssue(where, rawUrl, '分类路径缺少具体分类名（例如 /notes/category/java）'));
        return;
      }
      const note = allById.get(seg);
      if (!note) {
        const lowerHit = [...allById.keys()].find(k => k.toLowerCase() === seg.toLowerCase());
        const reason = lowerHit
          ? `笔记 ID 大小写不匹配，实际 ID 为 ${lowerHit}`
          : `目标笔记 ID 不存在：${seg}`;
        issues.push(createIssue(where, rawUrl, reason));
        return;
      }
      if (!allowDraft && note.data.draft) {
        issues.push(createIssue(where, rawUrl, `公开模板链接直接指向草稿笔记 ${note.file} 且未做隐藏处理`));
        return;
      }
      if (target.hash && !note.anchors.has(target.hash)) {
        issues.push(createIssue(where, rawUrl, `目标笔记 ${note.file} 不存在章节锚点 #${target.hash}`));
      }
      return;
    }

    const catMatch = /^\/notes\/category\/([^/]+)$/.exec(cleanPath);
    if (catMatch) {
      if (!shelfIds.has(catMatch[1])) {
        issues.push(createIssue(where, rawUrl, `未知的笔记分类路由：${catMatch[1]}`));
        return;
      }
      if (target.hash) {
        const known = pageAnchors.get('/notes/category/[dir]');
        if (known && !known.anchors.has(target.hash) && !known.hasDynamicId) {
          issues.push(createIssue(where, rawUrl, `目标分类页缺少锚点 #${target.hash}`));
        }
      }
      return;
    }

    // 2. Check /projects/<id>
    const projMatch = /^\/projects\/([^/]+)$/.exec(cleanPath);
    if (projMatch) {
      if (!projectIds.has(projMatch[1])) {
        issues.push(createIssue(where, rawUrl, `目标实战项目 ID 不存在：${projMatch[1]}`));
        return;
      }
      if (target.hash) {
        const known = pageAnchors.get('/projects/[id]');
        if (known && !known.anchors.has(target.hash) && !known.hasDynamicId) {
          issues.push(createIssue(where, rawUrl, `目标项目页缺少锚点 #${target.hash}`));
        }
      }
      return;
    }

    // 3. Check /picks/<id> (only picks with guide have standalone pages)
    const pickMatch = /^\/picks\/([^/]+)$/.exec(cleanPath);
    if (pickMatch) {
      const pick = pickById.get(pickMatch[1]);
      if (!pick) {
        issues.push(createIssue(where, rawUrl, `目标推荐工具 ID 不存在：${pickMatch[1]}`));
        return;
      }
      if (!pick.guide) {
        issues.push(createIssue(where, rawUrl, `推荐工具 ${pickMatch[1]} 未配置独立指南 guide，不存在页面 ${cleanPath}`));
        return;
      }
      if (target.hash) {
        const known = pageAnchors.get('/picks/[id]');
        if (known && !known.anchors.has(target.hash) && !known.hasDynamicId) {
          issues.push(createIssue(where, rawUrl, `目标指南页缺少锚点 #${target.hash}`));
        }
      }
      return;
    }

    // 4. Static routes
    if (staticRoutes.has(cleanPath)) {
      if (target.hash) {
        const routeKey = cleanPath === '/404.html' ? '/404' : cleanPath;
        const known = pageAnchors.get(routeKey);
        if (known && !known.anchors.has(target.hash) && !known.hasDynamicId) {
          issues.push(createIssue(where, rawUrl, `目标页面 ${cleanPath} 缺少锚点 #${target.hash}`));
        }
      }
      return;
    }

    // 5. Public static files or managed images
    if (!target.path.endsWith('/')) {
      if (/^\/assets\/articles\/obsidian\//i.test(target.path)) {
        checkImage(rawUrl, currentPage, where);
        return;
      }
      const rel = target.path.replace(/^\/+/, '');
      const pagesRoot = path.resolve(root, 'src/pages');
      if (
        fs.existsSync(path.resolve(pagesRoot, `${rel}.ts`)) ||
        fs.existsSync(path.resolve(pagesRoot, `${rel}.js`))
      ) {
        return;
      }
      if (publicInv.exact.has(rel)) return;
      const wrongCase = publicInv.lower.get(rel.toLowerCase());
      if (wrongCase) {
        issues.push(createIssue(where, rawUrl, `站内资源路径大小写不匹配，实际文件为 public/${wrongCase}`));
        return;
      }
    }

    issues.push(createIssue(where, rawUrl, `站内链接目标不存在：${target.path}`));
  }

  return { checkImage, checkStaticAsset, checkLink };
}

function auditMarkdownNotes(entries, validators, issues) {
  for (const note of entries) {
    const pageUrl = `/notes/${note.id}/`;
    const definitions = new Map();
    visit(note.tree, 'definition', def => {
      if (!definitions.has(def.identifier)) definitions.set(def.identifier, def);
    });

    const checkedDefs = new Set();
    const locOf = astNode => {
      const off = astNode?.position?.start?.offset ?? 0;
      return location(note.file, note.clean, note.bodyOffset + off);
    };

    visit(note.tree, (node, _, parent) => {
      if (node.type === 'image') {
        validators.checkImage(node.url, pageUrl, locOf(node), { requireAssetsPrefix: true });
      } else if (node.type === 'imageReference') {
        const def = definitions.get(node.identifier);
        if (!def) {
          issues.push(createIssue(locOf(node), node.label || node.identifier, '未找到对应的图片引用定义'));
          return;
        }
        const key = `img:${def.position?.start?.offset}:${def.url}`;
        if (!checkedDefs.has(key)) {
          checkedDefs.add(key);
          validators.checkImage(def.url, pageUrl, locOf(def), { requireAssetsPrefix: true });
        }
      } else if (node.type === 'link') {
        validators.checkLink(node.url, pageUrl, locOf(node));
      } else if (node.type === 'linkReference') {
        const def = definitions.get(node.identifier);
        if (!def) {
          issues.push(createIssue(locOf(node), node.label || node.identifier, '未找到对应的链接引用定义'));
          return;
        }
        const key = `lnk:${def.position?.start?.offset}:${def.url}`;
        if (!checkedDefs.has(key)) {
          checkedDefs.add(key);
          validators.checkLink(def.url, pageUrl, locOf(def));
        }
      } else if (node.type === 'html') {
        const frag = parseFragment(node.value, { sourceCodeLocationInfo: true });
        const baseOff = note.bodyOffset + (node.position?.start?.offset ?? 0);
        walkHtml(frag, el => {
          for (const ref of htmlReferences(el)) {
            const where = location(note.file, note.clean, baseOff + ref.attr.startOffset);
            if (ref.image) validators.checkImage(ref.url, pageUrl, where, { requireAssetsPrefix: true });
            else validators.checkLink(ref.url, pageUrl, where);
          }
        });
      } else if (node.type === 'text' && parent?.type !== 'link') {
        const baseOff = note.bodyOffset + (node.position?.start?.offset ?? 0);
        const rawSlice = note.clean.slice(baseOff, note.bodyOffset + (node.position?.end?.offset ?? 0));
        for (const match of rawSlice.matchAll(/(?<!\\)!\[\[([^\]\n]+)\]\]/g)) {
          const where = location(note.file, note.clean, baseOff + match.index);
          issues.push(createIssue(where, match[0], '包含未转换的 Obsidian 图片语法，请使用 import:obsidian 导入或改为标准 Markdown 图片'));
        }
      }
    });
  }
}

function auditSiteData(site, siteText, allById, validators, issues) {
  const loc = dataLocations('src/data/site.ts', siteText);
  const shelfIds = new Set();
  (site.SHELVES || []).forEach((shelf, i) => {
    if (shelfIds.has(shelf.id)) {
      issues.push(createIssue(loc(`SHELVES[${i}].id`), shelf.id, '分类 ID 重复'));
    }
    shelfIds.add(shelf.id);
  });

  const projectIds = new Set();
  (site.PROJECTS || []).forEach((proj, i) => {
    if (projectIds.has(proj.id)) {
      issues.push(createIssue(loc(`PROJECTS[${i}].id`), proj.id, '项目 ID 重复'));
    }
    projectIds.add(proj.id);
    const seenPosts = new Set();
    (proj.posts || []).forEach((postId, j) => {
      const where = loc(`PROJECTS[${i}].posts[${j}]`);
      if (!allById.has(postId)) {
        issues.push(createIssue(where, postId, '项目关联的笔记 ID 不存在'));
      } else if (seenPosts.has(postId)) {
        issues.push(createIssue(where, postId, `项目 ${proj.id} 的关联笔记 ID 重复`));
      }
      seenPosts.add(postId);
    });
  });

  const trackIds = new Set();
  (site.TRACKS || []).forEach((track, i) => {
    if (!shelfIds.has(track.id)) {
      issues.push(createIssue(loc(`TRACKS[${i}].id`), track.id, '学习路线分类 ID 不在 SHELVES 中'));
    } else if (trackIds.has(track.id)) {
      issues.push(createIssue(loc(`TRACKS[${i}].id`), track.id, '学习路线 ID 重复'));
    }
    trackIds.add(track.id);

    const seenMain = new Set();
    (track.ids || []).forEach((id, j) => {
      const where = loc(`TRACKS[${i}].ids[${j}]`);
      const note = allById.get(id);
      if (!note) {
        issues.push(createIssue(where, id, '学习路线主线关联的笔记 ID 不存在'));
        return;
      }
      if (seenMain.has(id)) {
        issues.push(createIssue(where, id, `学习路线 ${track.id} 主线中的笔记 ID 重复`));
      }
      seenMain.add(id);
      const skipImplicitDraftDir = note.data.draft && !note.hasExplicitDir;
      if (!skipImplicitDraftDir && note.data.dir !== track.id) {
        issues.push(
          createIssue(
            where,
            id,
            `主线笔记 ${note.file} 分类为 ${note.data.dir}，与路线分类 ${track.id} 不一致（跨分类文章请放入 optional）`,
          ),
        );
      }
    });

    const seenOpt = new Set();
    (track.optional || []).forEach((id, j) => {
      const where = loc(`TRACKS[${i}].optional[${j}]`);
      if (!allById.has(id)) {
        issues.push(createIssue(where, id, '学习路线选读关联的笔记 ID 不存在'));
        return;
      }
      if (seenMain.has(id)) {
        issues.push(createIssue(where, id, `选读笔记 ID 已存在于同一路线 ${track.id} 的主线 ids 中`));
      } else if (seenOpt.has(id)) {
        issues.push(createIssue(where, id, `学习路线 ${track.id} 选读中的笔记 ID 重复`));
      }
      seenOpt.add(id);
    });
  });

  const repoNames = new Set();
  (site.SOURCE_NOTES || []).forEach((row, i) => {
    const [repo, , , noteRef] = row;
    if (!repo || !String(repo).trim()) {
      issues.push(createIssue(loc(`SOURCE_NOTES[${i}][0]`), repo, '开源仓库名称不能为空'));
    } else if (repoNames.has(repo)) {
      issues.push(createIssue(loc(`SOURCE_NOTES[${i}][0]`), repo, '开源仓库名称重复'));
    }
    repoNames.add(repo);

    if (!noteRef || !allById.has(noteRef)) {
      issues.push(createIssue(loc(`SOURCE_NOTES[${i}][3]`), noteRef, '开源仓库关联的笔记 ID 不存在'));
    }
  });

  const pickIds = new Set();
  (site.PICKS_DATA || []).forEach((pick, i) => {
    if (!pick.id || !String(pick.id).trim()) {
      issues.push(createIssue(loc(`PICKS_DATA[${i}].id`), pick.id, '精选推荐 ID 不能为空'));
    } else if (pickIds.has(pick.id)) {
      issues.push(createIssue(loc(`PICKS_DATA[${i}].id`), pick.id, '精选推荐 ID 重复'));
    }
    pickIds.add(pick.id);

    if (pick.shareHref) {
      validators.checkLink(pick.shareHref, '/picks/', loc(`PICKS_DATA[${i}].shareHref`));
    } else {
      issues.push(createIssue(loc(`PICKS_DATA[${i}].shareHref`), pick.shareHref, '精选推荐 shareHref 不能为空'));
    }

    if (pick.guide) {
      const seenRel = new Set();
      (pick.guide.related || []).forEach((relId, j) => {
        const where = loc(`PICKS_DATA[${i}].guide.related[${j}]`);
        if (!allById.has(relId)) {
          issues.push(createIssue(where, relId, '工具指南关联的笔记 ID 不存在'));
        } else if (seenRel.has(relId)) {
          issues.push(createIssue(where, relId, `工具指南 ${pick.id} 的关联笔记 ID 重复`));
        }
        seenRel.add(relId);
      });
      if (pick.guide.project !== undefined) {
        if (!projectIds.has(pick.guide.project)) {
          issues.push(createIssue(loc(`PICKS_DATA[${i}].guide.project`), pick.guide.project, '工具指南关联的项目 ID 不存在'));
        }
      }
      if (pick.guide.repo !== undefined) {
        if (!repoNames.has(pick.guide.repo)) {
          issues.push(createIssue(loc(`PICKS_DATA[${i}].guide.repo`), pick.guide.repo, '工具指南关联的开源仓库不存在于 SOURCE_NOTES'));
        }
      }
    }
  });

  if (site.PROFILE?.wechatQr) {
    validators.checkImage(site.PROFILE.wechatQr, '/about/', loc('PROFILE.wechatQr'));
  }

  (site.TOOLBOX || []).forEach((item, i) => {
    validators.checkLink(item.link, '/about/', loc(`TOOLBOX[${i}].link`));
  });

  (site.NOW_DATA?.focus || []).forEach((item, i) => {
    if (item.link) validators.checkLink(item.link, '/now/', loc(`NOW_DATA.focus[${i}].link`));
  });

  (site.DEVLOGS || []).forEach((item, i) => {
    validators.checkLink(item.link, '/devlog/', loc(`DEVLOGS[${i}].link`));
  });

  const seriesIds = new Set();
  (site.SERIES || []).forEach((item, i) => {
    if (seriesIds.has(item.id)) {
      issues.push(createIssue(loc(`SERIES[${i}].id`), item.id, '专题 ID 重复'));
    }
    seriesIds.add(item.id);
  });

  if (seriesIds.size > 0) {
    const orderBySeries = new Map();
    for (const note of allById.values()) {
      const sid = note.data.series;
      if (!sid) continue;
      if (!seriesIds.has(sid)) {
        issues.push(createIssue(`${note.file}:1:1 series`, sid, '笔记引用的专题 ID 未在 src/data/site.ts 的 SERIES 中定义'));
        continue;
      }
      if (!note.data.draft && note.data.seriesOrder !== undefined) {
        const used = orderBySeries.get(sid) ?? new Map();
        if (used.has(note.data.seriesOrder)) {
          issues.push(
            createIssue(
              `${note.file}:1:1 seriesOrder`,
              String(note.data.seriesOrder),
              `专题 ${sid} 中的序号 ${note.data.seriesOrder} 与 ${used.get(note.data.seriesOrder)} 重复`,
            ),
          );
        } else {
          used.set(note.data.seriesOrder, note.file);
          orderBySeries.set(sid, used);
        }
      }
    }
  }

  (site.GOALS_DATA?.items || []).forEach((item, i) => {
    if (item.link) validators.checkLink(item.link, '/goals/', loc(`GOALS_DATA.items[${i}].link`));
  });
}

function extractExprStaticUrls(expr, baseOffset) {
  let sf;
  try {
    sf = ts.createSourceFile('expr.ts', expr, ts.ScriptTarget.Latest, true);
  } catch {
    return { urls: [], guarded: false };
  }
  const stmt = sf.statements[0];
  if (!stmt || !ts.isExpressionStatement(stmt)) return { urls: [], guarded: false };

  let guarded = false;
  const guardUrls = [];

  function scanGuards(node) {
    if (ts.isCallExpression(node)) {
      if (ts.isIdentifier(node.expression) && node.expression.text === 'canLink') {
        guarded = true;
        if (node.arguments[0]) guardUrls.push(...evalNode(node.arguments[0]));
      } else if (
        ts.isPropertyAccessExpression(node.expression) &&
        ['has', 'get'].includes(node.expression.name.text) &&
        node.expression.expression.getText(sf).endsWith('byId')
      ) {
        guarded = true;
      }
    }
    ts.forEachChild(node, scanGuards);
  }

  function evalNode(node) {
    if (!node) return [];
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      return [{ value: node.text, offset: baseOffset + node.getStart(sf) }];
    }
    if (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node)) {
      return evalNode(node.expression);
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const fn = node.expression.text;
      if (fn === 'withBase' && node.arguments[0]) return evalNode(node.arguments[0]);
      if (fn === 'mapV4Href' && node.arguments[0]) {
        return evalNode(node.arguments[0]).map(u => ({ value: mapV4Href(u.value, '/'), offset: u.offset }));
      }
      return [];
    }
    if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      const left = evalNode(node.left);
      const right = evalNode(node.right);
      if (!left.length || !right.length) return [];
      return left.flatMap(l => right.map(r => ({ value: l.value + r.value, offset: l.offset })));
    }
    if (ts.isConditionalExpression(node)) {
      return [...evalNode(node.whenTrue), ...evalNode(node.whenFalse)];
    }
    return [];
  }

  scanGuards(stmt.expression);
  const mainUrls = evalNode(stmt.expression);
  const seen = new Set();
  const urls = [...guardUrls, ...mainUrls].filter(item => {
    const key = `${item.offset}:${item.value}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { urls, guarded };
}

function scanScriptNoteGuards(code, baseOffset, file, raw, allById, validators, issues) {
  let sf;
  try {
    sf = ts.createSourceFile('frontmatter.ts', code, ts.ScriptTarget.Latest, true);
  } catch {
    return;
  }
  function visitNode(node) {
    if (ts.isCallExpression(node) && node.arguments.length >= 1) {
      const arg = node.arguments[0];
      if (ts.isStringLiteral(arg) || ts.isNoSubstitutionTemplateLiteral(arg)) {
        const argOff = baseOffset + arg.getStart(sf);
        const where = location(file, raw, argOff);
        if (ts.isIdentifier(node.expression) && node.expression.text === 'canLink') {
          validators.checkLink(arg.text, '/', where, { allowDraft: true });
        } else if (
          ts.isPropertyAccessExpression(node.expression) &&
          ['has', 'get'].includes(node.expression.name.text) &&
          /\bbyId$/.test(node.expression.expression.getText(sf))
        ) {
          if (!allById.has(arg.text)) {
            issues.push(createIssue(where, arg.text, `模板引用的笔记 ID 不存在：${arg.text}`));
          }
        }
      }
    }
    ts.forEachChild(node, visitNode);
  }
  visitNode(sf);
}

async function parseAstroFiles(root, site, extraCollections = {}) {
  const srcDir = path.resolve(root, 'src');
  if (!fs.existsSync(srcDir)) return { parsedFiles: [], pageAnchors: new Map() };
  const astroRels = filesUnder(srcDir).filter(f => f.endsWith('.astro'));
  const parsedFiles = [];

  for (const rel of astroRels) {
    const file = 'src/' + rel;
    const raw = read(root, file);
    const buf = Buffer.from(raw, 'utf8');
    const { ast } = await parseAstro(raw, { position: true });
    const anchors = new Set(SHELL_IDS);
    let hasDynamicId = false;

    function collectIds(node, inTemplate = false) {
      const nextInTpl = inTemplate || node.name === 'template';
      if (!nextInTpl && (node.type === 'element' || node.type === 'component')) {
        for (const attr of node.attributes || []) {
          if (attr.name !== 'id') continue;
          if (attr.kind === 'quoted') {
            if (attr.value) anchors.add(attr.value);
          } else {
            hasDynamicId = true;
          }
        }
      }
      for (const child of node.children || []) collectIds(child, nextInTpl);
    }
    collectIds(ast, false);
    parsedFiles.push({ file, rel, raw, buf, ast, anchors, hasDynamicId });
  }

  const byRel = new Map(parsedFiles.map(f => [f.rel, f]));
  const baseLayout = byRel.get('layouts/BaseLayout.astro');
  if (baseLayout) {
    for (const f of parsedFiles) {
      for (const id of baseLayout.anchors) f.anchors.add(id);
    }
  }

  const pageAnchors = new Map();
  for (const f of parsedFiles) {
    if (!f.rel.startsWith('pages/')) continue;
    const pagePart = f.rel.slice('pages/'.length);
    const routeKey = pagePart === 'index.astro'
      ? '/'
      : pagePart.endsWith('/index.astro')
        ? '/' + pagePart.slice(0, -'/index.astro'.length)
        : '/' + pagePart.slice(0, -'.astro'.length);
    const merged = new Set(f.anchors);
    let dynamic = f.hasDynamicId;
    if (routeKey === '/paths') {
      for (const t of site.TRACKS || []) merged.add(t.id);
      dynamic = false;
    } else if (routeKey === '/devlog') {
      const devlogs = extraCollections.devlogs?.present
        ? extraCollections.devlogs.published.map(d => ({ date: d.data.date, title: d.data.title }))
        : site.DEVLOGS || [];
      for (const id of devlogAnchors(devlogs)) merged.add(id);
      dynamic = false;
    }
    pageAnchors.set(routeKey, { anchors: merged, hasDynamicId: dynamic });
  }

  return { parsedFiles, pageAnchors };
}

function astroPageContext(rel) {
  if (!rel.startsWith('pages/')) return '/';
  const pagePart = rel.slice('pages/'.length);
  if (pagePart === 'index.astro') return '/';
  if (pagePart === '404.astro') return '/404.html';
  if (pagePart.endsWith('/index.astro')) return '/' + pagePart.slice(0, -'index.astro'.length);
  return '/' + pagePart.slice(0, -'.astro'.length) + '/';
}

function auditAstroTemplates(parsedFiles, allById, validators, issues) {
  for (const item of parsedFiles) {
    const { file, rel, raw, buf, ast } = item;
    const pageCtx = astroPageContext(rel);
    const localAnchors = { anchors: item.anchors, hasDynamicId: item.hasDynamicId };

    function walk(node, insideGuardExpr = false) {
      if (node.type === 'frontmatter' && node.value) {
        const startByte = node.position?.start?.offset ?? 0;
        const startChar = byteToCharOffset(buf, startByte);
        const idx = raw.indexOf(node.value, startChar);
        const codeOff = idx >= 0 ? idx : startChar;
        scanScriptNoteGuards(node.value, codeOff, file, raw, allById, validators, issues);
      }

      let exprGuarded = insideGuardExpr;
      if (node.type === 'expression') {
        const textParts = (node.children || [])
          .filter(c => c.type === 'text')
          .map(c => c.value || '');
        const joined = textParts.join('');
        if (/\b(?:canLink|byId|showNote|showRevision)\b/.test(joined)) {
          exprGuarded = true;
        }
        let exprCursor = Math.max(0, byteToCharOffset(buf, node.position?.start?.offset ?? 0) - 2);
        for (const child of node.children || []) {
          if (child.type === 'text' && child.value) {
            const foundIdx = raw.indexOf(child.value, exprCursor);
            const cOff = foundIdx >= 0 ? foundIdx : byteToCharOffset(buf, child.position?.start?.offset ?? 0);
            exprCursor = cOff + child.value.length;
            if (/\b(?:canLink|byId)\b/.test(child.value)) {
              for (const m of child.value.matchAll(/\bcanLink\(\s*(['"])([^'"]+)\1\s*\)/g)) {
                const litOff = cOff + m.index + m[0].indexOf(m[1]);
                validators.checkLink(m[2], pageCtx, location(file, raw, litOff), { allowDraft: true, localAnchors });
              }
              for (const m of child.value.matchAll(/\bbyId\.(?:has|get)\(\s*(['"])([^'"]+)\1\s*\)/g)) {
                const litOff = cOff + m.index + m[0].indexOf(m[1]);
                if (!allById.has(m[2])) {
                  issues.push(createIssue(location(file, raw, litOff), m[2], `模板引用的笔记 ID 不存在：${m[2]}`));
                }
              }
            }
          }
        }
      }

      if (node.type === 'element' || node.type === 'component') {
        const tag = node.name;
        const isTextLink = node.type === 'component' && tag === 'TextLink';
        for (const attr of node.attributes || []) {
          if (!['href', 'src', 'poster', 'xlink:href'].includes(attr.name)) continue;
          if (tag === 'script') continue;

          const attrCharOff = byteToCharOffset(buf, attr.position?.start?.offset ?? 0);
          const isImage = ['img', 'source', 'image'].includes(tag) || attr.name === 'poster' || (attr.name === 'src' && tag !== 'iframe');
          const isAssetLink = tag === 'link';

          if (attr.kind === 'quoted') {
            const valIdx = attr.raw ? raw.indexOf(attr.raw, attrCharOff) : -1;
            const where = location(file, raw, valIdx >= 0 ? valIdx : attrCharOff);
            if (isImage) validators.checkImage(attr.value, pageCtx, where);
            else if (isAssetLink) validators.checkStaticAsset(attr.value, pageCtx, where);
            else {
              validators.checkLink(attr.value, pageCtx, where, {
                allowDraft: isTextLink || exprGuarded,
                localAnchors,
              });
            }
          } else if (attr.kind === 'expression' && attr.value) {
            const exprIdx = raw.indexOf(attr.value, attrCharOff);
            const exprOff = exprIdx >= 0 ? exprIdx : attrCharOff;
            const { urls, guarded } = extractExprStaticUrls(attr.value, exprOff);
            for (const u of urls) {
              const where = location(file, raw, u.offset);
              if (isImage) validators.checkImage(u.value, pageCtx, where);
              else if (isAssetLink) validators.checkStaticAsset(u.value, pageCtx, where);
              else {
                validators.checkLink(u.value, pageCtx, where, {
                  allowDraft: isTextLink || exprGuarded || guarded,
                  localAnchors,
                });
              }
            }
          }
        }
      }

      for (const child of node.children || []) walk(child, exprGuarded);
    }

    walk(ast, false);
  }
}

export async function auditSource(root = process.cwd()) {
  const issues = [];
  const { entries, allById, noteIndex } = collectNotes(root, issues);
  const devlogsRaw = collectCollectionEntries(root, DEVLOGS_DIR, devlogFiles(root), devlogSchema, '开发短记', issues);
  const projectsRaw = collectCollectionEntries(root, PROJECTS_DIR, projectFiles(root), projectSchema, '实战项目', issues);
  const cheatsheetsRaw = collectCollectionEntries(root, CHEATSHEETS_DIR, cheatsheetFiles(root), cheatsheetSchema, '速查手册', issues);
  const glossaryRaw = collectCollectionEntries(root, GLOSSARY_DIR, glossaryFiles(root), glossarySchema, '技术词典', issues);
  const changelogRaw = collectCollectionEntries(root, CHANGELOG_DIR, changelogFiles(root), changelogSchema, '更新记录', issues);
  const picksRaw = collectCollectionEntries(root, PICKS_DIR, pickFiles(root), pickSchema, '精选推荐', issues);
  const opensourceRaw = collectCollectionEntries(root, OPENSOURCE_DIR, opensourceFiles(root), opensourceSchema, '开源项目', issues);
  const pagesRaw = collectCollectionEntries(root, PAGES_DIR, pageFiles(root), pageSchema, '站点单页', issues);
  const extraCollections = {
    devlogs: { ...devlogsRaw, published: sortDevlogs(devlogsRaw.published) },
    projects: { ...projectsRaw, published: sortProjects(projectsRaw.published) },
    cheatsheets: { ...cheatsheetsRaw, published: sortCheatsheets(cheatsheetsRaw.published) },
    glossary: { ...glossaryRaw, published: sortGlossary(glossaryRaw.published) },
    changelog: { ...changelogRaw, published: sortChangelog(changelogRaw.published) },
    picks: { ...picksRaw, published: sortPicks(picksRaw.published) },
    opensource: { ...opensourceRaw, published: sortOpensource(opensourceRaw.published) },
    pages: { ...pagesRaw, published: sortPages(pagesRaw.published) },
  };
  const { site, hasSiteFile, siteText } = await loadSiteModule(root);
  const publicInv = inventoryOf(path.resolve(root, 'public'));
  const managedInv = inventoryOf(path.resolve(root, imageDir));
  const staticRoutes = discoverStaticPageRoutes(root, site, entries, extraCollections);
  const { parsedFiles, pageAnchors } = await parseAstroFiles(root, site, extraCollections);

  const validators = createSourceValidators({
    root,
    site,
    extraCollections,
    allById,
    publicInv,
    managedInv,
    staticRoutes,
    pageAnchors,
    issues,
  });

  auditMarkdownNotes(entries, validators, issues);
  for (const collection of Object.values(extraCollections)) {
    for (const item of collection.all) {
      for (const url of articleImages(item.body)) {
        validators.checkImage(url, '/', location(item.file, item.clean, item.clean.indexOf(url)), { requireAssetsPrefix: true });
      }
    }
  }
  for (const item of extraCollections.devlogs.published) {
    if (item.data.link) {
      validators.checkLink(item.data.link, `/devlog/${item.id}`, location(item.file, item.clean, 0), { allowDraft: true });
    }
    for (const relId of item.data.related || []) {
      if (!allById.has(relId)) {
        issues.push(createIssue(location(item.file, item.clean, 0), relId, `开发短记关联的笔记 ID 不存在：${relId}`));
      }
    }
  }
  for (const item of extraCollections.projects.published) {
    for (const postId of item.data.posts || []) {
      if (!allById.has(postId)) {
        issues.push(createIssue(location(item.file, item.clean, 0), postId, `实战项目关联的笔记 ID 不存在：${postId}`));
      }
    }
  }
  for (const item of extraCollections.cheatsheets.published) {
    for (const relId of item.data.related || []) {
      if (!allById.has(relId)) {
        issues.push(createIssue(location(item.file, item.clean, 0), relId, `速查手册关联的笔记 ID 不存在：${relId}`));
      }
    }
  }
  for (const item of extraCollections.glossary.published) {
    if (item.data.noteHref) {
      validators.checkLink(item.data.noteHref, '/glossary/', location(item.file, item.clean, 0), { allowDraft: true });
    }
  }
  for (const item of extraCollections.changelog.published) {
    if (item.data.link) {
      validators.checkLink(item.data.link, '/changelog/', location(item.file, item.clean, 0), { allowDraft: true });
    }
  }
  for (const item of extraCollections.picks.published) {
    if (item.data.shareHref) {
      validators.checkLink(item.data.shareHref, '/picks/', location(item.file, item.clean, 0), { allowDraft: true });
    }
    for (const relId of item.data.guide?.related || []) {
      if (!allById.has(relId)) {
        issues.push(createIssue(location(item.file, item.clean, 0), relId, `精选指南关联的笔记 ID 不存在：${relId}`));
      }
    }
  }
  for (const item of extraCollections.opensource.published) {
    if (item.data.noteId && !allById.has(item.data.noteId)) {
      issues.push(createIssue(location(item.file, item.clean, 0), item.data.noteId, `开源项目关联的笔记 ID 不存在：${item.data.noteId}`));
    }
  }
  for (const item of extraCollections.pages.published) {
    for (const t of item.data.toolbox || []) {
      validators.checkLink(t.link, '/about/', location(item.file, item.clean, 0), { allowDraft: true });
    }
    for (const f of item.data.focus || []) {
      if (f.link) validators.checkLink(f.link, '/now/', location(item.file, item.clean, 0), { allowDraft: true });
    }
    for (const g of item.data.items || []) {
      if (g.link) validators.checkLink(g.link, '/goals/', location(item.file, item.clean, 0), { allowDraft: true });
    }
  }
  if (hasSiteFile) {
    auditSiteData(site, siteText, allById, validators, issues);
  }
  if (parsedFiles.length) {
    auditAstroTemplates(parsedFiles, allById, validators, issues);
  }

  return {
    issues,
    entries,
    allById,
    noteIndex,
    extraCollections,
    site,
    hasSiteFile,
    publicInv,
    managedInv,
    staticRoutes,
    validators,
  };
}
