import { ic } from '../utils/icons';
import { readStore, saveStore, hydrateNoteRows, toggleBookmarkById, restoreModalFocus, watchStore, notify } from './storage';

export function isNightMode(): boolean {
  return document.documentElement.classList.contains('night') || readStore('night') === 'true';
}

export function applyTheme(dark: boolean): void {
  document.documentElement.classList.toggle('night', dark);
  document.body?.classList.toggle('night', dark);
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta && document.body) {
    meta.content = getComputedStyle(document.body).getPropertyValue('--nav').trim() || (dark ? '#101821' : '#FDFDFB');
  }
  const btn = document.querySelector<HTMLButtonElement>('[data-do="night"]');
  if (btn) {
    const label = dark ? '切换到浅色' : '切换到深色';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = ic(dark ? 'sun' : 'moon', 20);
  }
  const menuTheme = document.querySelector<HTMLButtonElement>('[data-do="menu-theme"]');
  if (menuTheme) {
    menuTheme.textContent = dark ? '切换到浅色' : '切换到深色';
  }
  window.dispatchEvent(new CustomEvent('aurora:theme-changed', { detail: { dark } }));
}

export function toggleTheme(): boolean {
  const next = !isNightMode();
  saveStore('night', String(next));
  // 显式点击顶栏全局主题切换时，解除阅读纸张的独立锁定，确保导航栏与正文同步变色
  const rawReader = readStore('reader');
  if (rawReader) {
    try {
      const parsed = JSON.parse(rawReader);
      if (parsed && typeof parsed === 'object' && parsed.paper !== null && parsed.paper !== undefined) {
        parsed.paper = null;
        saveStore('reader', JSON.stringify(parsed));
      }
    } catch {}
  }
  const main = document.querySelector<HTMLElement>('main#main');
  if (main) delete main.dataset.paper;
  applyTheme(next);
  return next;
}

export function initGlobalShell(): void {
  // Sync initial night class onto body & button icons
  applyTheme(readStore('night') === 'true');
  hydrateNoteRows();
  watchStore(['night'], () => applyTheme(readStore('night') === 'true'));
  watchStore(['bookmarks', 'done', 'reading'], hydrateNoteRows);

  // This only changes the hint. Both shortcuts work on every platform.
  if (/\b(?:Macintosh|Mac OS X|iPhone|iPad|iPod)\b/i.test(navigator.userAgent)) {
    for (const kbd of document.querySelectorAll<HTMLElement>('.searchbar kbd')) {
      kbd.textContent = '⌘ K';
    }
  }

  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  if (dialog) {
    dialog.addEventListener('close', () => {
      const leaving = !!dialog.dataset.leaving;
      delete dialog.dataset.leaving;
      dialog.classList.remove('finder', 'viewer', 'single', 'qr-modal', 'share-modal', 'feedback-dialog', 'analytics-dialog');
      delete dialog.dataset.image;
      dialog.replaceChildren();
      restoreModalFocus(leaving);
    });
  }

  document.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    if (!target) return;

    // Backdrop click on dialog
    if (dialog && (target === dialog || target.matches('.viewer .viewport'))) {
      dialog.close();
      return;
    }

    // Skip link focus to main
    const a = target.closest('a');
    if (a?.classList.contains('skip')) {
      e.preventDefault();
      document.querySelector<HTMLElement>('main#main')?.focus({ preventScroll: true });
      return;
    }

    const btn = target.closest<HTMLButtonElement>('button[data-do]');
    if (!btn) return;
    const action = btn.dataset.do;

    switch (action) {
      case 'night':
        toggleTheme();
        break;
      case 'menu-theme':
        toggleTheme();
        break;
      case 'bookmark':
        if (btn.dataset.id) {
          toggleBookmarkById(btn.dataset.id, btn.dataset.title || '');
        }
        break;
      case 'dismiss-volatile':
        btn.closest('.volatile')?.remove();
        break;
      case 'close':
        dialog?.close();
        break;
      case 'top':
        window.dispatchEvent(new CustomEvent('aurora:scroll-top'));
        window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
        break;
      case 'copy-code': {
        if (btn.closest('.reading')) break;
        const code = btn.closest('.snippet')?.querySelector('code');
        if (!code) break;
        const text = code.textContent || '';
        const reset = () => { btn.innerHTML = `${ic('copy', 16)}复制代码`; btn.classList.remove('is-copied'); };
        navigator.clipboard?.writeText(text).then(() => {
          btn.innerHTML = `${ic('check', 16)}已复制`;
          btn.classList.add('is-copied');
          notify('已复制代码');
          window.setTimeout(reset, 1600);
        }).catch(() => {
          const range = document.createRange();
          range.selectNodeContents(code);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
          notify('已选中代码，请按 Ctrl+C 复制');
        });
        break;
      }
      case 'unfold': {
        if (btn.closest('.reading')) break;
        const block = btn.closest<HTMLElement>('.snippet');
        if (!block) break;
        const collapsed = block.classList.toggle('collapsed');
        btn.setAttribute('aria-expanded', String(!collapsed));
        btn.textContent = collapsed ? `展开全部 ${btn.dataset.count} 行` : '收起代码';
        if (collapsed && block.getBoundingClientRect().top < 0) block.scrollIntoView({ block: 'start' });
        break;
      }
    }
  });
}
