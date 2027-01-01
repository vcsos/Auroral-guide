import { ic } from '../utils/icons';

import type { ReadingEntry } from '../utils/progress';
import {
  formatLocalDate,
  type ActivityLog,
  type ChapterBookmark,
  type HighlightItem,
  type ReviewItem,
} from '../utils/study-data';
export type { ReadingEntry } from '../utils/progress';
export type { ActivityLog, ChapterBookmark, HighlightItem, ReviewItem } from '../utils/study-data';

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

export function getChapterBookmarks(validIds?: Set<string>): ChapterBookmark[] {
  try {
    const raw = JSON.parse(readStore('chapters') || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x: any) => typeof x?.noteId === 'string' && typeof x?.chapterId === 'string' && typeof x?.title === 'string')
      .filter((x: any) => !validIds || validIds.has(x.noteId))
      .map((x: any) => ({
        id: `${x.noteId}#${x.chapterId}`,
        noteId: x.noteId,
        chapterId: x.chapterId,
        title: x.title,
        savedAt: Number.isFinite(x.savedAt) ? x.savedAt : 0,
      }))
      .sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export function toggleChapterBookmark(noteId: string, chapterId: string, title: string): boolean {
  const id = `${noteId}#${chapterId}`;
  const list = getChapterBookmarks();
  const idx = list.findIndex(item => item.id === id);
  let saved: boolean;
  if (idx >= 0) {
    list.splice(idx, 1);
    saved = false;
  } else {
    list.unshift({ id, noteId, chapterId, title, savedAt: Date.now() });
    saved = true;
  }
  saveStore('chapters', JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('aurora:chapters-changed', { detail: { id, saved } }));
  notify(saved ? '已收藏章节，可在「我的学习」查看' : '已取消章节收藏');
  return saved;
}

export function getHighlights(validIds?: Set<string>): HighlightItem[] {
  try {
    const raw = JSON.parse(readStore('highlights') || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x: any) => typeof x?.id === 'string' && typeof x?.noteId === 'string' && typeof x?.quote === 'string')
      .filter((x: any) => !validIds || validIds.has(x.noteId))
      .map((x: any) => ({
        id: x.id,
        noteId: x.noteId,
        chapterId: typeof x.chapterId === 'string' ? x.chapterId : '',
        quote: x.quote,
        note: typeof x.note === 'string' ? x.note : '',
        createdAt: Number.isFinite(x.createdAt) ? x.createdAt : 0,
        updatedAt: Number.isFinite(x.updatedAt) ? x.updatedAt : (Number.isFinite(x.createdAt) ? x.createdAt : 0),
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function saveHighlight(item: Omit<HighlightItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): HighlightItem {
  const list = getHighlights();
  const now = Date.now();
  const id = item.id || `hl-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const existing = list.find(x => x.id === id);
  const next: HighlightItem = existing
    ? { ...existing, quote: item.quote, note: item.note, chapterId: item.chapterId, updatedAt: now }
    : { id, noteId: item.noteId, chapterId: item.chapterId, quote: item.quote, note: item.note, createdAt: now, updatedAt: now };
  const merged = existing ? list.map(x => (x.id === id ? next : x)) : [next, ...list];
  saveStore('highlights', JSON.stringify(merged));
  window.dispatchEvent(new CustomEvent('aurora:highlights-changed', { detail: { id } }));
  return next;
}

export function removeHighlight(id: string): void {
  const list = getHighlights().filter(x => x.id !== id);
  saveStore('highlights', JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('aurora:highlights-changed', { detail: { id, removed: true } }));
}

export function getReviews(validIds?: Set<string>): ReviewItem[] {
  try {
    const raw = JSON.parse(readStore('review') || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x: any) => typeof x?.noteId === 'string' && typeof x?.title === 'string')
      .filter((x: any) => !validIds || validIds.has(x.noteId))
      .map((x: any) => {
        const chapterId = typeof x.chapterId === 'string' && x.chapterId ? x.chapterId : undefined;
        return {
          id: chapterId ? `${x.noteId}#${chapterId}` : x.noteId,
          noteId: x.noteId,
          chapterId,
          title: x.title,
          reason: typeof x.reason === 'string' ? x.reason : '',
          addedAt: Number.isFinite(x.addedAt) ? x.addedAt : 0,
          reviewedAt: Number.isFinite(x.reviewedAt) ? x.reviewedAt : undefined,
        };
      })
      .sort((a, b) => b.addedAt - a.addedAt);
  } catch {
    return [];
  }
}

export function toggleReview(noteId: string, title: string, chapterId?: string, reason = ''): boolean {
  const id = chapterId ? `${noteId}#${chapterId}` : noteId;
  const list = getReviews();
  const idx = list.findIndex(x => x.id === id);
  let added: boolean;
  if (idx >= 0) {
    list.splice(idx, 1);
    added = false;
  } else {
    list.unshift({ id, noteId, chapterId, title, reason, addedAt: Date.now() });
    added = true;
  }
  saveStore('review', JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('aurora:reviews-changed', { detail: { id, added } }));
  notify(added ? '已加入「待复习」清单' : '已移出「待复习」清单');
  return added;
}

export function markReviewed(id: string): void {
  const list = getReviews().map(item =>
    item.id === id ? { ...item, reviewedAt: item.reviewedAt ? undefined : Date.now() } : item,
  );
  saveStore('review', JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('aurora:reviews-changed', { detail: { id } }));
}

export function removeReview(id: string): void {
  const list = getReviews().filter(item => item.id !== id);
  saveStore('review', JSON.stringify(list));
  window.dispatchEvent(new CustomEvent('aurora:reviews-changed', { detail: { id, removed: true } }));
}

export function getActivity(validIds?: Set<string>): ActivityLog {
  try {
    const raw = JSON.parse(readStore('activity') || '{}');
    const days: Record<string, string[]> = {};
    if (raw?.days && typeof raw.days === 'object') {
      for (const [day, list] of Object.entries<any>(raw.days)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(list)) continue;
        const filtered = [...new Set(list.filter((id: any) => typeof id === 'string' && (!validIds || validIds.has(id))))];
        if (filtered.length) days[day] = filtered;
      }
    }
    const firstVisit = typeof raw?.firstVisit === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.firstVisit)
      ? raw.firstVisit : undefined;
    return firstVisit ? { firstVisit, days } : { days };
  } catch {
    return { days: {} };
  }
}

export function recordActivity(noteId: string, todayStr = formatLocalDate()): void {
  if (!noteId) return;
  const act = getActivity();
  const firstVisit = act.firstVisit || todayStr;
  const list = act.days[todayStr] || [];
  if (list.includes(noteId) && act.firstVisit) return;
  const next: ActivityLog = {
    firstVisit,
    days: { ...act.days, [todayStr]: [...new Set([...list, noteId])] },
  };
  saveStore('activity', JSON.stringify(next));
}

export function cleanStaleLocalRecords(validIds: Set<string>): number {
  let removed = 0;
  const bm = [...getBookmarks()];
  const validBm = bm.filter(id => validIds.has(id));
  removed += bm.length - validBm.length;
  if (validBm.length !== bm.length) saveStore('bookmarks', validBm.join(','));

  const done = [...getCompleted()];
  const validDone = done.filter(id => validIds.has(id));
  removed += done.length - validDone.length;
  if (validDone.length !== done.length) saveStore('done', validDone.join(','));

  const savedAt = getSavedAt();
  const nextSavedAt: Record<string, number> = {};
  for (const [id, time] of Object.entries(savedAt)) {
    if (validIds.has(id)) nextSavedAt[id] = time;
    else removed++;
  }
  saveStore('savedAt', JSON.stringify(nextSavedAt));

  const reading = getReadingMap();
  const nextReading: Record<string, ReadingEntry> = {};
  for (const [id, entry] of Object.entries(reading)) {
    if (validIds.has(id)) nextReading[id] = entry;
    else removed++;
  }
  saveStore('reading', JSON.stringify(nextReading));

  const chapters = getChapterBookmarks();
  const validChapters = chapters.filter(c => validIds.has(c.noteId));
  removed += chapters.length - validChapters.length;
  if (validChapters.length !== chapters.length) saveStore('chapters', JSON.stringify(validChapters));

  const highlights = getHighlights();
  const validHighlights = highlights.filter(h => validIds.has(h.noteId));
  removed += highlights.length - validHighlights.length;
  if (validHighlights.length !== highlights.length) saveStore('highlights', JSON.stringify(validHighlights));

  const reviews = getReviews();
  const validReviews = reviews.filter(r => validIds.has(r.noteId));
  removed += reviews.length - validReviews.length;
  if (validReviews.length !== reviews.length) saveStore('review', JSON.stringify(validReviews));

  const act = getActivity();
  const nextDays: Record<string, string[]> = {};
  for (const [day, list] of Object.entries(act.days)) {
    const kept = list.filter(id => validIds.has(id));
    removed += list.length - kept.length;
    if (kept.length) nextDays[day] = kept;
  }
  saveStore('activity', JSON.stringify(act.firstVisit ? { firstVisit: act.firstVisit, days: nextDays } : { days: nextDays }));

  if (removed > 0) window.dispatchEvent(new Event('aurora:study-restored'));
  return removed;
}
