import fs from 'node:fs';
import path from 'node:path';

function readWebpDimensions(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  if (buf.length < 30 || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  switch (buf.toString('ascii', 12, 16)) {
    case 'VP8X':
      return [buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1];
    case 'VP8L':
      return [(buf.readUInt32LE(21) & 16383) + 1, ((buf.readUInt32LE(21) >>> 14) & 16383) + 1];
    case 'VP8 ':
      return [buf.readUInt16LE(26) & 16383, buf.readUInt16LE(28) & 16383];
    default:
      return null;
  }
}

function hastText(node) {
  if (!node) return '';
  if (node.type === 'text') return node.value || '';
  if (Array.isArray(node.children)) return node.children.map(hastText).join('');
  return '';
}

function ragDiagramNode() {
  const arrowSvg = () => ({
    type: 'element',
    tagName: 'svg',
    properties: {
      width: '16',
      height: '16',
      viewBox: '0 0 24 24',
      'aria-hidden': 'true',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '1.75',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    },
    children: [{ type: 'element', tagName: 'path', properties: { d: 'M3 12h18m-7-7 7 7-7 7' }, children: [] }],
  });
  const rows = [
    ['01', ['文档', '切分与编码', '写入索引']],
    ['02', ['问题', '检索片段', '生成回答']],
  ];
  return {
    type: 'element',
    tagName: 'figure',
    properties: { className: ['ink-flow'] },
    children: rows.map(([num, steps]) => {
      const rowChildren = [{ type: 'element', tagName: 'em', properties: {}, children: [{ type: 'text', value: num }] }];
      steps.forEach((label, idx) => {
        if (idx > 0) rowChildren.push(arrowSvg());
        rowChildren.push({
          type: 'element',
          tagName: 'span',
          properties: {},
          children: [{ type: 'text', value: label }],
        });
      });
      return { type: 'element', tagName: 'div', properties: {}, children: rowChildren };
    }),
  };
}

function ragMarginNoteNode() {
  return {
    type: 'element',
    tagName: 'div',
    properties: { className: ['margin-note'] },
    children: [
      { type: 'element', tagName: 'b', properties: {}, children: [{ type: 'text', value: '旁注' }] },
      {
        type: 'text',
        value: '试着单独读一段切片。如果只剩下「它」和「这个方法」，先看看上一段的主语有没有被切掉。',
      },
    ],
  };
}

/**
 * Shiki transformer that maps github-light colors to Aurora's semantic CSS classes (.tok-*)
 * so Light, Warm, and Dark reading papers share one clean token-driven palette without inline styles.
 */
export function auroraShikiTransformer() {
  const ALLOWED = new Set(['D73A49', '005CC5', 'E36209', '032F62', '22863A', '6F42C1', '6A737D']);
  return {
    name: 'aurora-shiki-tokens',
    preprocess(code, options) {
      const rawMeta = options.meta?.__raw || '';
      const lang = (options.lang || '').toLowerCase();
      options._auroraOrigLang = lang;
      options._auroraMeta = {
        file: rawMeta.match(/title="([^"]+)"/)?.[1] || '',
        lines: rawMeta.match(/\{([0-9,-]+)\}/)?.[1] || '',
        group: rawMeta.match(/group="([^"]+)"/)?.[1] || '',
      };
      if (lang === 'latex') {
        if (code.trimStart().startsWith('---')) options.lang = 'yaml';
        else if (code.trimStart().startsWith('# ')) options.lang = 'markdown';
        else options.lang = 'text';
      } else if (lang === 'yml') {
        options.lang = 'yaml';
      }
    },
    pre(node) {
      delete node.properties.style;
      delete node.properties.tabindex;
      delete node.properties.class;
      delete node.properties.className;
    },
    code(node) {
      delete node.properties.style;
      const origLang = this.options._auroraOrigLang || this.options.lang || '';
      if (origLang) {
        node.properties.className = [`language-${origLang}`];
      }
      const meta = this.options._auroraMeta || {};
      if (meta.file) node.properties['data-file'] = meta.file;
      if (meta.lines) node.properties['data-lines'] = meta.lines;
      if (meta.group) node.properties['data-group'] = meta.group;
    },
    span(node) {
      const style = String(node.properties?.style || '');
      delete node.properties.style;
      const match = style.match(/color:\s*#([0-9a-fA-F]{6})/);
      if (match) {
        const hex = match[1].toUpperCase();
        if (ALLOWED.has(hex)) {
          node.properties.className = [`tok-${hex}`];
        }
      }
    },
  };
}

/**
 * Rehype plugin that transforms standard Markdown AST into Aurora's exact reader DOM:
 * - Wraps tables in <div class="table-scroll"> and strips inline align/style
 * - Adds intrinsic width/height + lazy decoding + .illustration class to local WebP images
 * - Adds target="_blank" rel="noopener noreferrer" to external links
 * - Groups top-level <h2> sections into <section class="chapter" id="partN"> with <h3 id="partN-M">
 */
export function rehypeAuroraArticle() {
  const publicDir = path.resolve(process.cwd(), 'public');

  function transformTree(node, parent) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'element') {
      if ((node.tagName === 'th' || node.tagName === 'td') && node.properties) {
        delete node.properties.align;
        delete node.properties.style;
      }
      if (node.tagName === 'a' && node.properties?.href) {
        const href = String(node.properties.href);
        if (/^https?:\/\//i.test(href)) {
          node.properties.target = '_blank';
          node.properties.rel = 'noopener noreferrer';
        }
      }
      if (node.tagName === 'img' && node.properties?.src) {
        const src = String(node.properties.src);
        const rel = decodeURIComponent(src).replace(/^\/+/, '');
        const abs = path.join(publicDir, rel);
        const dims = readWebpDimensions(abs);
        node.properties.className = ['illustration'];
        node.properties.loading = 'lazy';
        node.properties.decoding = 'async';
        const title = node.properties.title || path.basename(rel, path.extname(rel));
        node.properties['data-title'] = String(title);
        delete node.properties.title;
        if (dims) {
          node.properties.width = dims[0];
          node.properties.height = dims[1];
        }
      }
    }

    if (Array.isArray(node.children)) {
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        transformTree(child, node);
        if (child.type === 'element' && child.tagName === 'table') {
          const alreadyWrapped =
            node.type === 'element' &&
            node.tagName === 'div' &&
            Array.isArray(node.properties?.className) &&
            node.properties.className.includes('table-scroll');
          if (!alreadyWrapped) {
            node.children[i] = {
              type: 'element',
              tagName: 'div',
              properties: { className: ['table-scroll'] },
              children: [child],
            };
          }
        }
      }
    }
  }

  return (tree, file) => {
    transformTree(tree, null);

    const filePath = String(file?.history?.[0] || '').replace(/\\/g, '/');
    const isNote = filePath.includes('/src/content/notes/');
    if (!isNote) return;
    const isRag = filePath.endsWith('/rag-basics.md');

    const sections = [];
    let current = null;

    for (const node of tree.children) {
      if (node.type === 'text' && !node.value.trim()) continue;
      if (node.type === 'element' && node.tagName === 'h2') {
        if (current) sections.push(current);
        current = { heading: node, nodes: [] };
      } else {
        if (!current) {
          current = {
            heading: {
              type: 'element',
              tagName: 'h2',
              properties: {},
              children: [{ type: 'text', value: '导读' }],
            },
            nodes: [],
          };
        }
        current.nodes.push(node);
      }
    }
    if (current) sections.push(current);

    tree.children = sections.map((sec, i) => {
      let subIdx = 0;
      for (const n of sec.nodes) {
        if (n.type === 'element' && n.tagName === 'h3') {
          n.properties = n.properties || {};
          n.properties.id = `part${i}-${subIdx++}`;
        }
      }
      // Clean raw heading id so chapter container owns #part{i}
      if (sec.heading.properties) delete sec.heading.properties.id;

      const children = [sec.heading];
      if (isRag && i === 0) children.push(ragDiagramNode());
      children.push(...sec.nodes);
      if (isRag && i === 9) children.push(ragMarginNoteNode());

      return {
        type: 'element',
        tagName: 'section',
        properties: { className: ['chapter'], id: `part${i}` },
        children,
      };
    });
  };
}
