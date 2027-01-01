import { checkContent } from '../../src/plugins/content-policy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { stringify } from 'yaml';
import { toString } from 'mdast-util-to-string';
import { visit } from 'unist-util-visit';
import { chapterDetails, headingMarker, parseMarkdown } from '../../src/utils/chapters.ts';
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
} from '../../src/utils/content-schemas.ts';
import { noteId, noteSchema } from '../../src/utils/note-index.ts';
import { estimateReadingStats } from '../../src/utils/reading-time.ts';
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
  readChangelogIndex,
  readCheatsheetIndex,
  readDevlogIndex,
  readGlossaryIndex,
  readNoteIndex,
  readOpensourceIndex,
  readPageIndex,
  readPickIndex,
  readProjectIndex,
} from './collection.mjs';
import { openVault } from './vault.mjs';
import { imagePlan } from './optimize-image.mjs';
import { saveNote } from './write-note.mjs';

const digest = text => createHash('sha256').update(text).digest('hex');
const escapeLabel = s => s.replace(/[\\[\]]/g, '\\$&').replace(/\s+/g, ' ').trim();

function slugOf(file) {
  const stem = path.parse(file).name.normalize('NFC');
  const simple = stem.toLowerCase().replace(/[ _]+/g, '-');
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(simple) ? simple : 'note-' + digest(stem).slice(0, 12);
}

function readSource(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const parsed = parseFrontmatter(raw);
  if (/^---[ \t]*\r?\n/.test(raw) && !parsed.rawFrontmatter) throw new Error('文章开头的 YAML 缺少结束标记');
  return { ...parsed, content: parsed.content.trimStart() };
}

function separateTitle(content) {
  const first = parseMarkdown(content).children[0];
  if (first?.type === 'heading' && first.depth === 1) {
    return { title: toString(first), body: content.slice(first.position.end.offset).trimStart() };
  }
  return { body: content };
}

function sectionAnchor(body, heading, id) {
  const all = chapterDetails(body, id).chapters.flatMap(c => [c, ...c.subs]);
  const direct = all.find(h => h.id === heading || h.alias === heading);
  if (direct) return direct.id;
  const found = all.filter(h => h.title === heading);
  if (found.length === 1) return found[0].id;
  throw new Error((found.length ? '标题不唯一，请指定章节 ID：' : '找不到目标二级或三级标题：') + heading);
}

function noteUrl(reference, vault, index, body) {
  const [file, ...fragment] = reference.split('#');
  const label = fragment.join('#');
  const heading = label.match(headingMarker)?.[1] || label;
  let href = '';
  let target = body;
  if (file) {
    const name = /\.md$/i.test(file) ? file : file + '.md';
    const candidate = slugOf(name);
    const existing = index.byId.get(candidate) || index.drafts.find(n => n.id === candidate);
    if (existing) {
      href = '/notes/' + existing.id;
      target = existing.body;
    } else {
      const source = vault.find(name, true);
      const linked = readSource(source);
      href = '/notes/' + noteId(linked.frontmatter.slug || slugOf(source));
      target = separateTitle(linked.content).body;
    }
  }
  return href + (heading ? '#' + sectionAnchor(target, heading, href.split('/').at(-1)) : '');
}

async function convertBody(content, vault, index, plan) {
  const tree = parseMarkdown(content);
  const definitions = new Map();
  const convertedReferences = new Set();
  const keptReferences = new Set();
  const edits = [];
  visit(tree, 'definition', node => { definitions.set(node.identifier, node); });
  visit(tree, (node, _, parent) => {
    if (node.type === 'html' && /<img\b/i.test(node.value)) {
      throw new Error('请将 HTML 图片改成 Markdown 图片再导入');
    }
    if (node.type === 'text' && parent?.type !== 'link') {
      const offset = node.position.start.offset;
      const raw = content.slice(offset, node.position.end.offset);
      for (const match of raw.matchAll(/(?<!\\)(!?)\[\[([^\]\n]+)\]\]/g)) {
        const [ref, alias] = match[2].split('|');
        edits.push({
          start: offset + match.index, end: offset + match.index + match[0].length,
          url: ref.trim(), wiki: true, image: !!match[1], label: alias || '',
        });
      }
    } else if (['image', 'imageReference', 'link', 'linkReference'].includes(node.type)) {
      const target = node.identifier ? definitions.get(node.identifier) : node;
      if (!target || /^(https?:|mailto:|tel:|\/\/)/i.test(target.url)) return;
      const image = node.type.startsWith('image');
      if (!image && !/\.md(?:#|$)/i.test(target.url) && !target.url.startsWith('#')) {
        if (node.identifier) keptReferences.add(node.identifier);
        return;
      }
      if (node.identifier) convertedReferences.add(node.identifier);
      edits.push({
        start: node.position.start.offset, end: node.position.end.offset,
        url: target.url, image, label: image ? node.alt : toString(node), title: target.title,
      });
    }
  });
  for (const id of convertedReferences) {
    if (keptReferences.has(id)) continue;
    const { start, end } = definitions.get(id).position;
    edits.push({ start: start.offset, end: end.offset, remove: true });
  }
  edits.sort((a, b) => a.start - b.start);

  // Replace only parsed links. Everything between them (including fenced examples) is preserved.
  let result = '';
  let offset = 0;
  for (const edit of edits) {
    if (edit.start < offset) throw new Error('遇到嵌套图片链接，请先把图片放到单独一行');
    if (edit.remove) {
      result += content.slice(offset, edit.start);
      offset = edit.end;
      continue;
    }
    const ref = decodeURIComponent(edit.url.replace(/%(?![0-9a-f]{2})/gi, '%25'));
    const stem = path.parse(ref).name;
    const title = edit.title ? ' "' + edit.title.replace(/["\\]/g, '\\$&') + '"' : '';
    let link;
    if (edit.image) {
      const src = vault.find(ref.replace(/^\/(?=assets\/)/, ''), edit.wiki);
      const url = await plan.add(src);
      const alt = edit.wiki && /^\d+(x\d+)?$/i.test(edit.label) ? stem : edit.label || stem;
      link = '![' + escapeLabel(alt) + '](<' + url + '>' + (title || ' "' + escapeLabel(stem).replaceAll('"', '\\"') + '"') + ')';
    } else {
      const url = noteUrl(ref, vault, index, content);
      link = '[' + escapeLabel(edit.label || stem) + '](' + url + title + ')';
    }
    result += content.slice(offset, edit.start) + link;
    offset = edit.end;
  }
  return result + content.slice(offset);
}

function splitList(raw) {
  if (!raw) return undefined;
  if (Array.isArray(raw)) return raw.map(s => String(s).trim()).filter(Boolean);
  return String(raw).split(/[,，]/).map(s => s.trim()).filter(Boolean);
}

const TARGET_TYPES = {
  note: { dir: NOTES, schema: noteSchema, idCheck: noteId, read: readNoteIndex },
  devlog: { dir: DEVLOGS_DIR, schema: devlogSchema, idCheck: entryId, read: readDevlogIndex },
  cheatsheet: { dir: CHEATSHEETS_DIR, schema: cheatsheetSchema, idCheck: entryId, read: readCheatsheetIndex },
  project: { dir: PROJECTS_DIR, schema: projectSchema, idCheck: entryId, read: readProjectIndex },
  glossary: { dir: GLOSSARY_DIR, schema: glossarySchema, idCheck: entryId, read: readGlossaryIndex },
  changelog: { dir: CHANGELOG_DIR, schema: changelogSchema, idCheck: entryId, read: readChangelogIndex },
  pick: { dir: PICKS_DIR, schema: pickSchema, idCheck: entryId, read: readPickIndex },
  opensource: { dir: OPENSOURCE_DIR, schema: opensourceSchema, idCheck: entryId, read: readOpensourceIndex },
  page: { dir: PAGES_DIR, schema: pageSchema, idCheck: entryId, read: readPageIndex },
};

export async function importNote(input, options = {}, root = process.cwd()) {
  const type = options.type ?? 'note';
  const kind = TARGET_TYPES[type];
  if (!kind) {
    throw new Error('不支持的导入类型：' + type + '（可选 ' + Object.keys(TARGET_TYPES).join(' | ') + '）');
  }

  const vault = openVault(input, options.vault);
  const { frontmatter: fm, content } = readSource(vault.file);
  const id = options.id ?? fm.slug ?? slugOf(vault.file);
  if (typeof id !== 'string' || kind.idCheck(id) !== id) throw new Error('请使用 --id 指定稳定的英文短 ID');
  const noteIndex = readNoteIndex(root);
  const colIndex = type === 'note' ? noteIndex : kind.read(root);
  const previous = type === 'note'
    ? (colIndex.byId.get(id) || colIndex.drafts.find(n => n.id === id))
    : (colIndex.byId.get(id) || colIndex.drafts.find(n => n.id === id));
  const file = previous?.file ?? kind.dir + '/' + id + '.md';
  const dest = path.resolve(root, file);
  const original = previous ? fs.readFileSync(dest, 'utf8') : undefined;
  const sourceId = digest(path.relative(vault.root, vault.file).replaceAll('\\', '/').normalize('NFC'));
  if (previous && (fs.realpathSync(dest) === vault.file || parseFrontmatter(original).frontmatter.obsidianSource !== sourceId)) {
    throw new Error('目标已存在且不属于本次导入，请另选 --id：' + file);
  }
  if (fm.draft !== undefined && typeof fm.draft !== 'boolean') throw new Error('draft 必须是 true 或 false，不能加引号');
  const { body, title: firstTitle } = separateTitle(content);
  const title = fm.title || firstTitle || path.parse(vault.file).name;
  const plan = imagePlan(root, options);
  const converted = await convertBody(body, vault, noteIndex, plan);
  const tree = parseMarkdown(converted);
  checkContent(tree);
  const paragraph = tree.children.find(n => n.type === 'paragraph' && n.children.some(c => c.type === 'text'));
  const summary = paragraph ? toString(paragraph).replace(/\s+/g, ' ').slice(0, 110) : title;
  const defaultDate = fm.date ?? previous?.data.date ?? fs.statSync(vault.file).mtime.toISOString().slice(0, 10);
  const defaultDraft = options.draft ?? previous?.data.draft ?? fm.draft ?? true;
  const tags = splitList(options.tags) ?? splitList(fm.tags) ?? [];
  const related = splitList(options.related) ?? splitList(fm.related) ?? [];

  let data;
  let readingStats;
  if (type === 'note') {
    readingStats = estimateReadingStats(converted);
    const series = options.series ?? fm.series;
    const seriesOrder = options.seriesOrder !== undefined ? Number(options.seriesOrder) : fm.seriesOrder;
    const minutes = options.recalcMinutes ? readingStats.minutes : (fm.minutes ?? readingStats.minutes);
    data = noteSchema.parse({
      ...fm,
      title, rawTitle: fm.rawTitle || title, shortTitle: fm.shortTitle || title,
      dir: options.dir ?? fm.dir ?? 'tools',
      date: defaultDate,
      minutes,
      intro: fm.intro || summary,
      tags,
      ...(series ? { series } : {}),
      ...(seriesOrder !== undefined ? { seriesOrder } : {}),
      ...(options.difficulty || fm.difficulty ? { difficulty: options.difficulty ?? fm.difficulty } : {}),
      draft: defaultDraft,
    });
  } else if (type === 'devlog') {
    data = devlogSchema.parse({
      ...fm,
      title,
      date: defaultDate,
      tag: options.tag ?? fm.tag ?? '工程记录',
      tags,
      source: options.source ?? fm.source ?? 'TIL 每日记录',
      issue: fm.issue || summary,
      fix: fm.fix || '',
      ...(fm.link ? { link: fm.link } : {}),
      ...(fm.label ? { label: fm.label } : {}),
      related,
      draft: defaultDraft,
    });
  } else if (type === 'cheatsheet') {
    data = cheatsheetSchema.parse({
      ...fm,
      title,
      shortTitle: fm.shortTitle || title,
      dir: options.dir ?? fm.dir ?? 'tools',
      date: defaultDate,
      intro: fm.intro || summary,
      tags,
      related,
      draft: defaultDraft,
    });
  } else if (type === 'project') {
    data = projectSchema.parse({
      ...fm,
      title,
      type: fm.type || '工程项目',
      stack: fm.stack || 'Java / TypeScript',
      question: fm.question || summary,
      intro: fm.intro || summary,
      detail: fm.detail || summary,
      footStack: fm.footStack || fm.stack || 'Java',
      posts: splitList(fm.posts) ?? related,
      draft: defaultDraft,
    });
  } else if (type === 'glossary') {
    data = glossarySchema.parse({
      ...fm,
      term: fm.term || title,
      category: options.dir ?? fm.category ?? 'tools',
      summary: fm.summary || summary,
      intuition: fm.intuition || summary,
      draft: defaultDraft,
    });
  } else if (type === 'changelog') {
    data = changelogSchema.parse({
      ...fm,
      version: options.version ?? fm.version ?? id,
      date: defaultDate,
      title,
      summary: fm.summary || summary,
      highlights: Array.isArray(fm.highlights) ? fm.highlights : [],
      draft: defaultDraft,
    });
  } else if (type === 'pick') {
    const hasGuide = fm.hasGuide ?? Boolean(fm.guide || converted.trim().length > summary.length + 20);
    data = pickSchema.parse({
      ...fm,
      name: fm.name || title,
      subtitle: fm.subtitle || summary,
      category: fm.category || '效率开发',
      year: Number(fm.year ?? new Date().getFullYear()),
      url: fm.url,
      summary: fm.summary || summary,
      shareHref: fm.shareHref ?? (hasGuide ? `/picks/${id}` : ''),
      hasGuide,
      draft: defaultDraft,
    });
  } else if (type === 'opensource') {
    data = opensourceSchema.parse({
      ...fm,
      repo: fm.repo || id,
      name: fm.name || title,
      description: fm.description || summary,
      noteId: fm.noteId ?? related[0] ?? '',
      draft: defaultDraft,
    });
  } else {
    data = pageSchema.parse({
      ...fm,
      title: fm.title || title,
      draft: defaultDraft,
    });
  }

  const yaml = stringify({ ...data, obsidianSource: sourceId }, {
    defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN', lineWidth: 0,
  });
  const text = ('---\n' + yaml + '---\n\n' + converted.trimEnd() + '\n').replace(/\r\n/g, '\n');
  const modified = original !== undefined && original.replace(/\r\n/g, '\n') !== text;
  if (modified && !options.update && !options.dryRun) {
    throw new Error('发布副本有变化。先用 --dry-run 预览，确认后加 --update 更新：' + file);
  }
  const changed = saveNote({
    file, original, text: modified || !previous ? text : original, images: plan.images, dryRun: options.dryRun,
    schema: type === 'note' ? undefined : kind.schema,
  }, root);
  return { type, file, id, data, changed, modified, images: plan.images.size, report: plan.report, text, readingStats };
}
