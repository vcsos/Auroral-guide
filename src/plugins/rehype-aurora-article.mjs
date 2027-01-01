import path from 'node:path';
import { chapterDetails, headingMarker } from '../utils/chapters.ts';
import sharp from 'sharp';
import {
  RESPONSIVE_MIN_WIDTH,
  RESPONSIVE_SIZES,
  RESPONSIVE_WIDTH,
  isResponsiveRasterPath,
  resolveLocalImageFile,
  responsiveVariantUrl,
} from '../utils/responsive-images.ts';
import { markCallout, plate, snippet, textOf } from './reader-blocks.mjs';

async function prepareImage(node, isFirst) {
  const props = node.properties;
  const src = String(props.src);
  props.className = ['illustration'];
  props.loading = isFirst ? 'eager' : 'lazy';
  props.decoding = 'async';
  if (isFirst) props.fetchpriority = 'high';
  let url = src.split(/[?#]/)[0];
  try { url = decodeURIComponent(url); } catch { return; }
  props['data-title'] = String(props.title || path.basename(url, path.extname(url)));
  delete props.title;
  const file = resolveLocalImageFile(url);
  if (!file) return;
  try {
    const meta = await sharp(file).metadata();
    const { width, height } = meta.autoOrient || meta;
    if (width && height) {
      Object.assign(props, { width, height });
      if (width > RESPONSIVE_MIN_WIDTH && isResponsiveRasterPath(url)) {
        const origHref = src.split(/[?#]/)[0].replace(/\s/g, '%20').replace(/,/g, '%2C');
        props.srcSet = `${responsiveVariantUrl(url)} ${RESPONSIVE_WIDTH}w, ${origHref} ${width}w`;
        props.sizes = RESPONSIVE_SIZES;
      }
    }
  } catch {
    // Keep the URL intact for the publication audit and the reader's retry control.
  }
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
 * - Adds intrinsic width/height + lazy decoding + .illustration class to local images
 * - Adds target="_blank" rel="noopener noreferrer" to external links
 * - Groups top-level <h2> sections into <section class="chapter" id="partN"> with <h3 id="partN-M">
 */
export function rehypeAuroraArticle() {
  async function transformTree(node, state) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'element') {
      if ((node.tagName === 'th' || node.tagName === 'td') && node.properties) {
        if (node.tagName === 'td' && /^[+−-]?[\d,]+(?:\.\d+)?%?$/.test(textOf(node).trim())) {
          node.properties.className = ['numeric'];
        }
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
        await prepareImage(node, state.images === 0);
        state.images++;
      }
    }

    if (Array.isArray(node.children)) {
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        const index = state.images;
        await transformTree(child, state);
        if (child.tagName === 'pre') node.children[i] = snippet(child);
        if (child.tagName === 'blockquote' || (child.tagName === 'p' && node.type === 'root')) markCallout(child);
        if (child.tagName === 'p' && state.images > index) node.children[i] = plate(child, index);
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

  function transformCollectionBlocks(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'element' && node.tagName === 'a' && node.properties?.href) {
      const href = String(node.properties.href);
      if (/^https?:\/\//i.test(href)) {
        node.properties.target = '_blank';
        node.properties.rel = 'noopener noreferrer';
      }
    }
    if (!Array.isArray(node.children)) return;
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      transformCollectionBlocks(child);
      if (child.tagName === 'pre') node.children[i] = snippet(child, { compact: true });
      if (child.tagName === 'blockquote') markCallout(child);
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

  return async (tree, file) => {

    const filePath = String(file?.history?.[0] || '').replace(/\\/g, '/');
    const isNote = filePath.includes('/src/content/notes/');
    if (!isNote) {
      if (filePath.includes('/src/content/')) transformCollectionBlocks(tree);
      return;
    }
    await transformTree(tree, { images: 0 });
    const { chapters, problems } = chapterDetails(String(file.value), path.basename(filePath, '.md'));
    if (problems.length) throw new Error(filePath + ': ' + problems[0].message + ' ' + problems[0].value);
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

    function stripMarker(heading) {
      const tail = heading.children.at(-1);
      if (tail?.type === 'text') tail.value = tail.value.replace(headingMarker, '');
    }

    tree.children = sections.map((sec, i) => {
      const chapter = chapters[i];
      let subIdx = 0;
      for (const n of sec.nodes) {
        if (n.type === 'element' && n.tagName === 'h3') {
          n.properties = n.properties || {};
          const sub = chapter.subs[subIdx++];
          stripMarker(n);
          n.properties.id = sub.id;
          if (sub.alias) n.children.push({
            type: 'element', tagName: 'span', children: [],
            properties: { id: sub.alias, className: ['anchor-alias'], ariaHidden: 'true' },
          });
        }
      }
      stripMarker(sec.heading);
      // Keep numeric URLs usable before JavaScript loads.
      if (chapter.alias) sec.heading.properties.id = chapter.alias;
      else delete sec.heading.properties.id;

      const children = [sec.heading];
      if (isRag && chapter.id === 'rag') children.push(ragDiagramNode());
      children.push(...sec.nodes);
      if (isRag && chapter.id === 'document-splitting') children.push(ragMarginNoteNode());

      return {
        type: 'element',
        tagName: 'section',
        properties: { className: ['chapter'], id: chapter.id },
        children,
      };
    });
  };
}
