import { ic } from '../utils/icons';
import { esc, withBase } from '../utils/paths';
import {
  getCompleted,
  getReadingMap,
  notify,
  readStore,
  saveStore,
  showModalDialog,
} from './storage';
import { isNightMode } from './theme';
import { initShareCardBindings, type ShareNoteMeta } from './share-card';

export interface ReaderBootPayload {
  note: ShareNoteMeta;
  chapters: string[];
  tracks: { id: string; ids: string[] }[];
  notesOrder: { id: string; title: string }[];
}

const PREF_OPTIONS: Record<string, string[]> = {
  tree: ['书籍目录', '展开当前章', '全部展开'],
  face: ['正文字体', '无衬线', '宋体', 'MiSans'],
  leading: ['行间距', '紧凑', '标准', '宽松'],
  spacing: ['段间距', '0.75×', '1×', '1.25×', '1.5×'],
  measure: ['阅读宽度', '舒适', '标准', '全宽'],
  paper: ['阅读背景', '纯白', '暖白', '深色'],
  links: ['链接颜色', '微信蓝', '跟随主题'],
};

const FONT_CHOICES = ['sans', 'serif', 'misans'] as const;

function ragChartSvg(): string {
  return `<svg viewBox="0 0 760 228" role="img" aria-label="RAG 索引与检索流程图">
    <defs>
      <marker id="rag-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M1 1.5 8.5 5 1 8.5" fill="none" stroke="var(--control-line)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      </marker>
      <marker id="rag-arrow-blue" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M1 1.5 8.5 5 1 8.5" fill="none" stroke="var(--blue)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      </marker>
    </defs>
    <text x="16" y="24" fill="var(--muted)" font-size="13" font-weight="500">01 离线建索引</text>
    <text x="16" y="138" fill="var(--muted)" font-size="13" font-weight="500">02 在线查片段</text>
    <g fill="var(--paper)" stroke="var(--line)" stroke-width="1.5">
      <rect x="16" y="38" width="144" height="54" rx="8"/>
      <rect x="242" y="38" width="176" height="54" rx="8"/>
      <rect x="16" y="152" width="144" height="54" rx="8"/>
      <rect x="242" y="152" width="176" height="54" rx="8"/>
      <rect x="504" y="152" width="240" height="54" rx="8"/>
    </g>
    <g fill="var(--pale)" stroke="var(--blue)" stroke-width="1.5">
      <path d="M504 48c0-6.5 53.7-11 120-11s120 4.5 120 11v34c0 6.5-53.7 11-120 11s-120-4.5-120-11Z"/>
      <ellipse cx="624" cy="48" rx="120" ry="11"/>
    </g>
    <g fill="none" stroke="var(--control-line)" stroke-width="1.6">
      <path d="M160 65h76" marker-end="url(#rag-arrow)"/>
      <path d="M418 65h80" marker-end="url(#rag-arrow)"/>
      <path d="M160 179h76" marker-end="url(#rag-arrow)"/>
      <path d="M418 179h80" marker-end="url(#rag-arrow)"/>
    </g>
    <path d="M624 93v28H330v25" fill="none" stroke="var(--blue)" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#rag-arrow-blue)"/>
    <text x="480" y="114" text-anchor="middle" fill="var(--blue)" font-size="13" font-weight="500">召回相关上下文</text>
    <g fill="var(--ink)" font-size="16" font-weight="500" text-anchor="middle" dominant-baseline="central">
      <text x="88" y="65">原始文档</text>
      <text x="330" y="65">切分与向量编码</text>
      <text x="624" y="72" fill="var(--blue)" font-weight="600">向量索引</text>
      <text x="88" y="179">用户提问</text>
      <text x="330" y="179">检索相关片段</text>
      <text x="624" y="179">拼接上下文并生成回答</text>
    </g>
  </svg>`;
}

function ragChartButton(): HTMLElement {
  const button = document.createElement('button');
  button.className = 'chart-trigger';
  button.textContent = '查看流程图';
  button.setAttribute('aria-expanded', 'false');
  const output = document.createElement('div');
  output.className = 'chart-output';
  button.onclick = () => {
    if (output.firstChild) {
      output.hidden = !output.hidden;
      button.setAttribute('aria-expanded', String(!output.hidden));
      button.textContent = output.hidden ? '查看流程图' : '收起流程图';
      return;
    }
    output.innerHTML = ragChartSvg();
    button.setAttribute('aria-expanded', 'true');
    button.textContent = '收起流程图';
  };
  const box = document.createElement('div');
  box.append(button, output);
  return box;
}

function renderNotes(): void {
  const labels: Record<string, string> = {
    NOTE: '说明',
    TIP: '提示',
    IMPORTANT: '重点',
    WARNING: '注意',
    CAUTION: '风险',
  };
  for (const el of document.querySelectorAll<HTMLElement>('.chapter blockquote, .chapter > p')) {
    const body = el.querySelector('p') || el;
    const text = body.firstChild as Text | null;
    if (!text || text.nodeType !== 3) continue;
    const marker = text.data.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*|^注意：/);
    if (!marker) continue;
    const kind = marker[1] || 'WARNING';
    el.classList.add('callout', kind);
    text.data = text.data.slice(marker[0].length);
    const label = document.createElement('b');
    label.innerHTML = ic(['WARNING', 'CAUTION'].includes(kind) ? 'warning' : 'info', 16) + ' ' + labels[kind];
    body.prepend(label);
  }
  const flow = document.querySelector('.ink-flow');
  if (flow) flow.after(ragChartButton());
}

function enhanceCode(block: HTMLElement, pre: HTMLPreElement, code: HTMLElement, lang: string): void {
  const lines = (code.textContent || '').split('\n');
  if (lines.at(-1) === '') lines.pop();
  const controls = block.querySelector<HTMLElement>('.snippet-head')!;
  const mark = code.dataset.lines || '';
  const numbers = new Set<number>();
  for (const range of mark.split(',')) {
    const [from, to = from] = range.split('-').map(Number);
    if (from > 0) for (let i = from; i <= Math.min(to, lines.length); i++) numbers.add(i);
  }
  if (code.dataset.file) {
    const span = controls.querySelector('span');
    if (span) span.textContent += ' · ' + code.dataset.file;
  }

  const count = document.createElement('button');
  count.textContent = '行号';
  count.setAttribute('aria-pressed', 'false');
  count.onclick = () => {
    if (pre.classList.contains('soft-wrap')) {
      controls.querySelector<HTMLButtonElement>('[data-do="wrap"]')?.click();
    }
    count.setAttribute('aria-pressed', String(pre.classList.toggle('numbered')));
  };
  controls.querySelector('[data-do="wrap"]')?.before(count);

  if (document.fullscreenEnabled) {
    const zoom = document.createElement('button');
    zoom.innerHTML = ic('expand', 16);
    zoom.className = 'zoom-code';
    zoom.setAttribute('aria-label', '全屏代码');
    zoom.title = '全屏代码';
    zoom.onclick = async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      try {
        await block.requestFullscreen();
      } catch {
        notify('当前浏览器不支持全屏');
      }
    };
    controls.append(zoom);
  }

  if (lines.length > 28) {
    const expand = document.createElement('button');
    expand.className = 'unfold-code';
    const toggle = (collapsed: boolean) => {
      block.classList.toggle('collapsed', collapsed);
      expand.setAttribute('aria-expanded', String(!collapsed));
      expand.textContent = collapsed ? `展开全部 ${lines.length} 行` : '收起代码';
    };
    toggle(true);
    expand.onclick = () => {
      const collapse = !block.classList.contains('collapsed');
      toggle(collapse);
      if (collapse && block.getBoundingClientRect().top < 0) block.scrollIntoView({ block: 'start' });
    };
    block.append(expand);
  }

  const source = code.textContent || '';
  const walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  const out = document.createDocumentFragment();
  let index = 0;
  function makeLine() {
    const row = document.createElement('span');
    row.className = 'source-line';
    row.dataset.line = String(++index);
    if (numbers.has(index)) row.classList.add('emphasis');
    if (lang === 'diff') {
      row.classList.add(lines[index - 1]?.startsWith('+') ? 'added' : lines[index - 1]?.startsWith('-') ? 'removed' : 'context');
    }
    out.append(row);
    return row;
  }
  let row = makeLine();
  for (const node of nodes) {
    const pieces = node.data.split('\n');
    pieces.forEach((piece, j) => {
      if (j) {
        out.append('\n');
        row = makeLine();
      }
      if (!piece) return;
      if (node.parentNode === code) row.append(piece);
      else {
        const token = node.parentNode!.cloneNode(false);
        token.textContent = piece;
        row.append(token);
      }
    });
  }
  if (!row.hasChildNodes() && source.endsWith('\n')) row.remove();
  if (out.textContent === source) code.replaceChildren(out);
}

function setupCodeTabs(): void {
  for (const code of document.querySelectorAll<HTMLElement>('.chapter code[data-group]')) {
    const first = code.closest<HTMLElement>('.snippet');
    if (!first || first.closest('.code-group')) continue;
    const blocks: HTMLElement[] = [first];
    while (
      blocks.at(-1)!.nextElementSibling?.matches('.snippet') &&
      blocks.at(-1)!.nextElementSibling!.querySelector('code')?.dataset.group === code.dataset.group
    ) {
      blocks.push(blocks.at(-1)!.nextElementSibling as HTMLElement);
    }
    if (blocks.length < 2) continue;
    const group = document.createElement('div');
    const tabs = document.createElement('div');
    group.className = 'code-group';
    first.before(group);
    group.append(tabs, ...blocks);
    blocks.forEach((item, i) => {
      const tab = document.createElement('button');
      tab.textContent = item.querySelector('.snippet-head span')?.textContent || '';
      tab.onclick = () =>
        blocks.forEach((block, j) => {
          block.hidden = i !== j;
          tabs.children[j]?.setAttribute('aria-pressed', String(i === j));
        });
      tabs.append(tab);
    });
    (tabs.firstChild as HTMLButtonElement | null)?.click();
  }
}

function prepareChapters(): void {
  renderNotes();
  for (const cell of document.querySelectorAll<HTMLElement>('.table-scroll td')) {
    if (/^[+−-]?[\d,]+(?:\.\d+)?%?$/.test(cell.textContent?.trim() || '')) {
      cell.classList.add('numeric');
    }
  }
  const images = [...document.querySelectorAll<HTMLImageElement>('.chapter img.illustration')];
  if (images.length) {
    document
      .querySelector('.crumb')
      ?.insertAdjacentHTML('beforeend', `<button data-do="image" class="gallery-link">${ic('gallery', 16)}配图 ${images.length}</button>`);
  }
  images.forEach((img, i) => {
    const figure = document.createElement('figure');
    figure.className = 'plate';
    const button = document.createElement('button');
    button.className = 'enlarge';
    button.dataset.do = 'image';
    button.dataset.index = String(i);
    button.setAttribute('aria-label', '放大查看 ' + (img.alt || ''));
    figure.append(button);
    const parent = img.parentElement;
    const host =
      parent && parent.tagName === 'P' && parent.children.length === 1 && !(parent.textContent || '').trim()
        ? parent
        : img;
    host.replaceWith(figure);
    button.append(img);
    img.addEventListener('error', () => {
      const retry = document.createElement('button');
      retry.className = 'retry-img';
      retry.textContent = '图片加载失败，点击重试';
      retry.onclick = () => {
        retry.remove();
        button.hidden = false;
        img.src = img.src;
      };
      button.hidden = true;
      figure.append(retry);
    });
  });

  document.querySelectorAll<HTMLElement>('.chapter pre > code').forEach(code => {
    const pre = code.parentNode as HTMLPreElement;
    const lang = (code.className || '').replace(/^language-/, '');
    const text = (code.textContent || '').trim();
    const labelMap: Record<string, string> = {
      java: 'Java',
      shell: 'Shell',
      bash: 'Shell',
      markdown: 'Markdown',
      typescript: 'TypeScript',
      yml: 'YAML',
      yaml: 'YAML',
    };
    const label =
      lang === 'latex'
        ? /[├└]──/.test(text)
          ? '目录结构'
          : text.startsWith('---')
            ? 'YAML'
            : text.startsWith('# ')
              ? 'Markdown'
              : text.startsWith('data:')
                ? 'SSE'
                : text.startsWith('feat(')
                  ? '提交说明'
                  : '示例'
        : labelMap[lang] || lang.toUpperCase() || '示例';
    if (lang === 'latex' && label === '示例') code.className = 'language-text';
    const block = document.createElement('div');
    block.className = 'snippet';
    block.innerHTML = `<div class="snippet-head"><span>${esc(label)}</span>
      <button data-do="wrap" aria-pressed="false">自动换行</button>
      <button data-do="copy-code">${ic('copy', 16)}复制代码</button></div>`;
    pre.replaceWith(block);
    block.append(pre);
    enhanceCode(block, pre, code, lang);
  });

  setupCodeTabs();
  const selected = document.querySelector<HTMLElement>('.left .selected');
  if (selected && selected.parentElement && selected.offsetTop + selected.offsetHeight > selected.parentElement.clientHeight) {
    selected.parentElement.scrollTop = selected.offsetTop - selected.parentElement.clientHeight * 0.45;
  }
}

async function copyLink(hash?: string): Promise<void> {
  const base = location.origin + location.pathname;
  const url = hash ? base + hash : base;
  try {
    await navigator.clipboard.writeText(url);
    notify(hash ? '已复制章节链接' : '已复制文章链接');
  } catch {
    const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
    if (!dialog) return;
    dialog.className = '';
    dialog.innerHTML = `<div class="modal"><div class="head"><h2 id="modal-title">手动复制${hash ? '章节' : '文章'}链接</h2><button data-do="close" title="关闭" aria-label="关闭">${ic('close', 20)}</button></div><label><input aria-label="URL" readonly></label></div>`;
    const field = dialog.querySelector<HTMLInputElement>('input')!;
    field.value = url;
    showModalDialog(dialog);
    field.select();
  }
}

async function copyCodeBlock(button: HTMLButtonElement): Promise<void> {
  const code = button.closest('.snippet')?.querySelector('code');
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code.textContent || '');
    button.innerHTML = ic('check', 16) + '已复制';
    clearTimeout((button as any)._resetTimer);
    (button as any)._resetTimer = setTimeout(() => {
      button.innerHTML = ic('copy', 16) + '复制代码';
    }, 1800);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    notify('已选中代码，请使用系统复制功能');
  }
}

function highlightTerm(section: HTMLElement, term: string): HTMLElement | null {
  const lowTerm = term.toLowerCase();
  const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const start = node.data.toLowerCase().indexOf(lowTerm);
    if (start < 0 || node.parentElement?.closest('mark')) continue;
    const range = new Range();
    range.setStart(node, start);
    range.setEnd(node, start + term.length);
    const mark = document.createElement('mark');
    range.surroundContents(mark);
    return mark;
  }
  for (const code of section.querySelectorAll('pre code')) {
    const start = (code.textContent || '').toLowerCase().indexOf(lowTerm);
    if (start < 0) continue;
    const text = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    const ranges: Range[] = [];
    let pos = 0;
    while (text.nextNode()) {
      const node = text.currentNode as Text;
      const end = pos + node.length;
      if (end > start && pos < start + term.length) {
        const r = new Range();
        r.setStart(node, Math.max(0, start - pos));
        r.setEnd(node, Math.min(node.length, start + term.length - pos));
        ranges.push(r);
      }
      pos = end;
    }
    for (const r of ranges) r.surroundContents(document.createElement('mark'));
    return code.querySelector('mark');
  }
  return null;
}

function checkOverflow(el: HTMLElement): void {
  const overflow = el.scrollWidth > el.clientWidth + 1;
  el.tabIndex = overflow ? 0 : -1;
  el.classList.toggle('has-more', overflow && el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
}

function watchOverflow(): ResizeObserver {
  const ro = new ResizeObserver(entries => entries.forEach(({ target }) => checkOverflow(target as HTMLElement)));
  const blocks = [...document.querySelectorAll<HTMLElement>('.chapter pre, .table-scroll')];
  blocks.forEach((el, i) => {
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', (el.matches('pre') ? '代码示例 ' : '数据表格 ') + (i + 1));
    ro.observe(el);
    el.addEventListener('scroll', () => checkOverflow(el), { passive: true });
    checkOverflow(el);
  });
  return ro;
}

function zoomImage(zoom: boolean): void {
  const panel = document.querySelector<HTMLElement>('.viewer .viewport');
  const button = document.querySelector<HTMLButtonElement>('.viewer [data-do="zoom"]');
  if (!panel || !button) return;
  panel.classList.toggle('zoomed', zoom);
  button.innerHTML = ic(zoom ? 'collapse' : 'zoom') + `<span>${zoom ? '适应窗口' : '原始尺寸'}</span>`;
  button.setAttribute('aria-label', zoom ? '适应窗口' : '原始尺寸');
  panel.scrollTo((panel.scrollWidth - panel.clientWidth) / 2, (panel.scrollHeight - panel.clientHeight) / 2);
}

function viewImage(index: number): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  const images = [...document.querySelectorAll<HTMLImageElement>('.chapter img.illustration')];
  if (!dialog || !images.length) return;
  const i = ((index % images.length) + images.length) % images.length;
  const img = images[i];
  const localFile = location.protocol === 'file:';

  if (!dialog.open) {
    dialog.className = 'viewer';
    dialog.innerHTML = `<div class="viewer-top"><strong id="modal-title"></strong>
      <button data-do="zoom" title="切换缩放"></button>
      <a ${
        localFile
          ? 'target="_blank" rel="noopener noreferrer" aria-label="在新标签页打开原图" title="在新标签页打开原图（右键另存）"'
          : 'download aria-label="下载原图" title="下载原图"'
      }>${ic(localFile ? 'arrow' : 'download')}</a>
      <button data-do="close" title="关闭大图" aria-label="关闭大图">${ic('close', 20)}</button></div>
      <div class="viewport" tabindex="0" aria-label="原图预览"><img alt=""></div>
      <div class="viewer-foot">
        <button data-do="previous" title="上一张" aria-label="上一张">${ic('back', 20)}</button>
        <output aria-live="polite"></output>
        <button data-do="next" title="下一张" aria-label="下一张">${ic('right', 20)}</button>
      </div>`;
    dialog.classList.toggle('single', images.length === 1);
    showModalDialog(dialog);
    dialog.querySelector<HTMLElement>('.viewer [data-do="close"]')?.focus({ preventScroll: true });
  }
  dialog.dataset.image = String(i);
  const source = img.getAttribute('src') || '';
  const viewerImg = dialog.querySelector<HTMLImageElement>('.viewer img')!;
  const viewerLink = dialog.querySelector<HTMLAnchorElement>('.viewer a')!;
  const titleEl = dialog.querySelector<HTMLElement>('#modal-title')!;
  const outEl = dialog.querySelector<HTMLElement>('.viewer output')!;
  viewerImg.src = source;
  viewerImg.alt = img.alt;
  viewerLink.href = source;
  titleEl.textContent = img.dataset.title || img.alt;
  outEl.textContent = `${i + 1} / ${images.length}`;
  zoomImage(false);
}

export async function initReader(payload: ReaderBootPayload): Promise<void> {
  const { note, chapters, tracks } = payload;
  const main = document.querySelector<HTMLElement>('main#main')!;
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog')!;

  // Upgrade neighbours dynamically if user arrived from a learning path track
  let activeSeries = '';
  try {
    activeSeries = history.state?.series || sessionStorage.getItem('a2-series') || '';
    if (activeSeries) sessionStorage.removeItem('a2-series');
  } catch {}
  const matchedTrack = tracks.find(t => t.id === activeSeries && t.ids.includes(note.id));
  if (matchedTrack) {
    history.replaceState({ ...history.state, series: matchedTrack.id }, '');
    const idx = matchedTrack.ids.indexOf(note.id);
    const byNote = new Map(payload.notesOrder.map(n => [n.id, n]));
    const base = document.body.dataset.base || '/';
    const neighBox = document.querySelector<HTMLElement>('.neighbours');
    if (neighBox) {
      neighBox.innerHTML = [-1, 1]
        .map(d => {
          const targetId = matchedTrack.ids[idx + d];
          const item = targetId ? byNote.get(targetId) : undefined;
          return item
            ? `<a href="${withBase(`/notes/${item.id}`, base)}" data-series="${esc(matchedTrack.id)}"><small>${d < 0 ? '← 上一篇' : '下一篇 →'}</small><strong>${esc(item.title)}</strong></a>`
            : '<span></span>';
        })
        .join('');
    }
  }

  prepareChapters();

  // Build TOC tree & heading copy anchors
  let lastChapter = -1;
  let previousSub: string | undefined;
  let previousActive: HTMLElement | null = null;

  const rootStyle = getComputedStyle(document.documentElement);
  const readerPixels = (suffix: string) => parseFloat(rootStyle.getPropertyValue('--reader-size' + suffix));
  const minSize = readerPixels('-min') || 14;
  const maxSize = readerPixels('-max') || 24;
  const sizeStep = readerPixels('-step') || 1;
  const defaults = {
    size: readerPixels('') || 18,
    tree: 0,
    face: 0,
    leading: 1,
    spacing: 1,
    measure: 2,
    paper: null as number | null,
    links: 1,
  };
  let prefs = { ...defaults };
  try {
    const values = JSON.parse(readStore('reader') || '{}');
    values.face =
      typeof values.face === 'string'
        ? Math.max(0, FONT_CHOICES.indexOf(values.face as any))
        : values.face === 2
          ? 1
          : 0;
    for (const k of Object.keys(defaults) as (keyof typeof defaults)[]) {
      const v = values[k];
      const upper = k === 'size' ? maxSize : PREF_OPTIONS[k].length - 2;
      const lower = k === 'size' ? minSize : 0;
      if (Number.isInteger(v) && v >= lower && v <= upper) {
        (prefs as any)[k] = v;
      }
    }
  } catch {}

  function setBranch(b: HTMLElement, open: boolean) {
    b.setAttribute('aria-expanded', String(open));
    const root = b.closest('.pin, .chapter-list');
    if (!root) return;
    for (const a of root.querySelectorAll<HTMLElement>(`[data-child="${b.dataset.branch}"]`)) {
      a.classList.toggle('folded', !open);
    }
  }

  function syncTree(i: number, force = false) {
    if (!force && i === lastChapter) return;
    if (!force && prefs.tree === 1 && lastChapter >= 0) {
      lastChapter = i;
      return;
    }
    lastChapter = i;
    for (const b of document.querySelectorAll<HTMLElement>('.fold')) {
      setBranch(b, prefs.tree === 1 || Number(b.dataset.branch) === i);
    }
  }

  const addAnchor = (h: HTMLElement | null, part: string | number) => {
    if (!h) return;
    const labelText = h.textContent || '';
    const button = document.createElement('button');
    button.className = 'anchor-copy';
    button.dataset.anchor = '#part' + part;
    button.title = '复制章节链接';
    button.setAttribute('aria-label', '复制章节链接 · ' + labelText);
    button.innerHTML = ic('link', 16);
    button.onclick = () => copyLink(button.dataset.anchor);
    h.append(button);
  };

  document.querySelectorAll<HTMLElement>('.chapter').forEach((section, i) => {
    const children = [...section.querySelectorAll<HTMLElement>('h3')];
    addAnchor(section.querySelector('h2'), i);
    children.forEach((h, j) => {
      h.id = `part${i}-${j}`;
      addAnchor(h, `${i}-${j}`);
    });
    if (!children.length) return;
    for (const parent of document.querySelectorAll<HTMLElement>(`[data-part="${i}"]`)) {
      const branch = document.createElement('div');
      branch.className = 'tree-row';
      parent.before(branch);
      branch.append(parent);
      const b = document.createElement('button');
      b.className = 'fold';
      b.dataset.branch = String(i);
      b.setAttribute('aria-label', '展开或折叠 ' + (parent.textContent || ''));
      b.innerHTML = ic('chevron', 15);
      b.onclick = () => setBranch(b, b.getAttribute('aria-expanded') !== 'true');
      branch.append(b);
      branch.insertAdjacentHTML(
        'afterend',
        children
          .map(
            (h, j) =>
              `<a class="subchapter" data-child="${i}" data-node="${h.id}" href="#part${i}-${j}">${esc((h.childNodes[0]?.textContent || h.textContent || '').trim())}</a>`,
          )
          .join(''),
      );
    }
  });

  // Aa Reading Preferences
  function placePanel() {
    const box = document.querySelector<HTMLElement>('#preferences:popover-open');
    const aa = document.querySelector<HTMLElement>('#aa');
    if (!box || !aa) return;
    const r = aa.getBoundingClientRect();
    const left =
      innerWidth > 800 && r.bottom + box.offsetHeight > innerHeight - 20
        ? r.left - box.offsetWidth - 12
        : r.right - box.offsetWidth;
    box.style.left = Math.max(12, Math.min(innerWidth - box.offsetWidth - 12, left)) + 'px';
    box.style.top = Math.max(12, Math.min(innerHeight - box.offsetHeight - 12, r.bottom + 6)) + 'px';
  }
  window.addEventListener('resize', placePanel);

  function applyPrefs() {
    const box = document.querySelector<HTMLElement>('#preferences');
    const article = document.querySelector<HTMLElement>('.reading article');
    if (!box || !article) return;
    const paper = prefs.paper ?? (isNightMode() ? 2 : 0);
    if (prefs.paper === null) delete main.dataset.paper;
    else main.dataset.paper = String(paper);

    article.style.setProperty('--reader-size', prefs.size + 'px');
    article.style.setProperty('--reader-leading', 'var(--leading-' + ['tight', 'normal', 'loose'][prefs.leading] + ')');
    article.style.setProperty('--reader-gap', 'var(--paragraph-' + ['xs', 'sm', 'md', 'lg'][prefs.spacing] + ')');
    article.style.setProperty(
      '--reader-font',
      ['var(--body-face)', 'var(--reader-serif)', 'var(--reader-misans)'][prefs.face],
    );
    article.style.setProperty('--reader-width', 'var(--reader-' + ['comfort', 'standard', 'full'][prefs.measure] + ')');
    article.classList.toggle('blue-links', prefs.links === 0);
    const out = box.querySelector('output');
    if (out) out.textContent = prefs.size + ' px';
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-pref]')) {
      const pKey = b.dataset.pref as keyof typeof prefs;
      const val = pKey === 'paper' ? paper : prefs[pKey];
      b.setAttribute('aria-pressed', String(Number(b.dataset.choice) === val));
    }
    for (const b of box.querySelectorAll<HTMLButtonElement>('[data-step]')) {
      const next = prefs.size + Number(b.dataset.step) * sizeStep;
      b.disabled = next < minSize || next > maxSize;
    }
  }

  const prefBox = document.querySelector<HTMLElement>('#preferences');
  if (prefBox) {
    prefBox.addEventListener('toggle', placePanel);
    prefBox.onclick = e => {
      const b = (e.target as HTMLElement)?.closest('button');
      if (!b || b.hasAttribute('popovertarget')) return;
      if (b.hasAttribute('data-reset')) prefs = { ...defaults };
      else if (b.dataset.step) prefs.size += Number(b.dataset.step) * sizeStep;
      else if (b.dataset.pref) (prefs as any)[b.dataset.pref] = Number(b.dataset.choice);
      saveStore('reader', JSON.stringify({ ...prefs, face: FONT_CHOICES[prefs.face] }));
      applyPrefs();
      if (b.dataset.pref === 'tree' || b.hasAttribute('data-reset')) syncTree(lastChapter, true);
      placePanel();
      update();
    };
    applyPrefs();
  }
  window.addEventListener('aurora:theme-changed', () => applyPrefs());

  // Chapter search filtering
  for (const input of document.querySelectorAll<HTMLInputElement>('.toc-search input')) {
    const box = input.closest<HTMLElement>('.pin, .chapter-list')!;
    const links = [...box.querySelectorAll<HTMLElement>('[data-part], [data-child]')];
    const status = input.closest('.toc-search')?.querySelector('small');
    input.oninput = () => {
      const query = input.value.trim().toLowerCase();
      for (const link of links) link.hidden = !(link.textContent || '').toLowerCase().includes(query);
      box.classList.toggle('filtering', !!query);
      for (const row of box.querySelectorAll<HTMLElement>('.tree-row')) {
        const a = row.querySelector('a');
        row.hidden = !!a?.hidden;
      }
      const count = links.filter(l => !l.hidden).length;
      if (status) status.textContent = query ? (count ? `匹配 ${count} 节` : '没有匹配的章节') : '';
      box.scrollTop = 0;
    };
    input.onkeydown = e => {
      if (e.isComposing) return;
      if (e.key === 'Escape' && input.value) {
        e.preventDefault();
        e.stopPropagation();
        input.value = '';
        input.dispatchEvent(new Event('input'));
      } else if (e.key === 'Enter' || e.key === 'ArrowDown') {
        e.preventDefault();
        const first = links.find(l => !l.hidden && l.getClientRects().length);
        if (e.key === 'Enter') first?.click();
        else first?.focus();
      }
    };
  }

  const disclosure = document.querySelector<HTMLDetailsElement>('.chapter-nav');
  disclosure?.addEventListener('toggle', () => {
    if (disclosure.open) {
      const cur = disclosure.querySelector<HTMLElement>('.chosen');
      const listEl = disclosure.querySelector<HTMLElement>('.chapter-list');
      if (cur && !cur.hidden && listEl) {
        listEl.scrollTop = cur.offsetTop - listEl.clientHeight * 0.35;
      }
    }
  });

  watchOverflow();

  // Reading progress & finish state
  const completed = getCompleted();
  const reading = getReadingMap();
  const old = reading[note.id];
  reading[note.id] = {
    at: Date.now(),
    updated: old?.updated || Date.now(),
    progress: old?.progress || 0,
    part: old?.part || 0,
    hidden: false,
  };

  let pendingWrite = 0;
  function flushReading() {
    if (!pendingWrite) return;
    clearTimeout(pendingWrite);
    pendingWrite = 0;
    saveStore('reading', JSON.stringify(reading));
  }
  function scheduleSave() {
    clearTimeout(pendingWrite);
    pendingWrite = window.setTimeout(flushReading, 180);
  }
  scheduleSave();

  let jumpTerm = '';
  let resumePost = '';
  try {
    jumpTerm = sessionStorage.getItem('a2-jump-term') || '';
    resumePost = sessionStorage.getItem('a2-resume-post') || '';
    sessionStorage.removeItem('a2-jump-term');
    sessionStorage.removeItem('a2-resume-post');
  } catch {}

  const hasPartHash = /^#part\d+(-\d+)?$/.test(location.hash);
  let lookup = Boolean(history.state?.lookup ?? (hasPartHash || !!jumpTerm));
  let immersion = false;
  let skipAuto = false;
  let scrolling = false;
  let lastY = scrollY;
  let travel = 0;

  const chapterNodes = [...document.querySelectorAll<HTMLElement>('.chapter')].map(node => ({
    node,
    subs: [...node.querySelectorAll<HTMLElement>('h3')],
    active: false,
  }));
  const subLinks = [...document.querySelectorAll<HTMLElement>('[data-child]')];

  function readingLimit(): number {
    const end = document.querySelector<HTMLElement>('article .chapter:last-of-type');
    const full = document.documentElement.scrollHeight - innerHeight;
    if (!end) return Math.max(1, full);
    return Math.max(1, Math.min(full, end.getBoundingClientRect().bottom + scrollY - innerHeight * 0.86));
  }

  function setFinishUI() {
    const btn = document.querySelector<HTMLButtonElement>('.finish');
    if (!btn) return;
    const done = completed.has(note.id);
    btn.setAttribute('aria-pressed', String(done));
    btn.innerHTML = ic(done ? 'check' : 'book', 18) + (done ? '已读完 · 标为未读' : '标记为已读');
  }

  function markRead(done: boolean) {
    if (done) completed.add(note.id);
    else completed.delete(note.id);
    saveStore('done', [...completed].join(','));
    setFinishUI();
    document.querySelector('.reading')?.classList.toggle('looking', lookup && !done);
  }
  setFinishUI();

  function remember() {
    if (!scrolling) return;
    history.replaceState({ ...history.state, aurora: true, y: scrollY, immersion, lookup, width: innerWidth }, '');
  }

  function update() {
    const fraction = Math.max(0, Math.min(1, scrollY / readingLimit()));
    const headerH = document.querySelector('header')?.offsetHeight || 0;
    const tocSummaryH = document.querySelector<HTMLElement>('.chapter-nav summary')?.offsetHeight || 0;
    const marker = headerH + tocSummaryH + 40;

    let lo = 0, hi = chapterNodes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (chapterNodes[mid].node.getBoundingClientRect().top < marker) lo = mid + 1;
      else hi = mid;
    }
    const idx = Math.max(0, lo - 1);
    const progBar = document.querySelector<HTMLElement>('.progress');
    if (progBar) progBar.style.transform = `scaleX(${fraction})`;

    const dy = scrollY - lastY;
    lastY = scrollY;
    if (scrolling && !lookup && dy !== 0 && !dialog.open && !document.querySelector('.chapter-nav[open]')) {
      if (dy > innerHeight * 1.15 || dy < 0) travel = 0;
      else travel += dy;
      if (
        fraction >= 0.995 &&
        travel >= Math.min(innerHeight * 0.55, readingLimit() * 0.6) &&
        !skipAuto &&
        !completed.has(note.id)
      ) {
        markRead(true);
      }
      if (!completed.has(note.id)) {
        Object.assign(reading[note.id], {
          progress: Math.min(0.99, fraction),
          part: idx,
          updated: Date.now(),
          hidden: false,
        });
        scheduleSave();
      }
    }

    if (lastChapter !== idx) syncTree(idx);

    const subId = chapterNodes[idx]?.subs.findLast(h => h.getBoundingClientRect().top < marker)?.id;
    if (subId !== previousSub) {
      previousSub = subId;
      for (const entry of subLinks) {
        entry.classList.toggle('current-sub', !!subId && entry.dataset.node === subId);
      }
    }

    const active =
      document.querySelector<HTMLElement>(`.right [data-node="${subId}"]:not(.folded)`) ||
      document.querySelector<HTMLElement>(`.right [data-part="${idx}"]`);
    if (
      active &&
      !active.hidden &&
      active !== previousActive &&
      !active.closest('.pin')?.querySelector<HTMLInputElement>('.toc-search input')?.value
    ) {
      previousActive = active;
      const box = active.closest<HTMLElement>('.pin')!;
      const headH = box.querySelector<HTMLElement>('.toc-head')?.offsetHeight || 0;
      if (active.offsetTop < box.scrollTop + headH || active.offsetTop + active.offsetHeight > box.scrollTop + box.clientHeight) {
        box.scrollTop = active.offsetTop - box.clientHeight * 0.35;
      }
    }

    if (chapterNodes[idx] && !chapterNodes[idx].active) {
      for (const part of chapterNodes) part.active = false;
      chapterNodes[idx].active = true;
      for (const link of document.querySelectorAll<HTMLElement>('[data-part]')) {
        const chosen = Number(link.dataset.part) === idx;
        if (link.classList.contains('chosen') === chosen) continue;
        link.classList.toggle('chosen', chosen);
        if (chosen) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }

    const chapterLabel = `第 ${idx + 1} / ${chapters.length} 节`;
    const pct = Math.round(fraction * 100) + '%';
    const meter = document.querySelector<HTMLElement>('.toc-count');
    if (meter) {
      if (meter.textContent !== pct) meter.textContent = pct;
      if (meter.title !== chapterLabel) meter.title = chapterLabel;
    }
    const summarySpan = document.querySelector<HTMLElement>('.chapter-nav summary span');
    const label = `${chapterLabel}　${chapters[idx] || ''}`;
    if (summarySpan && summarySpan.textContent !== label) summarySpan.textContent = label;
    document.querySelector('.reading')?.classList.toggle('looking', lookup && !completed.has(note.id));
  }

  function toggleFocus() {
    const headerH = document.querySelector('header')?.offsetHeight || 0;
    const y = headerH + 20;
    const pin = [...document.querySelectorAll<HTMLElement>('.chapter > *, article h1, .related, .out, article .rows')].find(
      el => el.getBoundingClientRect().bottom >= y,
    );
    const offset = pin?.getBoundingClientRect().top ?? 0;
    immersion = !immersion;
    document.body.classList.toggle('immersive', immersion);
    const button = document.querySelector<HTMLButtonElement>('.actions [data-do="immerse"]');
    if (button) {
      button.setAttribute('aria-pressed', String(immersion));
      button.title = immersion ? '退出沉浸' : '沉浸阅读';
      button.setAttribute('aria-label', button.title);
      button.innerHTML = ic(immersion ? 'collapse' : 'expand');
    }
    if (pin) scrollBy(0, pin.getBoundingClientRect().top - offset);
    (immersion ? document.querySelector<HTMLElement>('.exit-focus') : button)?.focus({ preventScroll: true });
    update();
    remember();
  }

  if (history.state?.immersion) toggleFocus();

  // Wait for bundled fonts before restoring exact scroll position
  if (document.fonts && (hasPartHash || history.state?.y || reading[note.id].progress)) {
    void main.offsetHeight;
    await document.fonts.ready;
  }

  const targetNode = hasPartHash ? document.querySelector<HTMLElement>(location.hash) : null;
  if (history.state?.aurora && history.state.width === innerWidth && typeof history.state.y === 'number') {
    scrollTo(0, history.state.y);
  } else if (targetNode) {
    const marked = jumpTerm ? highlightTerm(targetNode, jumpTerm) : null;
    if (marked) {
      const block = marked.closest<HTMLElement>('.snippet');
      if (block?.hidden) {
        const group = block.closest('.code-group');
        const idx = group ? [...group.querySelectorAll('.snippet')].indexOf(block) : -1;
        if (idx >= 0) (group!.firstElementChild?.children[idx] as HTMLButtonElement | undefined)?.click();
      }
      block?.querySelector<HTMLButtonElement>('.unfold-code[aria-expanded="false"]')?.click();
      marked.scrollIntoView({ behavior: 'instant', block: 'center' });
    } else {
      const top =
        (document.querySelector('header')?.offsetHeight || 0) +
        (document.querySelector<HTMLElement>('.chapter-nav summary')?.offsetHeight || 0);
      scrollTo(0, targetNode.getBoundingClientRect().top + scrollY - top - 16);
    }
    const heading = targetNode.matches('h3') ? targetNode : targetNode.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  } else if (note.id === resumePost || (!completed.has(note.id) && reading[note.id].progress > 0)) {
    scrollTo(0, readingLimit() * reading[note.id].progress);
  }

  lastY = scrollY;
  scrolling = true;
  update();
  remember();

  // Share card integration
  initShareCardBindings(note, () => ({
    activePaper: prefs.paper ?? (isNightMode() ? 2 : 0),
    useSerif: prefs.face === 1,
  }));

  // Event listeners
  let rafId = 0;
  let rememberTimer = 0;
  window.addEventListener(
    'scroll',
    () => {
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          update();
          clearTimeout(rememberTimer);
          rememberTimer = window.setTimeout(remember, 120);
        });
      }
    },
    { passive: true },
  );

  window.addEventListener('hashchange', () => {
    if (/^#part\d+(-\d+)?$/.test(location.hash)) {
      lookup = true;
      update();
    }
  });

  window.addEventListener('aurora:scroll-top', () => {
    lookup = true;
    travel = 0;
  });

  window.addEventListener('pagehide', () => {
    remember();
    flushReading();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushReading();
  });

  dialog.addEventListener('keydown', e => {
    if (dialog.matches('.viewer') && !document.querySelector('.viewport.zoomed') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      viewImage(Number(dialog.dataset.image || 0) + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  dialog.addEventListener('dblclick', e => {
    if ((e.target as HTMLElement)?.matches('.viewer img')) {
      zoomImage(!document.querySelector('.viewport.zoomed'));
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.defaultPrevented && !dialog.open) {
      const openNav = document.querySelector<HTMLDetailsElement>('.chapter-nav[open]');
      if (openNav) {
        e.preventDefault();
        openNav.open = false;
        openNav.querySelector('summary')?.focus({ preventScroll: true });
        return;
      }
      if (!document.querySelector('#preferences:popover-open') && immersion) {
        toggleFocus();
      }
    }
  });

  document.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    if (!target) return;

    const openNav = document.querySelector<HTMLDetailsElement>('.chapter-nav[open]');
    if (openNav && !target.closest('.chapter-nav')) openNav.open = false;

    const a = target.closest('a');
    if (a) {
      if (a.dataset.series) {
        try {
          sessionStorage.setItem('a2-series', a.dataset.series);
        } catch {}
      }
      if (a.matches('[data-part], [data-child]')) {
        lookup = true;
        if (a.dataset.child !== undefined) {
          for (const b of document.querySelectorAll<HTMLElement>('.fold')) {
            if (b.dataset.branch === a.dataset.child) setBranch(b, true);
          }
        }
        const filter = a.closest('.pin, .chapter-list')?.querySelector<HTMLInputElement>('.toc-search input');
        if (filter?.value) {
          filter.value = '';
          filter.dispatchEvent(new Event('input'));
        }
        const navBox = a.closest<HTMLDetailsElement>('.chapter-nav');
        if (navBox) navBox.open = false;
      }
      return;
    }

    const b = target.closest<HTMLButtonElement>('button[data-do]');
    if (!b) return;
    switch (b.dataset.do) {
      case 'adopt': {
        lookup = false;
        travel = 0;
        lastY = scrollY;
        const part = Number(document.querySelector<HTMLElement>('.right .chosen')?.dataset.part || 0);
        if (!completed.has(note.id)) {
          Object.assign(reading[note.id], {
            progress: Math.min(0.99, scrollY / readingLimit()),
            part,
            updated: Date.now(),
            hidden: false,
          });
          scheduleSave();
        }
        update();
        remember();
        notify('已记录当前阅读位置');
        break;
      }
      case 'wrap': {
        const pre = b.closest('.snippet')?.querySelector('pre');
        if (!pre) break;
        if (pre.classList.contains('numbered')) {
          pre.closest('.snippet')?.querySelector<HTMLButtonElement>('.snippet-head button')?.click();
        }
        b.setAttribute('aria-pressed', String(pre.classList.toggle('soft-wrap')));
        checkOverflow(pre);
        break;
      }
      case 'copy-code':
        copyCodeBlock(b);
        break;
      case 'image':
        viewImage(Number(b.dataset.index || 0));
        break;
      case 'previous':
      case 'next':
        viewImage(Number(dialog.dataset.image || 0) + (b.dataset.do === 'next' ? 1 : -1));
        break;
      case 'zoom':
        zoomImage(!document.querySelector('.viewport.zoomed'));
        document.querySelector<HTMLElement>('.viewport')?.focus({ preventScroll: true });
        break;
      case 'immerse':
        toggleFocus();
        break;
      case 'finish': {
        skipAuto = completed.has(note.id);
        markRead(!skipAuto);
        if (skipAuto) {
          lookup = false;
          travel = 0;
          reading[note.id].progress = 0;
          reading[note.id].part = 0;
          scheduleSave();
          scrollTo(0, 0);
        }
        notify(skipAuto ? '已标为未读' : '已标为已读');
        break;
      }
      case 'copy':
        copyLink();
        break;
    }
  });
}
