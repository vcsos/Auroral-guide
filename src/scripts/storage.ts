import { ic } from '../utils/icons';

import type { ReadingEntry } from '../utils/progress';
export type { ReadingEntry } from '../utils/progress';

let volatileBannerShown = false;
const memoryFallback = new Map<string, string>();

export function isStorageVolatile(): boolean {
  return volatileBannerShown;
}

export function showStorageFailBanner(): void {
  if (volatileBannerShown || typeof document === 'undefined') return;
  volatileBannerShown = true;
  if (document.querySelector('.volatile')) return;
  const banner = document.createElement('div');
  banner.className = 'volatile';
  banner.setAttribute('role', 'status');
  banner.innerHTML =
    '<span>浏览器限制了本地存储，收藏和进度仅在本页有效。</span><button data-do="dismiss-volatile" aria-label="关闭提示">知道了</button>';
  document.body.append(banner);
}

export function readStore(key: string): string | null {
  const full = 'a2-' + key;
  try {
    return localStorage.getItem(full);
  } catch {
    showStorageFailBanner();
    return memoryFallback.get(full) ?? null;
  }
}

export function saveStore(key: string, value: string): boolean {
  const full = 'a2-' + key;
  memoryFallback.set(full, value);
  try {
    localStorage.setItem(full, value);
    return true;
  } catch {
    showStorageFailBanner();
    return false;
  }
}

// Other tabs and local imports both refresh observers without echoing the event.
export function watchStore(keys: string[], refresh: (cleared: boolean) => void): void {
  const wanted = new Set(keys.map(key => 'a2-' + key));
  window.addEventListener('aurora:study-restored', () => refresh(true));
  window.addEventListener('storage', event => {
    if (event.key !== null && !wanted.has(event.key)) return;
    if (event.storageArea === localStorage) refresh(event.newValue === null);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) refresh(false);
  });
}

export function getBookmarks(validIds?: Set<string>): Set<string> {
  const raw = (readStore('bookmarks') || '').split(',').filter(Boolean);
  return new Set(validIds ? raw.filter(id => validIds.has(id)) : raw);
}

export function getCompleted(validIds?: Set<string>): Set<string> {
  const raw = (readStore('done') || '').split(',').filter(Boolean);
  return new Set(validIds ? raw.filter(id => validIds.has(id)) : raw);
}

export function getSavedAt(): Record<string, number> {
  const out: Record<string, number> = {};
  try {
    const raw = JSON.parse(readStore('savedAt') || '{}');
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    }
  } catch {}
  return out;
}

export function getReadingMap(): Record<string, ReadingEntry> {
  const out: Record<string, ReadingEntry> = {};
  try {
    const raw = JSON.parse(readStore('reading') || '{}');
    for (const [k, v] of Object.entries<any>(raw)) {
      if (Number.isFinite(v?.at) && Number.isFinite(v?.progress)) {
        out[k] = {
          at: v.at,
          updated: Number.isFinite(v.updated) ? v.updated : v.at,
          hidden: !!v.hidden,
          progress: Math.min(1, Math.max(0, v.progress)),
          part: Number.isInteger(v.part) && v.part >= 0 ? v.part : 0,
          anchor: typeof v.anchor === 'string' ? v.anchor : undefined,
          sectionOffset: Number.isFinite(v.sectionOffset) ? Math.min(1, Math.max(0, v.sectionOffset)) : undefined,
        };
      }
    }
  } catch {}
  return out;
}

export function statusTextOf(id: string, completed: Set<string>, reading: Record<string, ReadingEntry>): string {
  if (completed.has(id)) return '已读';
  const p = reading[id]?.progress;
  return p ? '已读 ' + Math.min(99, Math.round(p * 100)) + '%' : '未读';
}

export function badgeHtmlOf(id: string, completed: Set<string>, reading: Record<string, ReadingEntry>): string {
  if (completed.has(id)) return `<span class="done">${ic('check', 14)} 已读</span>`;
  if (reading[id]?.progress) return `<span class="seen">${statusTextOf(id, completed, reading)}</span>`;
  return '';
}

let toastTimer = 0;
export function notify(message: string): void {
  const box = document.querySelector<HTMLElement>('.feedback');
  if (!box) return;
  window.clearTimeout(toastTimer);
  box.textContent = message;
  toastTimer = window.setTimeout(() => {
    box.textContent = '';
  }, 2400);
}

export function announce(message: string): void {
  const el = document.querySelector<HTMLElement>('#sr-status');
  if (!el) return;
  el.textContent = '';
  requestAnimationFrame(() => {
    el.textContent = message;
  });
}

let modalTrigger: HTMLElement | null = null;

export function showModalDialog(dialog: HTMLDialogElement): void {
  if (!dialog.open) {
    const active = document.activeElement as HTMLElement | null;
    modalTrigger = active && active !== document.body && !dialog.contains(active) ? active : null;
    dialog.showModal();
  }
}

export function restoreModalFocus(leaving = false): void {
  const back = modalTrigger;
  modalTrigger = null;
  if (!leaving && back?.isConnected) {
    back.focus({ preventScroll: true });
  }
}

export function toggleBookmarkById(id: string, noteTitle: string): boolean {
  const bookmarks = getBookmarks();
  const savedAt = getSavedAt();
  if (bookmarks.has(id)) {
    bookmarks.delete(id);
    delete savedAt[id];
  } else {
    bookmarks.add(id);
    savedAt[id] = Date.now();
  }
  const ids = [...bookmarks].join(',');
  const ok = saveStore('bookmarks', ids);
  saveStore('savedAt', JSON.stringify(savedAt));

  const isSaved = bookmarks.has(id);
  const label = isSaved ? '取消收藏' : '收藏文章';
  for (const btn of document.querySelectorAll<HTMLButtonElement>('.save-post')) {
    if (btn.dataset.id !== id) continue;
    btn.setAttribute('aria-pressed', String(isSaved));
    btn.title = label;
    btn.setAttribute('aria-label', `${label} · ${noteTitle || btn.dataset.title || ''}`);
  }
  window.dispatchEvent(new CustomEvent('aurora:bookmarks-changed', { detail: { id, saved: isSaved } }));
  const dialog = document.querySelector('dialog');
  if (!dialog?.open) {
    if (!ok) notify('浏览器限制存储，本次变更仅在当前页面有效');
    else notify(isSaved ? '已保存到「我的收藏」' : '已取消收藏');
  }
  return isSaved;
}

export function hydrateNoteRows(): void {
  const bookmarks = getBookmarks();
  const completed = getCompleted();
  const reading = getReadingMap();

  for (const btn of document.querySelectorAll<HTMLButtonElement>('.save-post[data-id]')) {
    const id = btn.dataset.id!;
    const saved = bookmarks.has(id);
    const label = saved ? '取消收藏' : '收藏文章';
    btn.setAttribute('aria-pressed', String(saved));
    btn.title = label;
    if (btn.dataset.title) {
      btn.setAttribute('aria-label', `${label} · ${btn.dataset.title}`);
    }
  }

  for (const slot of document.querySelectorAll<HTMLElement>('[data-status-for]')) {
    const id = slot.dataset.statusFor!;
    slot.innerHTML = badgeHtmlOf(id, completed, reading);
  }
}
