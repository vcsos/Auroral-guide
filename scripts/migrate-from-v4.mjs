/**
 * One-time lossless migration from E:\Aurora-guide\design-v4 (read-only)
 * to src/content/notes/*.md (standard Markdown + typed YAML frontmatter).
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const V4 = 'E:/Aurora-guide/design-v4';
const OUT_DIR = path.resolve(process.cwd(), 'src/content/notes');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Evaluate notes.js and content.js in an isolated sandbox
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(V4, 'notes.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(V4, 'content.js'), 'utf8'), sandbox);

const notes = sandbox.window.notes;
const noteTitles = sandbox.window.noteTitles;
const selections = {
  'rag-basics': [
    'RAG 的两条路径，建索引与查片段',
    '一份文档先被拆开，问题却是后来才提出的。顺着这两条路径，看看一段原文怎样出现在回答里。',
  ],
  'java-concurrency': ['乐观锁与悲观锁处理冲突的两种方式'],
  workflow: ['Agent 什么时候应该停下来？'],
  'mysql-core': ['为什么建了索引，查询却没用上？'],
  'redis-core': ['从请求分布看缓存穿透、击穿与雪崩'],
};
const featuredList = ['rag-basics', 'java-concurrency', 'workflow', 'mysql-core', 'redis-core'];

function decodeEntities(str) {
  return str.replace(/&(#x?[0-9a-fA-F]+|lt|gt|quot|amp|apos);/g, (_, e) => {
    if (e === 'lt') return '<';
    if (e === 'gt') return '>';
    if (e === 'quot') return '"';
    if (e === 'amp') return '&';
    if (e === 'apos') return "'";
    if (e.startsWith('#x') || e.startsWith('#X')) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(parseInt(e.slice(1), 10));
    return _;
  });
}

// Minimal recursive HTML AST parser for the strict 18-tag subset produced by markdown-it
const VOID_TAGS = new Set(['img', 'br', 'hr']);
function parseHtml(html) {
  const root = { type: 'root', children: [] };
  const stack = [root];
  const tagRe = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z0-9-]+)([^>]*)>/g;
  let lastIdx = 0;
  let m;
  while ((m = tagRe.exec(html))) {
    if (m.index > lastIdx) {
      stack.at(-1).children.push({ type: 'text', value: html.slice(lastIdx, m.index) });
    }
    lastIdx = tagRe.lastIndex;
    if (m[0].startsWith('<!--')) continue;
    if (m[1]) {
      const closeTag = m[1].toLowerCase();
      while (stack.length > 1 && stack.at(-1).tag !== closeTag) stack.pop();
      if (stack.length > 1) stack.pop();
    } else if (m[2]) {
      const tag = m[2].toLowerCase();
      const attrRaw = m[3] || '';
      const selfClosing = VOID_TAGS.has(tag) || /\/\s*$/.test(attrRaw);
      const attrs = {};
      for (const am of attrRaw.matchAll(/([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g)) {
        attrs[am[1]] = am[2] !== undefined ? decodeEntities(am[2]) : '';
      }
      const el = { type: 'element', tag, attrs, children: [] };
      stack.at(-1).children.push(el);
      if (!selfClosing) stack.push(el);
    }
  }
  if (lastIdx < html.length) {
    stack.at(-1).children.push({ type: 'text', value: html.slice(lastIdx) });
  }
  return root;
}

function inlineCode(rawText) {
  const text = decodeEntities(rawText);
  const runs = [...text.matchAll(/`+/g)].map(x => x[0].length);
  const tickCount = runs.length ? Math.max(...runs) + 1 : 1;
  const fence = '`'.repeat(tickCount);
  const pad = text.startsWith('`') || text.endsWith('`') || text.startsWith(' ') || text.endsWith(' ') ? ' ' : '';
  return `${fence}${pad}${text}${pad}${fence}`;
}

function escapeText(raw, inTable = false) {
  let t = decodeEntities(raw);
  // Protect angle brackets that look like HTML/generics (<String>, <?, </, <!)
  t = t.replace(/<(?=[A-Za-z!?/])/g, '&lt;');
  if (inTable) {
    t = t.replace(/\|/g, '\\|').replace(/\n+/g, ' ');
  }
  return t;
}

function renderInline(nodes, inTable = false) {
  return nodes
    .map(n => {
      if (n.type === 'text') return escapeText(n.value, inTable);
      if (n.type !== 'element') return '';
      switch (n.tag) {
        case 'code': {
          const codeMd = inlineCode(textOf(n));
          return inTable ? codeMd.replace(/\|/g, '\\|') : codeMd;
        }
        case 'strong': {
          const inner = renderInline(n.children, inTable);
          if (!inner.trim()) return inner;
          // Use CJK/punct-safe bold or flanking spaces when needed
          const lead = /^\s/.test(inner) ? ' ' : '';
          const trail = /\s$/.test(inner) ? ' ' : '';
          const trimmed = inner.trim();
          // CommonMark limitation: **foo：**bar fails when closing ** follows punctuation and precedes CJK/word without space;
          // if trimmed ends with CJK fullwidth punctuation or ASCII punctuation and isn't followed by space, HTML <strong> is 100% unambiguous if needed,
          // or test clean Markdown. Using **...** works cleanly unless right-flanking rule breaks; let's check!
          if (/[：:；;，,。.！!？?）)\]】”"’']$/.test(trimmed)) {
            return `${lead}<strong>${trimmed}</strong>${trail}`;
          }
          return `${lead}**${trimmed}**${trail}`;
        }
        case 'em': {
          const inner = renderInline(n.children, inTable).trim();
          return inner ? `*${inner}*` : '';
        }
        case 'a': {
          const inner = renderInline(n.children, inTable);
          const href = n.attrs.href || '';
          return href ? `[${inner}](${href})` : inner;
        }
        case 'img': {
          const alt = (n.attrs.alt || '').replace(/[\[\]]/g, '');
          const src = '/' + decodeURIComponent(n.attrs.src || '').replace(/^\/+/, '');
          const title = (n.attrs['data-title'] || '').replace(/"/g, '\\"');
          return title ? `![${alt}](<${src}> "${title}")` : `![${alt}](<${src}>)`;
        }
        default:
          return renderInline(n.children, inTable);
      }
    })
    .join('');
}

function textOf(node) {
  if (node.type === 'text') return node.value;
  return (node.children || []).map(textOf).join('');
}

function renderList(el, indent = '') {
  const ordered = el.tag === 'ol';
  const items = el.children.filter(c => c.type === 'element' && c.tag === 'li');
  return items
    .map((li, idx) => {
      const marker = ordered ? `${idx + 1}. ` : '- ';
      const subIndent = indent + (ordered ? '   ' : '  ');
      const blocks = [];
      const inlineBuf = [];
      const flushInline = () => {
        if (!inlineBuf.length) return;
        const s = renderInline(inlineBuf).trim();
        if (s) blocks.push(s);
        inlineBuf.length = 0;
      };
      for (const ch of li.children) {
        if (ch.type === 'element' && (ch.tag === 'ul' || ch.tag === 'ol' || ch.tag === 'p' || ch.tag === 'pre')) {
          flushInline();
          if (ch.tag === 'p') {
            const pText = renderInline(ch.children).trim();
            if (pText) blocks.push(pText);
          } else if (ch.tag === 'ul' || ch.tag === 'ol') {
            blocks.push(renderList(ch, subIndent));
          } else if (ch.tag === 'pre') {
            blocks.push(renderPre(ch).split('\n').map((l, k) => (k === 0 ? l : subIndent + l)).join('\n'));
          }
        } else {
          inlineBuf.push(ch);
        }
      }
      flushInline();
      if (!blocks.length) return `${indent}${marker}`;
      const [first, ...rest] = blocks;
      const tail = rest
        .map(b => (b.startsWith(subIndent + '- ') || /^\s+\d+\. /.test(b) ? b : subIndent + b))
        .join('\n');
      return `${indent}${marker}${first}${tail ? '\n' + tail : ''}`;
    })
    .join('\n');
}

function renderPre(el) {
  const codeEl = el.children.find(c => c.type === 'element' && c.tag === 'code') || el;
  const cls = codeEl.attrs?.class || '';
  const lang = cls.replace(/^language-/, '').trim();
  const metaParts = [];
  if (codeEl.attrs?.['data-file']) metaParts.push(`title="${codeEl.attrs['data-file']}"`);
  if (codeEl.attrs?.['data-lines']) metaParts.push(`{${codeEl.attrs['data-lines']}}`);
  if (codeEl.attrs?.['data-group']) metaParts.push(`group="${codeEl.attrs['data-group']}"`);
  const info = [lang, ...metaParts].filter(Boolean).join(' ');

  let rawCode = decodeEntities(textOf(codeEl));
  if (rawCode.endsWith('\n')) rawCode = rawCode.slice(0, -1);
  const runs = [...rawCode.matchAll(/`{3,}/g)].map(x => x[0].length);
  const fenceLen = runs.length ? Math.max(3, ...runs) + 1 : 3;
  const fence = '`'.repeat(fenceLen);
  return `${fence}${info}\n${rawCode}\n${fence}`;
}

function renderTable(tableEl) {
  const thead = tableEl.children.find(c => c.type === 'element' && c.tag === 'thead');
  const tbody = tableEl.children.find(c => c.type === 'element' && c.tag === 'tbody');
  const headTr = thead?.children.find(c => c.type === 'element' && c.tag === 'tr');
  const ths = (headTr?.children || []).filter(c => c.type === 'element' && (c.tag === 'th' || c.tag === 'td'));
  const bodyTrs = (tbody?.children || []).filter(c => c.type === 'element' && c.tag === 'tr');

  const cols = ths.length;
  const headerLine = '| ' + ths.map(th => renderInline(th.children, true).trim()).join(' | ') + ' |';
  const sepLine = '| ' + Array(cols).fill('---').join(' | ') + ' |';
  const bodyLines = bodyTrs.map(tr => {
    const tds = tr.children.filter(c => c.type === 'element' && (c.tag === 'td' || c.tag === 'th'));
    return '| ' + tds.map(td => renderInline(td.children, true).trim()).join(' | ') + ' |';
  });
  return [headerLine, sepLine, ...bodyLines].join('\n');
}

function renderBlocks(nodes) {
  const out = [];
  for (const n of nodes) {
    if (n.type === 'text') {
      const t = escapeText(n.value).trim();
      if (t) out.push(t);
      continue;
    }
    if (n.type !== 'element') continue;
    switch (n.tag) {
      case 'p': {
        let p = renderInline(n.children).trim();
        // Prevent accidental list/heading interpretation at start of paragraph
        if (/^(\d+)\.\s/.test(p)) p = p.replace(/^(\d+)\.\s/, '$1\\. ');
        if (/^[-*+]\s/.test(p)) p = '\\' + p;
        if (/^#+\s/.test(p)) p = '\\' + p;
        if (p) out.push(p);
        break;
      }
      case 'h3':
        out.push(`### ${renderInline(n.children).trim()}`);
        break;
      case 'h4':
        out.push(`#### ${renderInline(n.children).trim()}`);
        break;
      case 'ul':
      case 'ol':
        out.push(renderList(n));
        break;
      case 'pre':
        out.push(renderPre(n));
        break;
      case 'div': {
        const tbl = n.children.find(c => c.type === 'element' && c.tag === 'table');
        if (tbl) out.push(renderTable(tbl));
        else out.push(renderBlocks(n.children));
        break;
      }
      case 'table':
        out.push(renderTable(n));
        break;
      case 'img':
        out.push(renderInline([n]));
        break;
      default:
        out.push(renderBlocks(n.children));
        break;
    }
  }
  return out.filter(Boolean).join('\n\n');
}

function yamlStr(s) {
  return JSON.stringify(String(s ?? ''));
}

let totalSections = 0;
let totalImages = 0;

for (const n of notes) {
  const rawFile = fs.readFileSync(path.join(V4, 'assets/text', `${n.id}.js`), 'utf8');
  const article = JSON.parse(rawFile.slice(rawFile.indexOf('=') + 1));
  const displayTitle = noteTitles[n.id]?.[0] || n.title;
  const shortTitle = noteTitles[n.id]?.[1] || n.short || displayTitle;
  const featIdx = featuredList.indexOf(n.id);
  const feat = selections[n.id];

  const fmLines = [
    '---',
    `title: ${yamlStr(displayTitle)}`,
    `rawTitle: ${yamlStr(n.title)}`,
    `shortTitle: ${yamlStr(shortTitle)}`,
    `dir: ${yamlStr(n.dir)}`,
    `date: ${yamlStr(n.date)}`,
    `minutes: ${n.minutes}`,
    `intro: ${yamlStr(n.intro)}`,
    `author: ${yamlStr(n.author || 'Aurora')}`,
    `license: ${Boolean(article.license)}`,
  ];
  if (featIdx >= 0) {
    fmLines.push(`featuredOrder: ${featIdx + 1}`);
    if (feat?.[0]) fmLines.push(`featuredTitle: ${yamlStr(feat[0])}`);
    if (feat?.[1]) fmLines.push(`featuredIntro: ${yamlStr(feat[1])}`);
  }
  fmLines.push('---', '');

  const sectionBlocks = article.sections.map(sec => {
    totalSections++;
    const ast = parseHtml(sec.html);
    const bodyMd = renderBlocks(ast.children);
    const imgs = (bodyMd.match(/!\[[^\]]*\]\(<\/assets\/articles\//g) || []).length;
    totalImages += imgs;
    return `## ${sec.title}\n\n${bodyMd}`.trim();
  });

  const mdContent = fmLines.join('\n') + sectionBlocks.join('\n\n') + '\n';
  fs.writeFileSync(path.join(OUT_DIR, `${n.id}.md`), mdContent, 'utf8');
}

console.log(`Migrated ${notes.length} notes, ${totalSections} sections, ${totalImages} article images -> ${OUT_DIR}`);
