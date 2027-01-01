import { resolvePart } from '../utils/progress';
import { matchesSearch, matchNote, searchTerms, type NoteMatch, type SearchNoteItem } from '../utils/search-match';
import { ic, GITHUB_MARK } from '../utils/icons';
import { esc, withBase } from '../utils/paths';
import {
  getBookmarks,
  getCompleted,
  getReadingMap,
  getSavedAt,
  isStorageVolatile,
  saveStore,
  showModalDialog,
  statusTextOf,
  watchStore,
} from './storage';
import { isNightMode } from './theme';

export interface SearchIndexPayload {
  featuredIds: string[];
  notes: SearchNoteItem[];
  projects: { id: string; title: string; type: string; intro: string; stack: string; detail: string }[];
  repos: [string, string, string, string][];
  devlogs: { id?: string; date: string; tag: string; source: string; title: string; issue: string; fix: string; tags?: string[] }[];
  cheatsheets?: { id: string; title: string; category: string; summary: string; tags: string[] }[];
  picks: { id: string; name: string; subtitle: string; category: string; year: number; summary: string; href: string }[];
  goals: { year: string; items: { tag: string; status: string; title: string; detail: string }[] };
}

type FinderTab = 'search' | 'saved' | 'history';

const TAB_SETTINGS: [FinderTab, 'search' | 'bookmark' | 'history', string, string][] = [
  ['search', 'search', '全文搜索', '搜索文章、主题和项目…'],
  ['saved', 'bookmark', '我的收藏', '在收藏中查找…'],
  ['history', 'history', '阅读历史', '在阅读历史中查找…'],
];

const GITHUB_URL = 'https://github.com/vcsos';

let indexPromise: Promise<SearchIndexPayload> | null = null;
let indexData: SearchIndexPayload | null = null;
let panelTab: FinderTab = 'search';
let panelState: Partial<Record<FinderTab, { text: string; offset: number; href?: string }>> = {};
let activeHit = -1;
let openIntent = false;
let composingTarget: EventTarget | null = null;

function isImeKey(e: KeyboardEvent): boolean {
  return e.isComposing || e.key === 'Process' || e.target === composingTarget;
}

function baseOf(): string {
  return document.body?.dataset.base || '/';
}

function loadSearchIndex(): Promise<SearchIndexPayload> {
  if (indexData) return Promise.resolve(indexData);
  if (!indexPromise) {
    indexPromise = fetch(withBase('/search-index.json', baseOf()))
      .then(r => {
        if (!r.ok) throw new Error('search-index');
        return r.json();
      })
      .then((data: SearchIndexPayload) => {
        indexData = data;
        return data;
      })
      .catch(err => {
        indexPromise = null;
        throw err;
      });
  }
  return indexPromise;
}

function momentLabel(ms: number): string {
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return '';
  const time = d.toTimeString().slice(0, 5);
  if (d.toDateString() === new Date().toDateString()) return '今天 ' + time;
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0') +
    ' ' +
    time
  );
}

function actionBtn(key: string, label: string, glyph: Parameters<typeof ic>[0]): string {
  return `<button data-do="${key}" title="${label}" aria-label="${label}">${ic(glyph, 20)}</button>`;
}

function blankHtml(message: string): string {
  return `<div class="blank"><div class="orbit"><img src="${withBase('/assets/mark.svg', baseOf())}" width="52" height="52" alt=""></div><p>${esc(message)}</p></div>`;
}

function bookmarkBtnHtml(n: SearchNoteItem, bookmarks: Set<string>): string {
  const saved = bookmarks.has(n.id);
  const label = saved ? '取消收藏' : '收藏文章';
  return `<button class="save-post" data-do="bookmark" data-id="${esc(n.id)}" data-title="${esc(n.title)}" aria-pressed="${saved}" title="${label}" aria-label="${label} · ${esc(n.title)}">${ic('bookmark', 20)}</button>`;
}

function selectHit(i: number, focus = false): void {
  const items = [...document.querySelectorAll<HTMLAnchorElement>('.results .hit')];
  if (!items.length) return;
  activeHit = (i + items.length) % items.length;
  items.forEach((item, k) => item.parentElement?.classList.toggle('key-hit', k === activeHit));
  if (focus) {
    items[activeHit].focus({ preventScroll: true });
    items[activeHit].scrollIntoView({ block: 'nearest' });
  }
}

function cachePanel(): void {
  const field = document.querySelector<HTMLInputElement>('.finder input');
  const results = document.querySelector<HTMLElement>('.results');
  if (!field || !results) return;
  const hits = [...document.querySelectorAll<HTMLAnchorElement>('.results .hit')];
  panelState[panelTab] = {
    text: field.value,
    offset: results.scrollTop,
    href: hits[activeHit]?.getAttribute('href') || undefined,
  };
}

function finderRow(
  n: SearchNoteItem,
  match: NoteMatch | undefined,
  bookmarks: Set<string>,
  completed: Set<string>,
  reading: ReturnType<typeof getReadingMap>,
  savedAt: Record<string, number>,
): string {
  const entry = reading[n.id];
  const progress = completed.has(n.id) ? 100 : Math.min(99, Math.round((entry?.progress || 0) * 100));
  const date = (!entry?.hidden && entry?.at) || savedAt[n.id];
  let summary = esc(entry ? n.chapterTitles[resolvePart(entry, n)] || n.intro : n.intro);
  let target = withBase(`/notes/${n.id}`, baseOf());
  let term = '';

  if (match && panelTab === 'search' && match.part >= 0) {
    const { start: m, part } = match;
    const text = n.sections[part];
    term = match.term;
    summary =
      (m > 12 ? '…' : '') +
      esc(text.slice(Math.max(0, m - 12), m)) +
      '<mark>' + esc(term) + '</mark>' +
      esc(text.slice(m + term.length, m + term.length + 86));
    target += '#' + (n.chapterIds?.[part] || 'part' + part);
  }

  return `<div class="result">
    <a class="hit" href="${target}" data-term="${esc(term)}" ${panelTab === 'search' ? '' : `data-resume="${esc(n.id)}"`}>
      ${ic('page', 17)}<div><b>${esc(n.title)}</b><div class="hit-meta">${esc(n.category)} · ${date ? momentLabel(date) : esc(n.date)}<span> · ${statusTextOf(n.id, completed, reading)}</span></div>
      <p>${summary}</p>
      ${entry || panelTab !== 'search' ? `<div class="track-line"><div style="width:${progress}%"></div></div>` : ''}</div></a>
    ${bookmarkBtnHtml(n, bookmarks)}</div>`;
}

function refreshPanel(changedId?: string): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  const results = dialog?.querySelector<HTMLElement>('.results');
  const input = dialog?.querySelector<HTMLInputElement>('input');
  if (!dialog || !results || !input) return;

  const before = changedId ? results.scrollTop : 0;
  const query = input.value.trim().toLowerCase();
  const eraseBtn = dialog.querySelector<HTMLElement>('[data-do="erase"]');
  const clearHistBtn = dialog.querySelector<HTMLElement>('[data-do="clear-history"]');
  if (eraseBtn) eraseBtn.hidden = !input.value;

  if (!indexData) {
    results.innerHTML = '<p class="empty">正在载入全文索引…</p>';
    loadSearchIndex()
      .then(() => {
        if (results.isConnected && dialog.open) {
          refreshPanel();
          if (openIntent) {
            openIntent = false;
            document.querySelectorAll<HTMLAnchorElement>('.results .hit')[Math.max(0, activeHit)]?.click();
          }
        }
      })
      .catch(() => {
        if (results.isConnected) {
          results.innerHTML = '<button class="retry" data-do="retry-search">加载失败，重新尝试</button>';
        }
      });
    return;
  }

  const validIds = new Set(indexData.notes.map(n => n.id));
  const byId = new Map(indexData.notes.map(n => [n.id, n]));
  const bookmarks = getBookmarks(validIds);
  const completed = getCompleted(validIds);
  const reading = getReadingMap();
  const savedAt = getSavedAt();

  const historyList = indexData.notes
    .filter(n => reading[n.id] && !reading[n.id].hidden)
    .sort((a, b) => reading[b.id].at - reading[a.id].at);

  if (clearHistBtn) clearHistBtn.hidden = panelTab !== 'history' || !historyList.length;

  const savedCountEl = dialog.querySelector<HTMLElement>('#tab-saved small');
  const histCountEl = dialog.querySelector<HTMLElement>('#tab-history small');
  if (savedCountEl) savedCountEl.textContent = String(bookmarks.size);
  if (histCountEl) histCountEl.textContent = String(historyList.length);

  const all = panelTab === 'search';
  const saved = panelTab === 'saved';
  const terms = searchTerms(query);
  const match = (str: string) => matchesSearch(str, terms);

  const sortedNotes = [...indexData.notes].sort((a, b) => b.date.localeCompare(a.date));
  const featuredNotes = indexData.featuredIds.map(id => byId.get(id)).filter((x): x is SearchNoteItem => !!x);

  const candidates = all
    ? query
      ? sortedNotes
      : featuredNotes
    : saved
      ? [...bookmarks].reverse().map(id => byId.get(id)).filter((x): x is SearchNoteItem => !!x)
      : historyList;

  const matches = new Map<string, NoteMatch>();
  const hits = query ? candidates.filter(note => {
    const result = matchNote(note, terms);
    if (result) matches.set(note.id, result);
    return !!result;
  }) : candidates;
  if (query && all) hits.sort((a, b) => matches.get(b.id)!.score - matches.get(a.id)!.score);

  const work = all && query ? indexData.projects.filter(p => match([p.title, p.type, p.intro, p.stack, p.detail].join(' '))) : [];
  const repos = all && query ? indexData.repos.filter(row => match(row.join(' '))) : [];
  const logsHit =
    all && query
      ? indexData.devlogs.filter(l => match([l.tag, l.source, l.title, l.issue, l.fix, ...(l.tags || [])].join(' ')))
      : [];
  const sheetsHit =
    all && query
      ? (indexData.cheatsheets || []).filter(s => match([s.title, s.category, s.summary, ...(s.tags || [])].join(' ')))
      : [];
  const picksHit =
    all && query
      ? indexData.picks.filter(p => match([p.name, p.subtitle, p.category, String(p.year), p.summary].join(' ')))
      : [];
  const goalsHit =
    all && query
      ? indexData.goals.items.filter(g =>
          match([indexData!.goals.year, '年度目标', g.tag, g.status, g.title, g.detail].join(' ')),
        )
      : [];

  const count = hits.length + work.length + repos.length + logsHit.length + sheetsHit.length + picksHit.length + goalsHit.length;
  const counter = dialog.querySelector<HTMLElement>('.result-count');
  if (counter) {
    if (all && !query) {
      counter.innerHTML = `<span>推荐阅读</span> ${['Java 并发', 'RAG', 'Agent', 'Redis']
        .map(v => `<button data-do="topic">${v}</button>`)
        .join('')}`;
    } else {
      counter.textContent = `找到 ${count} 条结果`;
    }
  }

  const empty = query
    ? '没有匹配的内容，换个关键词试试。'
    : saved
      ? '暂无收藏。点击文章旁的书签即可收藏。'
      : '打开过的文章会显示在这里。';

  const base = baseOf();
  results.innerHTML =
    hits.map(n => finderRow(n, matches.get(n.id), bookmarks, completed, reading, savedAt)).join('') +
      goalsHit
        .map(
          g =>
            `<div class="result"><a class="hit" href="${withBase('/goals', base)}">${ic('spark', 17)}<div><b>${esc(g.title)}</b><div class="hit-meta">${esc(indexData!.goals.year)} 年度目标 · ${esc(g.tag)} · ${esc(g.status)}</div><p>${esc(g.detail)}</p></div></a></div>`,
        )
        .join('') +
      picksHit
        .map(
          p =>
            `<div class="result"><a class="hit" href="${withBase(p.href, base)}">${ic('spark', 17)}<div><b>${esc(p.name)} · ${esc(p.subtitle)}</b><div class="hit-meta">精选推荐 · ${esc(p.category)} · ${p.year}</div><p>${esc(p.summary)}</p></div></a></div>`,
        )
        .join('') +
      sheetsHit
        .map(
          s =>
            `<div class="result"><a class="hit" href="${withBase(`/cheatsheets/${s.id}`, base)}">${ic('book', 17)}<div><b>${esc(s.title)}</b><div class="hit-meta">速查表 · ${esc(s.category)}</div><p>${esc(s.summary)}</p></div></a></div>`,
        )
        .join('') +
      logsHit
        .map(
          l =>
            `<div class="result"><a class="hit" href="${withBase(l.id ? `/devlog/${l.id}` : '/devlog', base)}">${ic('history', 17)}<div><b>${esc(l.title)}</b><div class="hit-meta">开发短记 · ${esc(l.tag)} · ${esc(l.date.replaceAll('-', '.'))}</div><p>${esc(l.issue)}</p></div></a></div>`,
        )
        .join('') +
      repos
        .map(
          ([repo, name]) =>
            `<div class="result"><a class="hit" href="${withBase('/opensource', base)}">${ic('arrow', 17)}<div><b>${esc(name)}</b><p>开源 · vcsos/${esc(repo)}</p></div></a></div>`,
        )
        .join('') +
      work
        .map(
          p =>
            `<div class="result"><a class="hit" href="${withBase(`/projects/${p.id}`, base)}">${ic('arrow', 17)}<div><b>${esc(p.title)} · ${esc(p.type)}</b><p>${esc(p.intro)}</p></div></a></div>`,
        )
        .join('') || blankHtml(empty);

  const snapshot = panelState[panelTab];
  results.scrollTop = changedId ? before : snapshot?.offset || 0;
  activeHit = -1;
  const savedIdx = [...results.querySelectorAll<HTMLAnchorElement>('.hit')].findIndex(
    item => item.getAttribute('href') === snapshot?.href,
  );
  if (savedIdx >= 0) selectHit(savedIdx);

  if (changedId) {
    const replacement = [...results.querySelectorAll<HTMLButtonElement>('.save-post')].find(
      el => el.dataset.id === changedId,
    );
    (replacement || input).focus({ preventScroll: true });
  }
}

function selectTab(tab: FinderTab, initial = false): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;
  if (!initial) cachePanel();
  openIntent = false;
  panelTab = tab;
  const confirmEl = dialog.querySelector<HTMLElement>('.confirm');
  if (confirmEl) confirmEl.hidden = true;

  const field = dialog.querySelector<HTMLInputElement>('input');
  const setting = TAB_SETTINGS.find(s => s[0] === tab)!;
  if (field) {
    field.value = panelState[tab]?.text || '';
    field.placeholder = setting[3];
    field.setAttribute('aria-label', setting[3]);
  }
  for (const el of dialog.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
    const active = el.dataset.tab === tab;
    el.setAttribute('aria-selected', String(active));
    el.tabIndex = active ? 0 : -1;
  }
  dialog.querySelector('#find-page')?.setAttribute('aria-labelledby', 'tab-' + tab);
  refreshPanel();
}

export function openMenuModal(): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;
  const current = dialog.dataset.current || '';
  const base = baseOf();
  const sections: [string, string, string][] = [
    ['home', '首页', '/'],
    ['library', '技术笔记', '/notes'],
    ['projects', '实战项目', '/projects'],
    ['picks', '精选推荐', '/picks'],
    ['about', '关于', '/about'],
    ['study', '我的学习', '/study'],
  ];
  const navLinks = sections
    .map(([k, zh, href]) => `<a href="${withBase(href, base)}" ${k === current ? 'aria-current="page"' : ''}>${zh}</a>`)
    .join('');

  dialog.className = '';
  dialog.innerHTML = `<div class="modal"><div class="head"><h2 id="modal-title">导航</h2>${actionBtn('close', '关闭', 'close')}</div><nav aria-label="主导航">${navLinks}<a href="${GITHUB_URL}" target="_blank" rel="noopener noreferrer">作者的 GitHub ${GITHUB_MARK}</a></nav><button class="theme-choice" data-do="menu-theme">${isNightMode() ? '切换到浅色' : '切换到深色'}</button></div>`;
  showModalDialog(dialog);
}

export function openFinderModal(tab: FinderTab = 'search', returning = false): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;
  if (!returning) panelState = {};
  openIntent = false;
  dialog.className = 'finder';
  dialog.innerHTML = `<div class="finder-in">
    <div class="find-head"><h2 id="modal-title" class="visually-hidden">搜索与收藏</h2>
      ${ic('search', 21)}<input type="search" autofocus autocomplete="off" spellcheck="false">
      <button data-do="erase" aria-label="清空关键词" hidden>清空</button>
      ${actionBtn('close', '关闭', 'close')}</div>
    <div class="find-tabs" role="tablist" aria-label="内容范围">
      ${TAB_SETTINGS.map(
        ([key, icon, label]) =>
          `<button data-do="tab" data-tab="${key}" id="tab-${key}" role="tab" aria-controls="find-page">${ic(icon, 16)}${label}${key === 'search' ? '' : '<small></small>'}</button>`,
      ).join('')}
    </div>
    <section id="find-page" role="tabpanel">
      <div class="result-head"><p class="result-count" aria-live="polite"></p><button data-do="clear-history" hidden>清除阅读历史</button></div>
      <div class="confirm" hidden><span>清除全部阅读历史？收藏和学习进度会保留。</span><button data-do="cancel-clear">取消</button><button data-do="confirm-clear">确认清除</button></div>
      <div class="results"></div>
    </section>
    <div class="storage-note"><span>${
      isStorageVolatile()
        ? '浏览器限制了本地存储，本次变更仅在当前页面有效。'
        : '收藏、进度和阅读历史仅保存在当前浏览器，清除网站数据后会丢失。'
    }</span><span class="storage-links"><a class="link" href="${withBase('/study', baseOf())}">我的学习</a><button class="link" data-do="study-backup">备份与恢复</button></span></div>
  </div>`;
  showModalDialog(dialog);
  selectTab(tab, true);

  const field = dialog.querySelector<HTMLInputElement>('input')!;
  if (returning) field.focus();
  field.oninput = () => {
    openIntent = false;
    delete panelState[panelTab];
    refreshPanel();
  };
  field.onkeydown = e => {
    if (isImeKey(e)) {
      // A native search input can otherwise clear the entire query before compositionend.
      if (e.key === 'Escape') e.preventDefault();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      dialog.close();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!indexData && field.value.trim()) {
        openIntent = true;
        return;
      }
      document.querySelectorAll<HTMLAnchorElement>('.results .hit')[Math.max(0, activeHit)]?.click();
    }
  };
  field.focus();
}

export function initGlobalDialogs(): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;

  // Some IMEs omit isComposing on individual candidate-selection keystrokes.
  document.addEventListener('compositionstart', e => {
    composingTarget = e.target;
  });
  function endComposition(e: Event) {
    if (e.target === composingTarget) composingTarget = null;
  }
  document.addEventListener('compositionend', endComposition);
  document.addEventListener('focusout', endComposition);

  watchStore(['bookmarks', 'done', 'reading', 'savedAt'], () => {
    if (!dialog.open || !dialog.classList.contains('finder') || composingTarget) return;
    const focused = document.activeElement?.closest<HTMLElement>('.results .hit, .results .save-post');
    cachePanel();
    refreshPanel();
    if (focused) {
      const replacement = [...dialog.querySelectorAll<HTMLElement>('.results .hit, .results .save-post')]
        .find(el => focused.dataset.id ? el.dataset.id === focused.dataset.id
          : el.getAttribute('href') === focused.getAttribute('href'));
      (replacement || dialog.querySelector('input'))?.focus({ preventScroll: true });
    }
  });

  window.addEventListener('aurora:bookmarks-changed', (ev: Event) => {
    if (dialog.open && dialog.classList.contains('finder')) {
      const id = (ev as CustomEvent).detail?.id;
      refreshPanel(id);
    }
  });

  dialog.addEventListener('keydown', e => {
    if (isImeKey(e)) return;
    const target = e.target as HTMLElement;
    if (dialog.classList.contains('finder') && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && target.matches('input,.hit')) {
      e.preventDefault();
      const dir = e.key === 'ArrowDown' ? 1 : -1;
      selectHit(activeHit < 0 ? (dir === 1 ? 0 : -1) : activeHit + dir, true);
      return;
    }
    if (!target.matches('[role="tab"]')) return;
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    const ki = keys.indexOf(e.key);
    if (ki < 0) return;
    e.preventDefault();
    const tabs = [...dialog.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    const i = tabs.indexOf(target as HTMLButtonElement);
    const next = tabs[[(i + 1) % tabs.length, (i + tabs.length - 1) % tabs.length, 0, tabs.length - 1][ki]];
    selectTab(next.dataset.tab as FinderTab);
    next.focus();
  });

  document.addEventListener('keydown', e => {
    if (isImeKey(e)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!dialog.open) openFinderModal('search');
    }
  });

  document.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    if (!target) return;

    const hitLink = target.closest<HTMLAnchorElement>('a.hit');
    if (hitLink && dialog.open) {
      dialog.dataset.leaving = 'true';
      const term = hitLink.dataset.term || '';
      try {
        if (term) sessionStorage.setItem('a2-jump-term', term);
        else sessionStorage.removeItem('a2-jump-term');
        if (hitLink.dataset.resume) sessionStorage.setItem('a2-resume-post', hitLink.dataset.resume);
      } catch {}
      return;
    }

    const resumeLink = target.closest<HTMLAnchorElement>('a[data-resume]');
    if (resumeLink && !e.ctrlKey && !e.metaKey) {
      try {
        sessionStorage.setItem('a2-resume-post', resumeLink.dataset.resume!);
      } catch {}
    }

    const btn = target.closest<HTMLButtonElement>('button[data-do]');
    if (!btn) return;
    switch (btn.dataset.do) {
      case 'menu':
        openMenuModal();
        break;
      case 'search':
        openFinderModal('search');
        break;
      case 'saved':
        openFinderModal('saved');
        break;
      case 'tab':
        selectTab(btn.dataset.tab as FinderTab);
        break;
      case 'topic': {
        const input = dialog.querySelector<HTMLInputElement>('input');
        if (input) {
          input.value = btn.textContent || '';
          input.dispatchEvent(new Event('input'));
          input.focus();
        }
        break;
      }
      case 'erase': {
        const input = dialog.querySelector<HTMLInputElement>('input');
        if (input) {
          input.value = '';
          input.dispatchEvent(new Event('input'));
          input.focus();
        }
        break;
      }
      case 'study-backup': {
        cachePanel();
        const tab = panelTab;
        btn.disabled = true;
        Promise.all([loadSearchIndex(), import('./backup')]).then(([index, module]) => {
          if (!btn.isConnected || !dialog.open) return;
          const catalog = new Map(index.notes.map(note => [note.id, note]));
          module.openBackup(dialog, catalog, () => openFinderModal(tab, true));
        }).catch(() => {
          btn.disabled = false;
          btn.textContent = '加载失败，重试备份';
        });
        break;
      }
      case 'retry-search':
        refreshPanel();
        break;
      case 'clear-history': {
        const confirmEl = dialog.querySelector<HTMLElement>('.confirm');
        if (confirmEl) confirmEl.hidden = false;
        dialog.querySelector<HTMLElement>('[data-do="cancel-clear"]')?.focus();
        break;
      }
      case 'cancel-clear': {
        const confirmEl = dialog.querySelector<HTMLElement>('.confirm');
        if (confirmEl) confirmEl.hidden = true;
        dialog.querySelector<HTMLElement>('[data-do="clear-history"]')?.focus();
        break;
      }
      case 'confirm-clear': {
        const reading = getReadingMap();
        for (const entry of Object.values(reading)) entry.hidden = true;
        saveStore('reading', JSON.stringify(reading));
        const confirmEl = dialog.querySelector<HTMLElement>('.confirm');
        if (confirmEl) confirmEl.hidden = true;
        const input = dialog.querySelector<HTMLInputElement>('input');
        if (input) input.value = '';
        delete panelState.history;
        refreshPanel();
        input?.focus();
        break;
      }
    }
  });
}
