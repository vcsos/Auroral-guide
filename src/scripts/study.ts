import { resolvePart } from '../utils/progress';
import {
  computeFootprintStats,
  formatLocalDate,
  localReaderPrefs,
  maxBackupBytes,
  serializeBackup,
  validateData,
  type Catalog,
} from '../utils/study-data';
import { paintBars, esc, withBase } from '../utils/paths';
import { ic } from '../utils/icons';
import {
  announce,
  cleanStaleLocalRecords,
  getActivity,
  getBookmarks,
  getChapterBookmarks,
  getCompleted,
  getHighlights,
  getReadingMap,
  getReviews,
  getSavedAt,
  markReviewed,
  notify,
  readStore,
  removeHighlight,
  removeReview,
  saveStore,
  toggleBookmarkById,
  toggleChapterBookmark,
  toggleReview,
  watchStore,
} from './storage';
import { openHighlightDialog } from './reader-study';

export interface StudyNoteMeta {
  id: string;
  title: string;
  shortTitle: string;
  dir: string;
  category: string;
  date: string;
  chapterTitles: string[];
  chapterIds: string[];
  legacyParts?: number[];
}

export interface StudyBootPayload {
  notes: StudyNoteMeta[];
  tracks: { id: string; title: string; goal: string; ids: string[] }[];
}

type StudyTab = 'saved' | 'history' | 'highlights' | 'review';

function baseOf(): string {
  return document.body?.dataset.base || '/';
}

function fmtCnDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y}年${m}月${d}日`;
}

function fmtCnDateSpaced(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y} 年 ${m} 月 ${d} 日`;
}

function fmtMoment(ms: number): string {
  if (!ms) return '';
  const d = new Date(ms);
  if (!Number.isFinite(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (d.toDateString() === new Date().toDateString()) return `今天 ${hh}:${mm}`;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${hh}:${mm}`;
}

export function initStudyCenter(payload: StudyBootPayload): void {
  const base = baseOf();
  const byId = new Map(payload.notes.map(n => [n.id, n]));
  const validIds = new Set(byId.keys());
  const catalog: Catalog = new Map(
    payload.notes.map(n => [n.id, { chapterIds: n.chapterIds, legacyParts: n.legacyParts }]),
  );

  let activeTab: StudyTab = 'saved';
  let selectedDate = formatLocalDate();

  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel);

  function renderFootprint() {
    const activity = getActivity(validIds);
    const stats = computeFootprintStats(activity);

    const joinedEl = $('[data-fp-joined] span');
    if (joinedEl) {
      joinedEl.innerHTML = `来这里的第 <strong>${stats.joinedDays}</strong> 天，${esc(fmtCnDateSpaced(stats.firstVisit))}加入`;
    }
    const setText = (sel: string, text: string) => { const el = $(sel); if (el) el.textContent = text; };
    setText('[data-fp-days]', `${stats.activeDays} 天`);
    setText('[data-fp-notes]', `${stats.uniqueNotes} 篇`);
    setText('[data-fp-streak]', `${stats.currentStreak} 天`);
    setText('[data-fp-longest]', `${stats.longestStreak} 天`);

    const grid = $('[data-fp-grid]');
    const monthsEl = $('[data-fp-months]');
    if (!grid || !monthsEl) return;

    // Align first cell to Monday-based week column (0=Mon..6=Sun)
    const firstDate = stats.cells[0].date;
    const [fy, fm, fd] = firstDate.split('-').map(Number);
    const firstDow = (new Date(fy, fm - 1, fd).getDay() + 6) % 7;

    const padded: (typeof stats.cells[number] | null)[] = [
      ...Array(firstDow).fill(null),
      ...stats.cells,
    ];
    const totalCols = Math.ceil(padded.length / 7);

    // Month headers placed at the column where a month first appears
    const monthLabels: string[] = Array(totalCols).fill('');
    let prevMonth = -1;
    for (let col = 0; col < totalCols; col++) {
      for (let row = 0; row < 7; row++) {
        const cell = padded[col * 7 + row];
        if (!cell) continue;
        const m = Number(cell.date.slice(5, 7));
        if (m !== prevMonth) {
          monthLabels[col] = `${m}月`;
          prevMonth = m;
        }
        break;
      }
    }
    monthsEl.style.gridTemplateColumns = `repeat(${totalCols}, 1fr)`;
    monthsEl.innerHTML = monthLabels.map(m => `<span>${m}</span>`).join('');

    if (!stats.cells.some(c => c.date === selectedDate)) {
      const latestActive = [...stats.cells].reverse().find(c => c.count > 0);
      selectedDate = latestActive ? latestActive.date : stats.cells[stats.cells.length - 1].date;
    }

    grid.style.gridTemplateColumns = `repeat(${totalCols}, 1fr)`;
    const html: string[] = [];
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < totalCols; col++) {
        const cell = padded[col * 7 + row];
        if (!cell) {
          html.push('<span class="fp-cell fp-pad" aria-hidden="true"></span>');
        } else {
          const selected = cell.date === selectedDate;
          const label = `${fmtCnDate(cell.date)}，阅读 ${cell.count} 篇`;
          html.push(
            `<button type="button" class="fp-cell lv-${cell.level}" data-fp-date="${cell.date}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${selected}"></button>`,
          );
        }
      }
    }
    grid.innerHTML = html.join('');

    renderFootprintDetail(stats.cells);
  }

  function renderFootprintDetail(cells: ReturnType<typeof computeFootprintStats>['cells']) {
    const box = $('[data-fp-detail]');
    if (!box) return;
    const cell = cells.find(c => c.date === selectedDate) || cells[cells.length - 1];
    const items = cell.notes.map(id => byId.get(id)).filter((x): x is StudyNoteMeta => Boolean(x));
    const listHtml = items.length
      ? `<div class="fp-notes">${items.map(n => `<a href="${withBase(`/notes/${n.id}`, base)}">${esc(n.title)}</a>`).join('')}</div>`
      : `<span class="fp-none">当日暂无阅读记录</span>`;
    box.innerHTML = `<div class="fp-day-summary">${esc(fmtCnDate(cell.date))}，阅读 <strong>${items.length}</strong> 篇</div>${listHtml}`;
  }

  function renderAll() {
    const bookmarks = getBookmarks(validIds);
    const completed = getCompleted(validIds);
    const reading = getReadingMap();
    const savedAt = getSavedAt();
    const chapters = getChapterBookmarks(validIds);
    const highlights = getHighlights(validIds);
    const reviews = getReviews(validIds);

    const inProgress = payload.notes
      .filter(n => reading[n.id]?.progress > 0 && !completed.has(n.id))
      .sort((a, b) => (reading[b.id].updated || reading[b.id].at) - (reading[a.id].updated || reading[a.id].at));

    const historyList = payload.notes
      .filter(n => reading[n.id] && !reading[n.id].hidden)
      .sort((a, b) => (reading[b.id].updated || reading[b.id].at) - (reading[a.id].updated || reading[a.id].at));

    // KPIs
    const setKpi = (k: string, v: number) => {
      const el = $(`[data-kpi="${k}"]`);
      if (el) el.textContent = String(v);
    };
    setKpi('done', completed.size);
    setKpi('reading', inProgress.length);
    setKpi('bookmarks', bookmarks.size);
    setKpi('highlights', highlights.length);

    // Tab counts
    const setCount = (k: StudyTab, v: number) => {
      const el = $(`[data-tab-count="${k}"]`);
      if (el) el.textContent = String(v);
    };
    setCount('saved', bookmarks.size + chapters.length);
    setCount('history', historyList.length);
    setCount('highlights', highlights.length);
    setCount('review', reviews.filter(r => !r.reviewedAt).length);

    // Footprint heatmap
    renderFootprint();

    // Continue reading
    const contBox = $('[data-study-continue]');
    if (contBox) {
      if (!inProgress.length) {
        contBox.innerHTML = `<p class="study-empty">当前没有进行中的阅读记录。<a href="${withBase('/notes', base)}">去挑一篇文章开始读</a></p>`;
      } else {
        contBox.innerHTML = inProgress
          .map(n => {
            const entry = reading[n.id];
            const pct = Math.min(99, Math.max(1, Math.round(entry.progress * 100)));
            const part = resolvePart(entry, { chapterIds: n.chapterIds, legacyParts: n.legacyParts });
            const partTitle = n.chapterTitles[part] || '';
            const href = withBase(`/notes/${n.id}`, base);
            return `<a class="continue-item" href="${href}" data-resume="${esc(n.id)}">
              <div class="continue-head">
                <strong>${esc(n.shortTitle)}</strong>
                <span>${pct}%</span>
              </div>
              <div class="continue-bar" aria-hidden="true"><i data-bar-width="${pct}"></i></div>
              <small>${esc(n.category)}${partTitle ? ' · ' + esc(partTitle) : ''}</small>
            </a>`;
          })
          .join('');
        paintBars(contBox);
      }
    }

    // Track progress
    const tracksBox = $('[data-study-tracks]');
    if (tracksBox) {
      tracksBox.innerHTML = payload.tracks
        .map(t => {
          const finished = t.ids.filter(id => completed.has(id)).length;
          const pct = t.ids.length ? Math.round((finished / t.ids.length) * 100) : 0;
          const nextId = t.ids.find(id => !completed.has(id));
          const nextNote = nextId ? byId.get(nextId) : undefined;
          return `<div class="study-track">
            <div class="study-track-head">
              <div>
                <a href="${withBase('/paths#' + t.id, base)}"><strong>${esc(t.goal)}</strong></a>
                <small>${esc(t.title)} · ${finished} / ${t.ids.length} 篇</small>
              </div>
              ${nextNote
                ? `<a class="link" href="${withBase('/notes/' + nextNote.id, base)}" data-series="${esc(t.id)}">下一篇：${esc(nextNote.shortTitle)} ${ic('right', 14)}</a>`
                : `<span class="done">${ic('check', 14)} 已完成</span>`}
            </div>
            <div class="continue-bar" aria-hidden="true"><i data-bar-width="${pct}"></i></div>
          </div>`;
        })
        .join('');
      paintBars(tracksBox);
    }

    renderTabPanel({ bookmarks, completed, reading, savedAt, chapters, highlights, reviews, historyList });
  }

  function renderTabPanel(state: {
    bookmarks: Set<string>;
    completed: Set<string>;
    reading: ReturnType<typeof getReadingMap>;
    savedAt: Record<string, number>;
    chapters: ReturnType<typeof getChapterBookmarks>;
    highlights: ReturnType<typeof getHighlights>;
    reviews: ReturnType<typeof getReviews>;
    historyList: StudyNoteMeta[];
  }) {
    const panel = $('[data-study-panel]');
    if (!panel) return;
    panel.setAttribute('aria-labelledby', 'st-tab-' + activeTab);

    if (activeTab === 'saved') {
      const savedNotes = [...state.bookmarks]
        .reverse()
        .map(id => byId.get(id))
        .filter((x): x is StudyNoteMeta => Boolean(x));

      const notesHtml = savedNotes.length
        ? savedNotes
            .map(n => `<div class="study-row">
              <a href="${withBase(`/notes/${n.id}`, base)}">
                <strong>${esc(n.title)}</strong>
                <small>${esc(n.category)} · ${state.savedAt[n.id] ? fmtMoment(state.savedAt[n.id]) : esc(n.date)}</small>
              </a>
              <button type="button" class="study-op" data-unsave-note="${esc(n.id)}">取消收藏</button>
            </div>`)
            .join('')
        : '<p class="study-empty">还没有收藏文章，点击文章旁的书签图标即可收藏。</p>';

      const chaptersHtml = state.chapters.length
        ? state.chapters
            .map(c => {
              const n = byId.get(c.noteId);
              if (!n) return '';
              return `<div class="study-row">
                <a href="${withBase(`/notes/${c.noteId}`, base)}#${esc(c.chapterId)}">
                  <strong>${esc(c.title)}</strong>
                  <small>${esc(n.shortTitle)} · 收藏于 ${fmtMoment(c.savedAt)}</small>
                </a>
                <button type="button" class="study-op" data-unsave-chapter="${esc(c.noteId)}" data-ch-id="${esc(c.chapterId)}" data-ch-title="${esc(c.title)}">移除</button>
              </div>`;
            })
            .join('')
        : '<p class="study-empty">还没有收藏章节。阅读文章时，点击任意二级标题旁的书签即可收藏该章。</p>';

      panel.innerHTML = `<div class="study-sub"><h3>收藏文章（${savedNotes.length}）</h3>${notesHtml}</div>
        <div class="study-sub"><h3>收藏章节（${state.chapters.length}）</h3>${chaptersHtml}</div>`;
      return;
    }

    if (activeTab === 'history') {
      if (!state.historyList.length) {
        panel.innerHTML = '<p class="study-empty">暂无阅读历史，打开过的文章会自动记录在这里。</p>';
        return;
      }
      panel.innerHTML = state.historyList
        .map(n => {
          const entry = state.reading[n.id];
          const done = state.completed.has(n.id);
          const pct = done ? 100 : Math.min(99, Math.round(entry.progress * 100));
          return `<div class="study-row">
            <a href="${withBase(`/notes/${n.id}`, base)}" data-resume="${esc(n.id)}">
              <strong>${esc(n.title)}</strong>
              <small>${esc(n.category)} · ${fmtMoment(entry.updated || entry.at)} · ${done ? '已读' : `进度 ${pct}%`}</small>
            </a>
            <button type="button" class="study-op" data-hide-history="${esc(n.id)}">移除记录</button>
          </div>`;
        })
        .join('');
      return;
    }

    if (activeTab === 'highlights') {
      if (!state.highlights.length) {
        panel.innerHTML = '<p class="study-empty">还没有划线批注。阅读文章时选中 6–260 字正文，即可点击浮动条「划线」或「批注」。</p>';
        return;
      }
      panel.innerHTML = state.highlights
        .map(h => {
          const n = byId.get(h.noteId);
          if (!n) return '';
          const href = withBase(`/notes/${h.noteId}`, base) + (h.chapterId ? `#${esc(h.chapterId)}` : '');
          return `<article class="hl-card">
            <div class="hl-card-head">
              <a href="${href}"><strong>${esc(n.shortTitle)}</strong></a>
              <small>${fmtMoment(h.updatedAt)}</small>
            </div>
            <blockquote>${esc(h.quote)}</blockquote>
            ${h.note ? `<p class="hl-note-text">${esc(h.note)}</p>` : ''}
            <div class="hl-card-ops">
              <button type="button" class="study-op" data-edit-hl="${esc(h.id)}">${h.note ? '编辑批注' : '添加批注'}</button>
              <button type="button" class="study-op" data-del-hl="${esc(h.id)}">删除</button>
            </div>
          </article>`;
        })
        .join('');
      return;
    }

    // review tab
    const addForm = `<form class="review-add" data-review-form>
      <select aria-label="选择要复习的文章" name="noteId">
        ${payload.notes.map(n => `<option value="${esc(n.id)}">${esc(n.shortTitle)}（${esc(n.category)}）</option>`).join('')}
      </select>
      <input type="text" name="reason" maxlength="200" placeholder="复习重点或疑问（选填）" aria-label="复习重点" />
      <button type="submit" class="link">加入待复习</button>
    </form>`;

    const itemsHtml = state.reviews.length
      ? state.reviews
          .map(r => {
            const n = byId.get(r.noteId);
            if (!n) return '';
            const href = withBase(`/notes/${r.noteId}`, base) + (r.chapterId ? `#${esc(r.chapterId)}` : '');
            const done = Boolean(r.reviewedAt);
            return `<div class="study-row ${done ? 'is-reviewed' : ''}">
              <a href="${href}">
                <strong>${esc(r.title)}</strong>
                <small>${esc(n.category)}${r.reason ? ' · ' + esc(r.reason) : ''} · ${done ? `已复习（${fmtMoment(r.reviewedAt!)}）` : `加入于 ${fmtMoment(r.addedAt)}`}</small>
              </a>
              <div class="study-row-ops">
                <button type="button" class="study-op" data-toggle-reviewed="${esc(r.id)}">${done ? '重新复习' : '标记已复习'}</button>
                <button type="button" class="study-op" data-del-review="${esc(r.id)}">移出</button>
              </div>
            </div>`;
          })
          .join('')
      : '<p class="study-empty">待复习清单为空。可在上方快速添加，或在文章末尾点击「加入待复习」。</p>';

    panel.innerHTML = addForm + itemsHtml;
  }

  // Tab switching
  const tabBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-study-tab]')];
  function selectTab(tab: StudyTab, focus = false) {
    activeTab = tab;
    for (const b of tabBtns) {
      const on = b.dataset.studyTab === tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (focus && on) b.focus();
    }
    renderAll();
  }

  document.querySelector('.study-tablist')?.addEventListener('keydown', e => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    const ki = keys.indexOf((e as KeyboardEvent).key);
    if (ki < 0) return;
    e.preventDefault();
    const cur = tabBtns.findIndex(b => b.dataset.studyTab === activeTab);
    const next = tabBtns[[(cur + 1) % tabBtns.length, (cur + tabBtns.length - 1) % tabBtns.length, 0, tabBtns.length - 1][ki]];
    selectTab(next.dataset.studyTab as StudyTab, true);
  });

  // Delegated interactions
  document.querySelector('.study-page')?.addEventListener('click', async e => {
    const target = e.target as HTMLElement;

    const fpBtn = target.closest<HTMLButtonElement>('[data-fp-date]');
    if (fpBtn?.dataset.fpDate) {
      selectedDate = fpBtn.dataset.fpDate;
      for (const b of document.querySelectorAll<HTMLButtonElement>('[data-fp-date]')) {
        b.setAttribute('aria-pressed', String(b === fpBtn));
      }
      renderFootprintDetail(computeFootprintStats(getActivity(validIds)).cells);
      return;
    }

    const tabBtn = target.closest<HTMLButtonElement>('[data-study-tab]');
    if (tabBtn?.dataset.studyTab) {
      selectTab(tabBtn.dataset.studyTab as StudyTab);
      return;
    }

    const unsaveNote = target.closest<HTMLButtonElement>('[data-unsave-note]');
    if (unsaveNote?.dataset.unsaveNote) {
      const n = byId.get(unsaveNote.dataset.unsaveNote);
      toggleBookmarkById(unsaveNote.dataset.unsaveNote, n?.title || '');
      renderAll();
      return;
    }

    const unsaveCh = target.closest<HTMLButtonElement>('[data-unsave-chapter]');
    if (unsaveCh?.dataset.unsaveChapter && unsaveCh.dataset.chId) {
      toggleChapterBookmark(unsaveCh.dataset.unsaveChapter, unsaveCh.dataset.chId, unsaveCh.dataset.chTitle || '');
      renderAll();
      return;
    }

    const hideHist = target.closest<HTMLButtonElement>('[data-hide-history]');
    if (hideHist?.dataset.hideHistory) {
      const map = getReadingMap();
      if (map[hideHist.dataset.hideHistory]) {
        map[hideHist.dataset.hideHistory].hidden = true;
        saveStore('reading', JSON.stringify(map));
        notify('已从阅读历史中移除');
        renderAll();
      }
      return;
    }

    const editHl = target.closest<HTMLButtonElement>('[data-edit-hl]');
    if (editHl?.dataset.editHl) {
      const item = getHighlights(validIds).find(h => h.id === editHl.dataset.editHl);
      if (item) openHighlightDialog(item.noteId, item.chapterId, item.quote, item, renderAll);
      return;
    }

    const delHl = target.closest<HTMLButtonElement>('[data-del-hl]');
    if (delHl?.dataset.delHl) {
      removeHighlight(delHl.dataset.delHl);
      notify('已删除该条划线');
      renderAll();
      return;
    }

    const revToggle = target.closest<HTMLButtonElement>('[data-toggle-reviewed]');
    if (revToggle?.dataset.toggleReviewed) {
      markReviewed(revToggle.dataset.toggleReviewed);
      renderAll();
      return;
    }

    const delRev = target.closest<HTMLButtonElement>('[data-del-review]');
    if (delRev?.dataset.delReview) {
      removeReview(delRev.dataset.delReview);
      notify('已移出待复习清单');
      renderAll();
      return;
    }

    const action = target.closest<HTMLButtonElement>('[data-study-action]')?.dataset.studyAction;
    if (!action) return;
    const statusEl = $('[data-study-status]');

    if (action === 'export') {
      try {
        const data = validateData({
          bookmarks: [...getBookmarks()],
          completed: [...getCompleted()],
          reading: getReadingMap(),
          savedAt: getSavedAt(),
          chapters: getChapterBookmarks(),
          highlights: getHighlights(),
          reviews: getReviews(),
          activity: getActivity(),
          reader: localReaderPrefs(readStore('reader')),
          night: readStore('night') === 'true',
          paused: readStore('paused') === 'true',
        }, catalog).data;
        const blob = new Blob([serializeBackup(data)], { type: 'application/json' });
        if (blob.size > maxBackupBytes) throw new Error('学习数据超过备份大小限制。');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `aurora-study-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        if (statusEl) statusEl.textContent = '已导出完整学习记录 JSON 文件。';
      } catch (err) {
        if (statusEl) statusEl.textContent = err instanceof Error ? err.message : '导出失败。';
      }
      return;
    }

    if (action === 'import') {
      const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
      if (!dialog) return;
      const { openBackup } = await import('./backup');
      dialog.showModal();
      openBackup(dialog, catalog, () => dialog.close());
      return;
    }

    if (action === 'clean') {
      const removed = cleanStaleLocalRecords(validIds);
      const msg = removed > 0 ? `已清理 ${removed} 条已下架或失效的学习记录。` : '当前没有失效记录，无需清理。';
      if (statusEl) statusEl.textContent = msg;
      announce(msg);
      renderAll();
    }
  });

  document.querySelector('.study-page')?.addEventListener('submit', e => {
    const form = (e.target as HTMLElement)?.closest<HTMLFormElement>('[data-review-form]');
    if (!form) return;
    e.preventDefault();
    const fd = new FormData(form);
    const noteId = String(fd.get('noteId') || '');
    const reason = String(fd.get('reason') || '').trim();
    const note = byId.get(noteId);
    if (!note) return;
    const exists = getReviews().some(r => r.id === noteId);
    if (exists) {
      notify('该文章已在待复习清单中');
      return;
    }
    toggleReview(noteId, note.title, undefined, reason);
    renderAll();
  });

  function applyHashTab() {
    const h = location.hash.replace(/^#/, '').toLowerCase();
    if (h === 'highlights' || h === 'review' || h === 'saved' || h === 'history') {
      activeTab = h;
      renderAll();
      document.getElementById('records')?.scrollIntoView({ block: 'start' });
    }
  }

  renderAll();
  applyHashTab();
  window.addEventListener('hashchange', applyHashTab);
  watchStore(
    ['bookmarks', 'done', 'reading', 'savedAt', 'chapters', 'highlights', 'review', 'activity'],
    renderAll,
  );
}
