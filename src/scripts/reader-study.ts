import { PROFILE } from '../data/site';
import {
  FEEDBACK_TYPES,
  buildFeedbackDraft,
  buildGitHubIssueUrl,
  buildMailtoUrl,
  normalizeRepoSlug,
} from '../utils/feedback';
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

function listArticleChapters(): { id: string; title: string }[] {
  const list: { id: string; title: string }[] = [];
  for (const section of document.querySelectorAll<HTMLElement>('.chapter[id]')) {
    const h2 = section.querySelector<HTMLElement>('h2');
    const title = (h2?.childNodes[0]?.textContent || h2?.textContent || section.id).trim();
    list.push({ id: section.id, title });
  }
  return list;
}

function detectActiveChapterId(chapters: { id: string; title: string }[]): string {
  const hashId = location.hash ? decodeURIComponent(location.hash.slice(1)) : '';
  if (hashId && chapters.some(c => c.id === hashId)) return hashId;
  let current = '';
  for (const chapter of chapters) {
    const el = document.getElementById(chapter.id);
    if (!el) continue;
    if (el.getBoundingClientRect().top <= 160) current = chapter.id;
    else break;
  }
  return current || chapters[0]?.id || '';
}

export function openFeedbackDialog(note: ReaderStudyNote): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;
  const chapters = listArticleChapters();
  const initialChapter = detectActiveChapterId(chapters);
  const publicRepo = normalizeRepoSlug(PROFILE.repo);

  dialog.className = '';
  dialog.innerHTML = `<div class="modal feedback-modal">
    <div class="head">
      <h2 id="modal-title">文章纠错与反馈</h2>
      <button data-do="close" title="关闭" aria-label="关闭">${ic('close', 20)}</button>
    </div>
    <p class="feedback-note">${
      publicRepo
        ? '已自动预填文章标题与章节地址，确认后可前往 GitHub 提交 Issue 或复制反馈内容。'
        : '当前博客源码仓库未公开，已为你整理好带章节位置的反馈草稿，可一键复制或邮件联系作者。'
    }</p>
    <div class="feedback-grid">
      <label class="hl-label">涉及章节
        <select id="fb-chapter">
          <option value="">全文 / 整体建议</option>
          ${chapters
            .map(
              c =>
                `<option value="${esc(c.id)}"${c.id === initialChapter ? ' selected' : ''}>${esc(c.title)}</option>`,
            )
            .join('')}
        </select>
      </label>
      <label class="hl-label">反馈类型
        <select id="fb-type">
          ${FEEDBACK_TYPES.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
        </select>
      </label>
    </div>
    <label class="hl-label">问题描述或改进建议
      <textarea id="fb-detail" rows="3" maxlength="1500" placeholder="例如：某段代码参数有误、某处概念有更准确的解释…"></textarea>
    </label>
    <label class="hl-label">将生成的反馈内容
      <textarea id="fb-preview" rows="6" readonly></textarea>
    </label>
    <div class="hl-actions feedback-actions">
      ${
        publicRepo
          ? `<a class="primary" id="fb-issue" target="_blank" rel="noopener noreferrer">前往 GitHub 提交 Issue</a>
             <button type="button" data-fb-copy>复制反馈内容</button>`
          : `<button class="primary" type="button" data-fb-copy>复制反馈内容</button>
             <a id="fb-mail">发送邮件反馈</a>`
      }
      <button type="button" data-do="close">关闭</button>
    </div>
  </div>`;

  showModalDialog(dialog);

  const chapterSel = dialog.querySelector<HTMLSelectElement>('#fb-chapter')!;
  const typeSel = dialog.querySelector<HTMLSelectElement>('#fb-type')!;
  const detailArea = dialog.querySelector<HTMLTextAreaElement>('#fb-detail')!;
  const previewArea = dialog.querySelector<HTMLTextAreaElement>('#fb-preview')!;
  const issueLink = dialog.querySelector<HTMLAnchorElement>('#fb-issue');
  const mailLink = dialog.querySelector<HTMLAnchorElement>('#fb-mail');

  const syncDraft = () => {
    const chapterId = chapterSel.value;
    const chapterTitle = chapters.find(c => c.id === chapterId)?.title || '';
    const draft = buildFeedbackDraft({
      title: note.title,
      noteId: note.id,
      chapterId,
      chapterTitle,
      pageUrl: location.href,
      type: typeSel.value,
      detail: detailArea.value,
    });
    previewArea.value = draft.body;
    if (issueLink) issueLink.href = buildGitHubIssueUrl(publicRepo, draft.subject, draft.body);
    if (mailLink) mailLink.href = buildMailtoUrl(PROFILE.email, draft.subject, draft.body);
  };

  chapterSel.onchange = syncDraft;
  typeSel.onchange = syncDraft;
  detailArea.oninput = syncDraft;
  syncDraft();
  detailArea.focus();

  dialog.querySelector<HTMLButtonElement>('[data-fb-copy]')!.onclick = async () => {
    try {
      await navigator.clipboard.writeText(previewArea.value);
      notify('已复制反馈内容，可直接发送给作者');
    } catch {
      previewArea.focus();
      previewArea.select();
      notify('请按 Ctrl+C 复制下方反馈内容');
    }
  };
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

  // 3b. Article correction & feedback button
  const feedbackBtn = document.querySelector<HTMLButtonElement>('[data-do="feedback"]');
  if (feedbackBtn) {
    feedbackBtn.onclick = () => openFeedbackDialog(note);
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
