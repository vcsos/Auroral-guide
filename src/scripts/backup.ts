import { ic } from '../utils/icons';
import {
  localReaderPrefs, maxBackupBytes, parseBackup, restoreData, serializeBackup, validateData, writeStudyData,
  type Catalog, type StudyData,
} from '../utils/study-data';
import {
  getActivity,
  getBookmarks,
  getChapterBookmarks,
  getCompleted,
  getHighlights,
  getReadingMap,
  getReviews,
  getSavedAt,
  readStore,
} from './storage';

function localRecords() {
  return {
    bookmarks: [...getBookmarks()],
    completed: [...getCompleted()],
    reading: getReadingMap(),
    savedAt: getSavedAt(),
    chapters: getChapterBookmarks(),
    highlights: getHighlights(),
    reviews: getReviews(),
    activity: getActivity(),
  };
}

function snapshot(catalog: Catalog) {
  window.dispatchEvent(new Event('aurora:flush-reading'));
  return validateData({
    ...localRecords(),
    reader: localReaderPrefs(readStore('reader')),
    night: readStore('night') === 'true', paused: readStore('paused') === 'true',
  }, catalog).data;
}

// A withdrawn article may return. Never export it or erase its existing local state.
function keepUnlisted(next: StudyData, catalog: Catalog) {
  const local = localRecords();
  for (const key of ['bookmarks', 'completed'] as const) {
    next[key].push(...local[key].filter(id => !catalog.has(id)));
  }
  for (const [id, entry] of Object.entries(local.reading)) {
    if (!catalog.has(id)) next.reading[id] = entry;
  }
  for (const [id, time] of Object.entries(local.savedAt)) {
    if (!catalog.has(id)) next.savedAt[id] = time;
  }
  if (next.chapters) next.chapters.push(...local.chapters.filter(c => !catalog.has(c.noteId)));
  if (next.highlights) next.highlights.push(...local.highlights.filter(h => !catalog.has(h.noteId)));
  if (next.reviews) next.reviews.push(...local.reviews.filter(r => !catalog.has(r.noteId)));
}

function download(data: StudyData, before = false) {
  const blob = new Blob([serializeBackup(data)], { type: 'application/json' });
  if (blob.size > maxBackupBytes) throw new Error('学习数据超过备份大小限制。');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const time = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
  link.href = url;
  link.download = `aurora-${before ? 'before-restore' : 'study'}-${time}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

const counts = (data: StudyData) =>
  `收藏 ${data.bookmarks.length} 篇，已读 ${data.completed.length} 篇，阅读记录 ${Object.keys(data.reading).length} 条` +
  `${data.highlights?.length ? `，划线 ${data.highlights.length} 条` : ''}` +
  `${data.chapters?.length ? `，收藏章节 ${data.chapters.length} 处` : ''}` +
  `${data.reviews?.length ? `，待复习 ${data.reviews.length} 项` : ''}`;

export function openBackup(dialog: HTMLDialogElement, catalog: Catalog, back: () => void) {
  const panel = document.createElement('div');
  panel.className = 'modal study-backup';
  panel.innerHTML = `<div class="head"><h2 id="modal-title" tabindex="-1">学习数据备份与恢复</h2>
    <button data-do="close" aria-label="关闭">${ic('close', 19)}</button></div>
    <p>备份保存在本机，包含收藏、已读、阅读位置、Aa 偏好及外观设置。只处理当前公开的文章。</p>
    <p data-counts></p>
    <div class="backup-actions">
      <button class="link" data-export>导出 JSON</button>
      <button class="link" data-import>选择备份文件</button>
      <input type="file" accept=".json,application/json" aria-label="选择学习备份" hidden>
    </div>
    <div data-preview hidden>
      <h3>恢复预览</h3>
      <p data-summary></p>
      <label>记录处理方式<select aria-label="记录处理方式">
        <option value="merge">合并，保留较新的进度</option>
        <option value="replace">替换当前记录</option>
      </select></label>
      <label><input type="checkbox" checked>同时恢复备份中的阅读偏好与外观</label>
      <p data-result></p>
      <p>确认后会先下载当前数据的备份。请保留该文件，方便恢复。</p>
      <div class="backup-actions">
        <button class="link" data-apply>确认合并</button>
        <button data-cancel>取消导入</button>
      </div>
    </div>
    <p role="status" aria-live="polite"></p>
    <div class="backup-actions"><button class="back" data-back>返回查找</button>
      <button class="link" data-again hidden>再次下载恢复前的备份</button></div>`;
  dialog.classList.remove('finder');
  dialog.replaceChildren(panel);
  const find = <T extends HTMLElement = HTMLElement>(selector: string) => panel.querySelector<T>(selector)!;
  const status = find('[role=status]');
  const picker = find<HTMLInputElement>('[type=file]');
  const preview = find('[data-preview]');
  const mode = find<HTMLSelectElement>('select');
  const settings = find<HTMLInputElement>('[type=checkbox]');
  const apply = find<HTMLButtonElement>('[data-apply]');
  let current: StudyData;
  let incoming: StudyData;
  let previous: StudyData | undefined;
  let version = 0;

  function fail(error: unknown) {
    status.textContent = error instanceof Error && error.name === 'Error'
      ? error.message : '操作失败，请检查文件内容及浏览器存储权限。';
  }
  function refresh() {
    current = snapshot(catalog);
    find('[data-counts]').textContent = '本机 · ' + counts(current);
  }
  function plan() {
    const replace = mode.value === 'replace';
    const next = restoreData(current, incoming, replace, settings.checked);
    find('[data-result]').textContent = (replace ? '替换后 · ' : '合并后 · ') + counts(next);
    apply.textContent = replace ? '确认替换当前记录' : '确认合并';
    return next;
  }
  function reset() {
    preview.hidden = true;
    picker.value = '';
    status.textContent = '';
    version++;
  }

  try { refresh(); } catch (error) { fail(error); }
  find('h2').focus();
  find('[data-back]').onclick = back;
  find('[data-export]').onclick = () => {
    try {
      refresh();
      download(current);
      status.textContent = '已请求下载 JSON 备份。';
      if (!preview.hidden) plan();
    } catch (error) { fail(error); }
  };
  find('[data-again]').onclick = () => {
    try { if (previous) download(previous, true); } catch (error) { fail(error); }
  };
  find('[data-cancel]').onclick = () => {
    reset();
    find('[data-import]').focus();
  };
  find('[data-import]').onclick = () => {
    reset();
    picker.click();
  };
  picker.onchange = async () => {
    const file = picker.files?.[0];
    if (!file) return;
    const request = ++version;
    preview.hidden = true;
    try {
      if (file.size > maxBackupBytes) throw new Error('请选择不超过 5 MB 的 JSON 备份。');
      const parsed = parseBackup(await file.text(), catalog);
      if (request !== version || !panel.isConnected) return;
      refresh();
      incoming = parsed.data;
      mode.value = 'merge';
      settings.checked = true;
      find('[data-summary]').textContent = `文件 · ${counts(incoming)}。跳过 ${parsed.skipped} 篇未公开或失效的文章。`;
      plan();
      preview.hidden = false;
      mode.focus();
    } catch (error) { if (request === version) fail(error); }
  };
  mode.onchange = plan;
  settings.onchange = plan;
  apply.onclick = () => {
    if (preview.hidden) return;
    try {
      const shown = current;
      refresh();
      const next = plan();
      if (JSON.stringify(current) !== JSON.stringify(shown)) {
        status.textContent = '本机记录已改变，预览已更新。请重新确认。';
        return;
      }
      const storage = window.localStorage;
      download(current, true);
      previous = current;
      find('[data-again]').hidden = false;
      keepUnlisted(next, catalog);
      writeStudyData(storage, next, settings.checked);
      window.dispatchEvent(new Event('aurora:study-restored'));
      reset();
      refresh();
      status.textContent = '学习记录已恢复。';
      find('[data-back]').focus();
    } catch (error) { fail(error); }
  };
}
