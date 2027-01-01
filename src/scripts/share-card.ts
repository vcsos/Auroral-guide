import { PROFILE } from '../data/site';
import { ic } from '../utils/icons';
import { notify, showModalDialog } from './storage';

export interface ShareNoteMeta {
  id: string;
  title: string;
  category: string;
  date: string;
  intro: string;
  featuredIntro?: string;
}

const CARD_THEMES = [
  { id: 'light', label: '纯白', bg: '#FDFDFB', card: '#FFFFFF', ink: '#152134', text: '#344254', muted: '#58687D', line: '#DAE1E6', blue: '#235DA3', pale: '#EDF3F8' },
  { id: 'warm', label: '暖白', bg: '#FAF6ED', card: '#FFFAF1', ink: '#332C22', text: '#433C33', muted: '#665F52', line: '#E0D9CB', blue: '#235DA3', pale: '#EFE8DA' },
  { id: 'night', label: '深色', bg: '#101821', card: '#16212D', ink: '#F1F4FF', text: '#D8E1EB', muted: '#ADBDD0', line: '#354558', blue: '#96C6FF', pale: '#1E3044' },
];

const CARD_RATIOS = [
  { id: 'portrait', label: '竖版 3:4', w: 1080, h: 1440 },
  { id: 'landscape', label: '横版 16:9', w: 1200, h: 675 },
];

const MARK_PATH_A = 'M3 55 29 7Q32 2 35 7L59 55H48L32 20 14 55Z';
const MARK_PATH_B = 'M3 50Q11 36 31 34T62 21Q57 35 35 39T3 50Z';

interface ShareState {
  note: ShareNoteMeta;
  ratio: number;
  theme: number;
  quote: string;
  defaultQuote: string;
  useSerif: boolean;
}

let shareState: ShareState | null = null;
let quoteText = '';
let quoteChapterId = '';
let quoteTimer = 0;

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const paragraphs = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  const lines: string[] = [];
  let truncated = false;
  for (const raw of paragraphs) {
    const para = raw.trim();
    if (!para) {
      if (lines.length && lines.at(-1) !== '') lines.push('');
      continue;
    }
    const tokens = para.match(/[A-Za-z0-9._:/+-]+|\s+|./gu) || [];
    let line = '';
    for (const tok of tokens) {
      if (!line && /^\s+$/.test(tok)) continue;
      const test = line + tok;
      if (ctx.measureText(test).width <= maxWidth) {
        line = test;
      } else if (!line) {
        let part = '';
        for (const ch of tok) {
          if (ctx.measureText(part + ch).width > maxWidth && part) {
            lines.push(part);
            part = ch;
          } else part += ch;
        }
        line = part;
      } else {
        lines.push(line.trimEnd());
        line = /^\s+$/.test(tok) ? '' : tok;
      }
      if (lines.length >= maxLines) {
        truncated = true;
        break;
      }
    }
    if (truncated) break;
    if (line.trim()) {
      if (lines.length >= maxLines) {
        truncated = true;
        break;
      }
      lines.push(line.trimEnd());
    }
  }
  if (truncated && lines.length) {
    let last = lines[maxLines - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
    lines[maxLines - 1] = last + '…';
    return lines.slice(0, maxLines);
  }
  while (lines.length && lines.at(-1) === '') lines.pop();
  return lines.slice(0, maxLines);
}

async function drawShareCard(): Promise<void> {
  if (!shareState) return;
  const canvas = document.querySelector<HTMLCanvasElement>('#share-canvas');
  if (!canvas) return;
  const ratio = CARD_RATIOS[shareState.ratio];
  const theme = CARD_THEMES[shareState.theme];
  const n = shareState.note;
  const quote = (shareState.quote || '').trim() || n.intro;
  const headingFace = '"Noto Sans SC Variable", "Aurora Sans Fallback", system-ui, sans-serif';
  const quoteFace = shareState.useSerif
    ? '"Noto Serif SC Variable", "Aurora Serif Fallback", serif'
    : headingFace;

  if (document.fonts) {
    const sample = `${n.title}${quote}${n.category}Aurora 生存与认知 ${PROFILE.brandTag}`;
    await Promise.allSettled([
      document.fonts.load('700 48px "Noto Sans SC Variable"', sample),
      document.fonts.load(`400 32px ${shareState.useSerif ? '"Noto Serif SC Variable"' : '"Noto Sans SC Variable"'}`, sample),
      document.fonts.ready,
    ]);
  }

  const W = ratio.w, H = ratio.h, portrait = ratio.id === 'portrait';
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, H);

  const pad = portrait ? 56 : 40;
  const rx = 24;
  ctx.fillStyle = theme.card;
  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, rx);
  ctx.fill();
  ctx.stroke();

  const x0 = pad + (portrait ? 76 : 68);
  const cw = W - x0 * 2;
  let y = pad + (portrait ? 74 : 54);

  const logoScale = portrait ? 0.68 : 0.56;
  ctx.save();
  ctx.translate(x0, y);
  ctx.scale(logoScale, logoScale);
  ctx.fillStyle = theme.ink;
  ctx.fill(new Path2D(MARK_PATH_A));
  ctx.fillStyle = theme.blue;
  ctx.fill(new Path2D(MARK_PATH_B));
  ctx.restore();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.ink;
  ctx.font = `700 ${portrait ? 34 : 28}px ${headingFace}`;
  ctx.fillText('Aurora', x0 + (portrait ? 56 : 48), y + (portrait ? 22 : 18));

  const metaText = `${n.category}  ·  ${n.date.replaceAll('-', '.')}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = theme.muted;
  ctx.font = `500 ${portrait ? 24 : 20}px ${headingFace}`;
  ctx.fillText(metaText, W - x0, y + (portrait ? 22 : 18));

  y += portrait ? 86 : 64;
  ctx.fillStyle = theme.blue;
  ctx.fillRect(x0, y, portrait ? 64 : 52, 4);
  y += portrait ? 48 : 34;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const titleSize = portrait ? 52 : 38;
  const titleLH = portrait ? 72 : 52;
  ctx.fillStyle = theme.ink;
  ctx.font = `700 ${titleSize}px ${headingFace}`;
  const titleLines = wrapCanvasText(ctx, n.title, cw, portrait ? 3 : 2);
  for (const line of titleLines) {
    ctx.fillText(line, x0, y);
    y += titleLH;
  }
  y += portrait ? 48 : 28;

  const footH = portrait ? 132 : 96;
  const availH = H - pad - footH - y;
  const qLen = quote.length;
  const qSize = portrait ? (qLen > 140 ? 30 : qLen > 70 ? 34 : 38) : qLen > 120 ? 24 : qLen > 65 ? 27 : 30;
  const qLH = Math.round(qSize * (portrait ? 1.75 : 1.65));
  const maxQuoteLines = Math.max(2, Math.floor((availH - 28) / qLH));
  ctx.font = `400 ${qSize}px ${quoteFace}`;
  const qLines = wrapCanvasText(ctx, quote, cw - 34, maxQuoteLines);
  const blockH = Math.max(qLH, qLines.length * qLH);

  ctx.fillStyle = theme.blue;
  ctx.fillRect(x0, y + 6, 4, Math.max(28, blockH - 12));

  ctx.fillStyle = theme.text;
  let qy = y;
  for (const line of qLines) {
    if (line) ctx.fillText(line, x0 + 30, qy);
    qy += qLH;
  }

  const fy = H - pad - (portrait ? 96 : 72);
  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, fy);
  ctx.lineTo(W - x0, fy);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  const midY = fy + (portrait ? 50 : 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.ink;
  ctx.font = `600 ${portrait ? 24 : 20}px ${headingFace}`;
  ctx.fillText('Aurora · 生存与认知', x0, midY);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.blue;
  ctx.font = `500 ${portrait ? 24 : 20}px "JetBrains Mono", ${headingFace}`;
  ctx.fillText(PROFILE.brandTag, W - x0, midY);

  const count = document.querySelector<HTMLElement>('#share-count');
  if (count) count.textContent = quote.length + ' 字';
}

export function hideQuoteFloat(): void {
  const btn = document.querySelector<HTMLElement>('#quote-float');
  if (btn) btn.hidden = true;
  quoteText = '';
}

export function openShareCard(
  note: ShareNoteMeta,
  opts: { initialQuote?: string; activePaper: number; useSerif: boolean },
): void {
  hideQuoteFloat();
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;
  const fallbackQuote = note.featuredIntro || note.intro;
  shareState = {
    note,
    ratio: 0,
    theme: opts.activePaper,
    quote: (opts.initialQuote || fallbackQuote).trim(),
    defaultQuote: fallbackQuote,
    useSerif: opts.useSerif,
  };
  dialog.className = 'share-modal';
  dialog.innerHTML = `<div class="share-in">
    <div class="head"><h2 id="modal-title">生成品牌分享卡片</h2><button data-do="close" title="关闭" aria-label="关闭">${ic('close', 20)}</button></div>
    <div class="share-grid">
      <div class="share-preview"><canvas id="share-canvas" aria-label="Aurora 分享卡片预览"></canvas></div>
      <div class="share-controls">
        <fieldset><legend>画幅比例</legend><div>${CARD_RATIOS.map(
          (r, i) => `<button data-do="share-ratio" data-value="${i}" aria-pressed="${i === shareState!.ratio}">${r.label}</button>`,
        ).join('')}</div></fieldset>
        <fieldset><legend>纸张风格</legend><div>${CARD_THEMES.map(
          (t, i) => `<button data-do="share-theme" data-value="${i}" aria-pressed="${i === shareState!.theme}">${t.label}</button>`,
        ).join('')}</div></fieldset>
        <div class="share-edit">
          <div class="share-label"><label for="share-quote">卡片摘录</label><small id="share-count"></small></div>
          <textarea id="share-quote" rows="4" maxlength="260" placeholder="输入想展示在卡片里的观点或金句…"></textarea>
          <button class="share-reset" data-do="share-reset">恢复文章摘要</button>
        </div>
        <div class="share-actions">
          <button class="share-primary" data-do="share-download">${ic('download', 18)}下载 PNG</button>
          <button class="share-secondary" data-do="share-copy">${ic('copy', 18)}复制图片</button>
        </div>
      </div>
    </div>
  </div>`;

  const area = dialog.querySelector<HTMLTextAreaElement>('#share-quote')!;
  area.value = shareState.quote;
  area.oninput = () => {
    if (!shareState) return;
    shareState.quote = area.value;
    drawShareCard();
  };
  showModalDialog(dialog);
  drawShareCard();
}

export function initShareCardBindings(
  note: ShareNoteMeta,
  getReaderPaperState: () => { activePaper: number; useSerif: boolean },
): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  const main = document.querySelector<HTMLElement>('main#main');

  function checkSelectionQuote() {
    if (dialog?.open || !document.querySelector('.reading article')) {
      hideQuoteFloat();
      return;
    }
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      hideQuoteFloat();
      return;
    }
    const range = sel.getRangeAt(0);
    const ancestor =
      range.commonAncestorContainer.nodeType === 1
        ? (range.commonAncestorContainer as Element)
        : range.commonAncestorContainer.parentElement;
    if (!ancestor?.closest('.chapter') || ancestor.closest('pre,code,button,input,textarea')) {
      hideQuoteFloat();
      return;
    }
    const text = sel.toString().replace(/\s+/g, ' ').trim();
    if (text.length < 6 || text.length > 260) {
      hideQuoteFloat();
      return;
    }
    const rect = range.getBoundingClientRect();
    if (!rect.width && !rect.height) {
      hideQuoteFloat();
      return;
    }
    quoteText = text;
    quoteChapterId = ancestor.closest<HTMLElement>('.chapter')?.id || '';
    let bar = document.querySelector<HTMLElement>('#quote-float');
    if (!bar && main) {
      bar = document.createElement('div');
      bar.id = 'quote-float';
      bar.className = 'quote-float';
      bar.setAttribute('role', 'toolbar');
      bar.setAttribute('aria-label', '选字操作');
      bar.innerHTML = `<button type="button" data-do="quote-highlight">划线</button><button type="button" data-do="quote-annotate">批注</button><button type="button" data-do="quote-card">${ic('share', 14)}金句卡</button>`;
      main.append(bar);
    }
    if (!bar) return;
    bar.hidden = false;
    const bw = bar.offsetWidth || 196;
    const bh = bar.offsetHeight || 36;
    const top = rect.top > bh + 16 ? rect.top - bh - 8 : Math.min(innerHeight - bh - 12, rect.bottom + 8);
    const left = Math.max(12, Math.min(innerWidth - bw - 12, rect.left + rect.width / 2 - bw / 2));
    bar.style.left = left + 'px';
    bar.style.top = top + 'px';
  }

  document.addEventListener('pointerup', () => {
    clearTimeout(quoteTimer);
    quoteTimer = window.setTimeout(checkSelectionQuote, 40);
  });
  document.addEventListener('keyup', () => {
    clearTimeout(quoteTimer);
    quoteTimer = window.setTimeout(checkSelectionQuote, 60);
  });
  document.addEventListener('selectionchange', () => {
    if (!getSelection()?.toString().trim()) hideQuoteFloat();
  });
  window.addEventListener(
    'scroll',
    () => {
      const f = document.querySelector<HTMLElement>('#quote-float');
      if (f && !f.hidden) hideQuoteFloat();
    },
    { passive: true },
  );

  dialog?.addEventListener('close', () => {
    shareState = null;
  });

  document.addEventListener('click', e => {
    const b = (e.target as HTMLElement)?.closest<HTMLButtonElement>('button[data-do]');
    if (!b) return;
    switch (b.dataset.do) {
      case 'share-card':
        openShareCard(note, getReaderPaperState());
        break;
      case 'quote-card': {
        const picked = quoteText;
        getSelection()?.removeAllRanges();
        openShareCard(note, { ...getReaderPaperState(), initialQuote: picked });
        break;
      }
      case 'quote-highlight':
      case 'quote-annotate': {
        const picked = quoteText;
        const chapterId = quoteChapterId;
        getSelection()?.removeAllRanges();
        hideQuoteFloat();
        window.dispatchEvent(new CustomEvent('aurora:quote-action', {
          detail: { action: b.dataset.do === 'quote-highlight' ? 'highlight' : 'annotate', quote: picked, chapterId },
        }));
        break;
      }
      case 'share-ratio':
        if (!shareState) break;
        shareState.ratio = Number(b.dataset.value);
        for (const x of document.querySelectorAll<HTMLButtonElement>('[data-do="share-ratio"]')) {
          x.setAttribute('aria-pressed', String(x === b));
        }
        drawShareCard();
        break;
      case 'share-theme':
        if (!shareState) break;
        shareState.theme = Number(b.dataset.value);
        for (const x of document.querySelectorAll<HTMLButtonElement>('[data-do="share-theme"]')) {
          x.setAttribute('aria-pressed', String(x === b));
        }
        drawShareCard();
        break;
      case 'share-reset': {
        if (!shareState) break;
        const area = document.querySelector<HTMLTextAreaElement>('#share-quote');
        shareState.quote = shareState.defaultQuote;
        if (area) area.value = shareState.quote;
        drawShareCard();
        break;
      }
      case 'share-download': {
        if (!shareState) break;
        const canvas = document.querySelector<HTMLCanvasElement>('#share-canvas');
        if (!canvas) break;
        const a = document.createElement('a');
        a.download = `aurora-${shareState.note.id}-${CARD_RATIOS[shareState.ratio].id}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        notify('已导出高清 PNG 分享卡片');
        break;
      }
      case 'share-copy': {
        const canvas = document.querySelector<HTMLCanvasElement>('#share-canvas');
        if (!canvas) break;
        if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
          notify('当前环境不支持直接复制图片，请点击「下载 PNG」保存');
          break;
        }
        canvas.toBlob(async blob => {
          if (!blob) return;
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            notify('已复制卡片图片到剪贴板');
          } catch {
            notify('浏览器限制写入图片剪贴板，请点击「下载 PNG」保存');
          }
        }, 'image/png');
        break;
      }
    }
  });
}
