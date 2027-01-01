import { resolvePart, type ChapterMap } from '../utils/progress';
import { ic } from '../utils/icons';
import { esc, withBase } from '../utils/paths';
import {
  getCompleted,
  getReadingMap,
  notify,
  readStore,
  saveStore,
  showModalDialog,
  watchStore,
} from './storage';
import { isNightMode } from './theme';
import { initShareCardBindings, type ShareNoteMeta } from './share-card';
import { initReaderStudy } from './reader-study';

export interface ReaderBootPayload extends ChapterMap {
  note: ShareNoteMeta;
  chapters: string[];
  tracks: { id: string; ids: string[] }[];
  notesOrder: { id: string; title: string }[];
}

interface ReaderPrefs {
  size: number;
  tree: number;
  face: number;
  leading: number;
  spacing: number;
  measure: number;
  paper: number | null;
  links: number;
}

interface ReaderArticle extends HTMLElement {
  readerSettings: {
    decode: (raw: string | null) => ReaderPrefs;
    paint: (prefs: ReaderPrefs) => void;
    defaults: ReaderPrefs;
    faces: string[];
    minSize: number;
    maxSize: number;
    sizeStep: number;
  };
}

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
  document.querySelector('.ink-flow')?.after(ragChartButton());
  for (const img of document.querySelectorAll<HTMLImageElement>('.plate img.illustration')) {
    const button = img.closest('button')!;
    const failed = () => {
      if (button.hidden) return;
      const retry = document.createElement('button');
      retry.className = 'retry-img';
      retry.textContent = '图片加载失败，点击重试';
      retry.onclick = () => {
        retry.remove();
        button.hidden = false;
        const currentSrc = img.getAttribute('src');
        if (currentSrc) img.setAttribute('src', currentSrc);
      };
      button.hidden = true;
      button.after(retry);
    };
    img.addEventListener('error', failed);
    if (img.complete && !img.naturalWidth) failed();
  }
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

  const { decode, paint, defaults, faces, minSize, maxSize, sizeStep } =
    main.querySelector<ReaderArticle>('.reading article')!.readerSettings;
  let prefs = decode(readStore('reader'));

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

  const addAnchor = (h: HTMLElement | null, anchor: string) => {
    if (!h) return;
    const labelText = h.textContent || '';
    const button = document.createElement('button');
    button.className = 'anchor-copy';
    button.dataset.anchor = '#' + anchor;
    button.title = '复制章节链接';
    button.setAttribute('aria-label', '复制章节链接 · ' + labelText);
    button.innerHTML = ic('link', 16);
    button.onclick = () => copyLink(button.dataset.anchor);
    h.append(button);
  };

  document.querySelectorAll<HTMLElement>('.chapter').forEach((section, i) => {
    const children = [...section.querySelectorAll<HTMLElement>(':scope > h3')];
    addAnchor(section.querySelector('h2'), section.id);
    children.forEach(h => addAnchor(h, h.id));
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
            h =>
              `<a class="subchapter" data-child="${i}" data-node="${esc(h.id)}" href="#${esc(h.id)}">${esc((h.textContent || '').trim())}</a>`,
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
    if (!box) return;
    const paper = prefs.paper ?? (isNightMode() ? 2 : 0);
    paint(prefs);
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
      else if (b.dataset.pref) prefs[b.dataset.pref as keyof ReaderPrefs] = Number(b.dataset.choice);
      saveStore('reader', JSON.stringify({ ...prefs, face: faces[prefs.face] }));
      applyPrefs();
      if (b.dataset.pref === 'tree' || b.hasAttribute('data-reset')) syncTree(lastChapter, true);
      placePanel();
      update();
    };
    applyPrefs();
  }
  window.addEventListener('aurora:theme-changed', () => {
    prefs = decode(readStore('reader'));
    applyPrefs();
  });
  watchStore(['reader'], () => {
    prefs = decode(readStore('reader'));
    applyPrefs();
    syncTree(lastChapter, true);
    placePanel();
  });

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
  let completed = getCompleted();
  const reading = getReadingMap();
  const old = reading[note.id];
  const initialPart = old ? resolvePart(old, payload) : 0;
  const moved = !!old && initialPart !== old.part;
  reading[note.id] = {
    at: Date.now(),
    updated: old?.updated || Date.now(),
    progress: old?.progress || 0,
    part: initialPart,
    anchor: payload.chapterIds?.[initialPart],
    sectionOffset: old?.sectionOffset ?? (moved ? 0 : undefined),
    hidden: false,
  };

  let pendingWrite = 0;
  function flushReading() {
    if (!pendingWrite) return;
    clearTimeout(pendingWrite);
    pendingWrite = 0;
    // Another tab can have advanced a different article during the debounce.
    const latest = getReadingMap();
    const current = reading[note.id];
    const remote = latest[note.id];
    if (remote && remote.updated > current.updated) {
      reading[note.id] = remote;
      return;
    }
    if (remote?.hidden && remote.at >= current.at && remote.updated >= current.updated) return;
    latest[note.id] = { ...current, at: Math.max(current.at, remote?.at || 0) };
    saveStore('reading', JSON.stringify(latest));
  }
  function scheduleSave() {
    clearTimeout(pendingWrite);
    pendingWrite = window.setTimeout(flushReading, 180);
  }
  scheduleSave();
  window.addEventListener('aurora:flush-reading', flushReading);

  let jumpTerm = '';
  let resumePost = '';
  try {
    jumpTerm = sessionStorage.getItem('a2-jump-term') || '';
    resumePost = sessionStorage.getItem('a2-resume-post') || '';
    sessionStorage.removeItem('a2-jump-term');
    sessionStorage.removeItem('a2-resume-post');
  } catch {}

  function linkedHeading() {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('.chapter > h2, .chapter > h3 > .anchor-alias')) return target.parentElement;
    return target?.matches('.chapter, .chapter > h3') ? target : null;
  }
  const hasPartHash = !!linkedHeading();
  let lookup = Boolean(history.state?.lookup ?? (hasPartHash || !!jumpTerm));
  let immersion = false;
  let skipAuto = false;
  let scrolling = false;
  let lastY = scrollY;
  let travel = 0;

  const chapterNodes = [...document.querySelectorAll<HTMLElement>('.chapter')].map(node => ({
    node,
    subs: [...node.querySelectorAll<HTMLElement>(':scope > h3')],
    active: false,
  }));
  const subLinks = [...document.querySelectorAll<HTMLElement>('[data-child]')];

  function fixedTop() {
    return (document.querySelector('header')?.offsetHeight || 0) +
      (document.querySelector<HTMLElement>('.chapter-nav summary')?.offsetHeight || 0) + 16;
  }

  function chapterPosition(part: number) {
    const node = chapterNodes[part]?.node;
    const rect = node?.getBoundingClientRect();
    const sectionOffset = rect && Math.max(0, Math.min(1, (fixedTop() - rect.top) / Math.max(1, rect.height)));
    return { part, anchor: node?.id, sectionOffset };
  }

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
    completed = getCompleted();
    if (done) completed.add(note.id);
    else completed.delete(note.id);
    saveStore('done', [...completed].join(','));
    setFinishUI();
    document.querySelector('.reading')?.classList.toggle('looking', lookup && !done);
  }
  setFinishUI();
  watchStore(['done'], () => {
    completed = getCompleted();
    setFinishUI();
    document.querySelector('.reading')?.classList.toggle('looking', lookup && !completed.has(note.id));
  });
  watchStore(['reading'], cleared => {
    const remote = getReadingMap()[note.id];
    if (cleared || (remote && remote.updated > reading[note.id].updated) || !pendingWrite) {
      clearTimeout(pendingWrite);
      pendingWrite = 0;
      reading[note.id] = remote || { at: Date.now(), updated: 0, progress: 0, part: 0, hidden: true };
    }
  });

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
          ...chapterPosition(idx),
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

  const targetNode = linkedHeading();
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
      scrollTo(0, targetNode.getBoundingClientRect().top + scrollY - fixedTop());
    }
    const heading = targetNode.matches('h3') ? targetNode : targetNode.querySelector('h2');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  } else if (note.id === resumePost || (!completed.has(note.id) && reading[note.id].progress > 0)) {
    const entry = reading[note.id];
    const rect = chapterNodes[resolvePart(entry, payload)]?.node.getBoundingClientRect();
    const useChapter = rect && entry.sectionOffset !== undefined;
    scrollTo(0, useChapter
      ? rect.top + scrollY - fixedTop() + rect.height * (entry.sectionOffset ?? 0)
      : readingLimit() * entry.progress);
  }

  lastY = scrollY;
  scrolling = true;
  update();
  remember();

  // Share card & study interactions (footprint, chapter bookmark, highlights, review)
  initShareCardBindings(note, () => ({
    activePaper: prefs.paper ?? (isNightMode() ? 2 : 0),
    useSerif: prefs.face === 1,
  }));
  initReaderStudy(note);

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
    if (linkedHeading()) {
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
            ...chapterPosition(part),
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
      case 'fullscreen': {
        const block = b.closest<HTMLElement>('.snippet');
        if (!block || !document.fullscreenEnabled) break;
        const pending = document.fullscreenElement ? document.exitFullscreen() : block.requestFullscreen();
        pending.catch(() => notify('当前浏览器不支持全屏'));
        break;
      }
      case 'unfold': {
        const block = b.closest<HTMLElement>('.snippet')!;
        const collapsed = block.classList.toggle('collapsed');
        b.setAttribute('aria-expanded', String(!collapsed));
        b.textContent = collapsed ? `展开全部 ${b.dataset.count} 行` : '收起代码';
        if (collapsed && block.getBoundingClientRect().top < 0) block.scrollIntoView({ block: 'start' });
        break;
      }
      case 'numbers':
      case 'wrap': {
        const block = b.closest('.snippet');
        const pre = block?.querySelector('pre');
        if (!block || !pre) break;
        const wrap = b.dataset.do === 'wrap';
        pre.classList.remove(wrap ? 'numbered' : 'soft-wrap');
        block.querySelector(wrap ? '[data-do="numbers"]' : '[data-do="wrap"]')?.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', String(pre.classList.toggle(wrap ? 'soft-wrap' : 'numbered')));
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
          reading[note.id].anchor = chapterNodes[0]?.node.id;
          reading[note.id].sectionOffset = 0;
          reading[note.id].updated = Date.now();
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
