import { h } from 'hastscript';
import { ic } from '../utils/icons.ts';

const icon = name => ({ type: 'raw', value: ic(name, 16) });
const labels = { NOTE: '说明', TIP: '提示', IMPORTANT: '重点', WARNING: '注意', CAUTION: '风险' };
const languages = {
  java: 'Java',
  javascript: 'JavaScript',
  js: 'JavaScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  json: 'JSON',
  shell: 'Shell',
  bash: 'Shell',
  sh: 'Shell',
  powershell: 'PowerShell',
  ps1: 'PowerShell',
  markdown: 'Markdown',
  md: 'Markdown',
  yml: 'YAML',
  yaml: 'YAML',
  sql: 'SQL',
  css: 'CSS',
  html: 'HTML',
  xml: 'XML',
  nginx: 'Nginx',
  http: 'HTTP',
  diff: 'Diff',
  text: 'Text',
};

export function textOf(node) {
  return node.type === 'text' ? node.value : (node.children || []).map(textOf).join('');
}

export function markCallout(node) {
  const body = node.children.find(child => child.tagName === 'p') || node;
  const first = body.children[0];
  if (first?.type !== 'text') return;
  const marker = first.value.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*|^注意：/);
  if (!marker) return;
  const kind = marker[1] || 'WARNING';
  node.properties.className = [...(node.properties.className || []), 'callout', kind];
  first.value = first.value.slice(marker[0].length);
  const symbol = kind === 'WARNING' || kind === 'CAUTION' ? 'warning' : 'info';
  body.children.unshift(h('b', icon(symbol), ' ' + labels[kind]));
}

function languageLabel(lang, content) {
  if (lang !== 'latex') return Object.hasOwn(languages, lang) ? languages[lang] : lang.toUpperCase() || '示例';
  if (/[├└]──/.test(content)) return '目录结构';
  if (content.startsWith('---')) return 'YAML';
  if (content.startsWith('# ')) return 'Markdown';
  if (content.startsWith('data:')) return 'SSE';
  return content.startsWith('feat(') ? '提交说明' : '示例';
}

// Preserve Shiki token nodes and newline separators so copying still reads the exact source.
export function snippet(pre, { compact = false } = {}) {
  const code = pre.children[0];
  if (code?.tagName !== 'code') return pre;
  const props = code.properties;
  const lang = (props.className?.[0] || '').replace(/^language-/, '');
  const label = languageLabel(lang, textOf(code).trim());
  if (lang === 'latex' && label === '示例') props.className = ['language-text'];
  const ranges = (props['data-lines'] || '').split(',').map(r => r.split('-').map(Number));
  const rows = code.children.filter(c => c.tagName === 'span');
  if (!rows.length && code.children.every(c => c.type === 'text')) {
    const lines = textOf(code).split('\n');
    code.children = lines.flatMap((line, i) => {
      if (!line && i === lines.length - 1) return [];
      const row = h('span', line);
      rows.push(row);
      return i === lines.length - 1 ? [row] : [row, { type: 'text', value: '\n' }];
    });
  }
  rows.forEach((row, i) => {
    const classes = ['source-line'];
    if (ranges.some(([a, b = a]) => a <= i + 1 && i + 1 <= b)) classes.push('emphasis');
    if (lang === 'diff') {
      const sign = textOf(row)[0];
      classes.push(sign === '+' ? 'added' : sign === '-' ? 'removed' : 'context');
    }
    delete row.properties.class;
    row.properties.className = classes;
    row.properties['data-line'] = i + 1;
  });
  pre.properties = pre.properties || {};
  const existingPreCls = Array.isArray(pre.properties.className) ? pre.properties.className : [];
  if (!existingPreCls.includes('numbered')) pre.properties.className = [...existingPreCls, 'numbered'];

  const title = label + (props['data-file'] ? ' · ' + props['data-file'] : '');
  const dots = h('div.snippet-dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const titleSpan = h('span.snippet-title', title);
  const tools = compact
    ? h('div.snippet-tools',
        h('button', { type: 'button', 'data-do': 'copy-code' }, icon('copy'), '复制代码'),
      )
    : h('div.snippet-tools',
        h('button', { type: 'button', 'data-do': 'numbers', 'aria-pressed': 'true' }, '行号'),
        h('button', { type: 'button', 'data-do': 'wrap', 'aria-pressed': 'false' }, '自动换行'),
        h('button', { type: 'button', 'data-do': 'copy-code' }, icon('copy'), '复制代码'),
        h('button.zoom-code', { type: 'button', 'data-do': 'fullscreen', 'aria-label': '全屏代码', title: '全屏代码' }, icon('expand')),
      );
  const head = h('div.snippet-head', dots, titleSpan, tools);
  const folded = rows.length > 28;
  const block = h(folded ? 'div.snippet.collapsed' : 'div.snippet', head, pre);
  if (folded) {
    block.children.push(h('button.unfold-code', {
      type: 'button', 'data-do': 'unfold', 'aria-expanded': 'false', 'data-count': rows.length,
    }, `展开全部 ${rows.length} 行`));
  }
  return block;
}

export function plate(paragraph, index) {
  const children = paragraph.children.filter(c => c.type !== 'text' || c.value.trim());
  const image = children[0];
  // Keep mixed text and linked images intact. A figure can't live inside a paragraph.
  if (children.length !== 1 || image?.tagName !== 'img') return paragraph;
  return h('figure.plate', h('button.enlarge', {
    'data-do': 'image', 'data-index': index, 'aria-label': '放大查看 ' + (image.properties.alt || ''),
  }, image));
}
