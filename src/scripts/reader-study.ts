import { ic } from '../utils/icons';
import { esc } from '../utils/paths';
import {
  getChapterBookmarks,
  getHighlights,
  getReviews,
  notify,
  recordActivity,
  removeHighlight,
  saveHighlight,
  showModalDialog,
  toggleChapterBookmark,
  toggleReview,
  watchStore,
  type HighlightItem,
} from './storage';

interface ReaderStudyNote {
  id: string;
  title: string;
}

function findChapterId(node: Node | null): string {
  const el = node?.nodeType === 1 ? (node as Element) : node?.parentElement;
  return el?.closest<HTMLElement>('.chapter')?.id || '';
}

function clearRenderedHighlights(): void {
  for (const mark of document.querySelectorAll<HTMLElement>('mark.user-hl')) {
    const parent = mark.parentNode;
    if (!parent) continue;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    mark.remove();
    parent.normalize();
  }
}

function applyHighlightInSection(section: HTMLElement, item: HighlightItem): boolean {
  const needle = item.quote.trim();
  if (!needle) return false;
  const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (node.parentElement?.closest('pre,code,button,mark,script,style')) continue;
    const idx = node.data.indexOf(needle);
    if (idx < 0) continue;
    try {
      const range = new Range();
      range.setStart(node, idx);
      range.setEnd(node, idx + needle.length);
      const mark = document.createElement('mark');
      mark.className = 'user-hl';
      mark.dataset.hlId = item.id;
      if (item.note) mark.dataset.hasNote = 'true';
      mark.title = item.note ? `批注：${item.note}（点击编辑）` : '已划线（点击添加批注或删除）';
      range.surroundContents(mark);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function openHighlightDialog(
  noteId: string,
  chapterId: string,
  quote: string,
  existing?: HighlightItem,
  onDone?: () => void,
): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;
  dialog.className = '';
  dialog.innerHTML = `<div class="modal hl-modal">
    <div class="head">
      <h2 id="modal-title">${existing ? '编辑划线与批注' : '添加划线批注'}</h2>
      <button data-do="close" title="关闭" aria-label="关闭">${ic('close', 20)}</button>
    </div>
    <blockquote class="hl-quote">${esc(quote)}</blockquote>
    <label class="hl-label">批注（选填）
      <textarea id="hl-note-input" rows="4" maxlength="1000" placeholder="写下你的思考、疑问或补充…">${esc(existing?.note || '')}</textarea>
    </label>
    <div class="hl-actions">
      <button class="primary" type="button" data-hl-save>保存</button>
      ${existing ? '<button type="button" data-hl-delete>删除划线</button>' : ''}
      <button type="button" data-do="close">取消</button>
    </div>
  </div>`;
  showModalDialog(dialog);

  const area = dialog.querySelector<HTMLTextAreaElement>('#hl-note-input')!;
  area.focus();
  area.setSelectionRange(area.value.length, area.value.length);

  dialog.querySelector<HTMLButtonElement>('[data-hl-save]')!.onclick = () => {
    saveHighlight({
      id: existing?.id,
      noteId,
      chapterId: existing?.chapterId || chapterId,
      quote: existing?.quote || quote,
      note: area.value.trim(),
    });
    dialog.close();
    notify(existing ? '已更新划线批注' : '已保存到「划线批注」');
    onDone?.();
  };

  const delBtn = dialog.querySelector<HTMLButtonElement>('[data-hl-delete]');
  if (delBtn && existing) {
    delBtn.onclick = () => {
      removeHighlight(existing.id);
      dialog.close();
      notify('已删除该条划线');
      onDone?.();
    };
  }
}

export function initReaderStudy(note: ReaderStudyNote): void {
  // 1. Record daily reading footprint for published notes
  if (!document.querySelector('.crumb strong')) {
    recordActivity(note.id);
  }

  // 2. Add chapter bookmark buttons next to each H2 heading
  const chapterButtons: { btn: HTMLButtonElement; chapterId: string; title: string }[] = [];
  for (const section of document.querySelectorAll<HTMLElement>('.chapter[id]')) {
    const h2 = section.querySelector<HTMLElement>('h2');
    if (!h2) continue;
    const chapterId = section.id;
    const title = (h2.childNodes[0]?.textContent || h2.textContent || '').trim();
    const btn = document.createElement('button');
    btn.className = 'chapter-save';
    btn.type = 'button';
    btn.dataset.chapterId = chapterId;
    btn.setAttribute('aria-pressed', 'false');
    btn.title = '收藏本章';
    btn.setAttribute('aria-label', `收藏章节 · ${title}`);
    btn.innerHTML = ic('bookmark', 16);
    btn.onclick = () => {
      toggleChapterBookmark(note.id, chapterId, title);
      syncChapterButtons();
    };
    h2.append(btn);
    chapterButtons.push({ btn, chapterId, title });
  }

  function syncChapterButtons() {
    const saved = new Set(getChapterBookmarks().map(c => c.id));
    for (const item of chapterButtons) {
      const on = saved.has(`${note.id}#${item.chapterId}`);
      item.btn.setAttribute('aria-pressed', String(on));
      item.btn.title = on ? '取消收藏本章' : '收藏本章';
    }
  }

  // 3. Review toggle button in footer (.out)
  const reviewBtn = document.querySelector<HTMLButtonElement>('[data-do="review"]');
  function syncReviewButton() {
    if (!reviewBtn) return;
    const on = getReviews().some(r => r.id === note.id);
    reviewBtn.setAttribute('aria-pressed', String(on));
    reviewBtn.innerHTML = `${ic('spark', 17)}${on ? '已在待复习' : '加入待复习'}`;
  }
  if (reviewBtn) {
    reviewBtn.onclick = () => {
      toggleReview(note.id, note.title);
      syncReviewButton();
    };
  }

  // 4. Render saved highlights in article chapters
  function paintHighlights() {
    clearRenderedHighlights();
    const items = getHighlights().filter(h => h.noteId === note.id);
    for (const item of items) {
      const sec = (item.chapterId && document.getElementById(item.chapterId)) || document.querySelector<HTMLElement>('.reading article');
      if (sec) applyHighlightInSection(sec, item);
    }
  }

  // Click existing highlight to edit note or remove
  document.querySelector('.reading article')?.addEventListener('click', e => {
    const mark = (e.target as HTMLElement)?.closest<HTMLElement>('mark.user-hl');
    if (!mark?.dataset.hlId) return;
    const item = getHighlights().find(h => h.id === mark.dataset.hlId);
    if (!item) return;
    openHighlightDialog(note.id, item.chapterId, item.quote, item, paintHighlights);
  });

  // Listen to float bar highlight / annotate events from share-card.ts
  window.addEventListener('aurora:quote-action', (ev: Event) => {
    const detail = (ev as CustomEvent<{ action: 'highlight' | 'annotate'; quote: string; chapterId: string }>).detail;
    if (!detail?.quote) return;
    const chapterId = detail.chapterId || findChapterId(getSelection()?.anchorNode ?? null);
    if (detail.action === 'highlight') {
      saveHighlight({ noteId: note.id, chapterId, quote: detail.quote, note: '' });
      paintHighlights();
      notify('已划线，点击高亮可补充批注');
    } else if (detail.action === 'annotate') {
      openHighlightDialog(note.id, chapterId, detail.quote, undefined, paintHighlights);
    }
  });

  syncChapterButtons();
  syncReviewButton();
  paintHighlights();

  watchStore(['chapters'], syncChapterButtons);
  watchStore(['review'], syncReviewButton);
  watchStore(['highlights'], paintHighlights);
}
