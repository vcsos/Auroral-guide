import { paintBars, esc } from '../utils/paths';
import { simulateRagChunks } from '../utils/labs-sim';

const SAMPLE_DOC =
  '在知链睿答项目中，一份完整面试复盘往往超过两千字。如果直接按固定字数硬切，关键结论和前置条件很容易被拆到两个分片里。因此我们需要设置合理的分片长度与重叠窗口，让相邻分片共享边界语句，再结合 DashScope 向量编码和 pgvector HNSW 索引提升召回准确率。';

interface RedisStep {
  actor: string;
  action: string;
  db: string;
  cache: string;
  stale: boolean;
}

const REDIS_SINGLE_STEPS: RedisStep[] = [
  { actor: '初始状态', action: '数据库与缓存一致，用户角色均为「普通成员」。', db: 'role = member', cache: 'role = member', stale: false },
  { actor: '读请求 A', action: '缓存恰好过期未命中，开始查询 MySQL，拿到旧值 member（网络短暂抖动）。', db: 'role = member', cache: '(miss)', stale: false },
  { actor: '写请求 B', action: '管理员将角色改为「审核员」，更新 MySQL 并执行第一次删除 Redis 缓存。', db: 'role = reviewer', cache: '(deleted)', stale: false },
  { actor: '读请求 A', action: '请求 A 恢复执行，把先前读到的旧值 member 回填写入 Redis！', db: 'role = reviewer', cache: 'role = member（脏数据）', stale: true },
  { actor: '后续请求', action: '由于没有二次删除，后续请求在 TTL 过期前持续读到旧权限 member。', db: 'role = reviewer', cache: 'role = member（脏数据）', stale: true },
];

const REDIS_DOUBLE_STEPS: RedisStep[] = [
  { actor: '初始状态', action: '数据库与缓存一致，用户角色均为「普通成员」。', db: 'role = member', cache: 'role = member', stale: false },
  { actor: '读请求 A', action: '缓存未命中，查询 MySQL 拿到旧值 member，准备回填。', db: 'role = member', cache: '(miss)', stale: false },
  { actor: '写请求 B', action: '更新 MySQL 为 reviewer，立即删除缓存，并投递 400ms 延迟删任务。', db: 'role = reviewer', cache: '(deleted)', stale: false },
  { actor: '读请求 A', action: '请求 A 将旧值 member 写回缓存（出现极短的脏值窗口）。', db: 'role = reviewer', cache: 'role = member（短暂脏值）', stale: true },
  { actor: '延迟任务', action: '400ms 后第二次删除缓存执行成功，后续新读重新从 MySQL 加载 reviewer。', db: 'role = reviewer', cache: '(deleted → 下次读回填 reviewer)', stale: false },
];

export function initLabs(): void {
  // Deck carousel: horizontal scroll-snap + top cards + prev/next + keyboard + hash sync
  const track = document.getElementById('lab-deck-track');
  const slides = [...document.querySelectorAll<HTMLElement>('[data-lab-slide]')];
  const deckBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-lab-goto]')];
  const dotBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-lab-dot]')];
  const prevDeckBtn = document.getElementById('lab-deck-prev') as HTMLButtonElement | null;
  const nextDeckBtn = document.getElementById('lab-deck-next') as HTMLButtonElement | null;
  const indexEl = document.getElementById('lab-deck-index');
  const labelEl = document.getElementById('lab-deck-label');

  if (track && slides.length > 0) {
    let activeIdx = 0;
    let lockedTarget: number | null = null;
    let unlockTimer = 0;
    const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

    const slideLeft = (idx: number): number => {
      const first = slides[0];
      const target = slides[idx];
      if (!first || !target) return 0;
      return Math.max(0, target.offsetLeft - first.offsetLeft);
    };

    const nearestSlideIndex = (): number => {
      const currentLeft = track.scrollLeft;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < slides.length; i++) {
        const dist = Math.abs(currentLeft - slideLeft(i));
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    const syncHash = (idx: number) => {
      const slide = slides[idx];
      if (slide?.id && location.hash !== `#${slide.id}`) {
        history.replaceState(history.state, '', `#${slide.id}`);
      }
    };

    const syncDeckUI = (idx: number, updateHash = false) => {
      activeIdx = Math.max(0, Math.min(slides.length - 1, idx));
      deckBtns.forEach((btn, i) => {
        const on = i === activeIdx;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
        btn.tabIndex = on ? 0 : -1;
      });
      slides.forEach((slide, i) => {
        const on = i === activeIdx;
        slide.setAttribute('aria-hidden', String(!on));
        if ('inert' in slide) (slide as HTMLElement & { inert: boolean }).inert = !on;
      });
      dotBtns.forEach((dot, i) => dot.classList.toggle('is-active', i === activeIdx));
      if (prevDeckBtn) prevDeckBtn.disabled = activeIdx === 0;
      if (nextDeckBtn) nextDeckBtn.disabled = activeIdx === slides.length - 1;
      if (indexEl) indexEl.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      const activeBtn = deckBtns[activeIdx];
      if (labelEl && activeBtn) {
        const topic = activeBtn.querySelector('.lab-pick-num')?.textContent?.replace(/^\d+\s*·\s*/, '') || '';
        const name = activeBtn.querySelector('strong')?.textContent || '';
        labelEl.textContent = `${topic} · ${name}`;
      }
      if (updateHash) syncHash(activeIdx);
    };

    const goToSlide = (idx: number, instant = false) => {
      const targetIdx = Math.max(0, Math.min(slides.length - 1, idx));
      const destLeft = slideLeft(targetIdx);
      const immediate = instant || reducedMotion();
      syncDeckUI(targetIdx, true);
      clearTimeout(unlockTimer);
      if (immediate) {
        lockedTarget = null;
        track.scrollTo({ left: destLeft, behavior: 'instant' });
      } else {
        lockedTarget = targetIdx;
        track.scrollTo({ left: destLeft, behavior: 'smooth' });
        unlockTimer = window.setTimeout(() => {
          lockedTarget = null;
        }, 550);
      }
    };

    deckBtns.forEach(btn => {
      btn.addEventListener('click', () => goToSlide(Number(btn.dataset.labGoto || 0)));
      btn.addEventListener('keydown', e => {
        const cur = Number(btn.dataset.labGoto || 0);
        let next = -1;
        if (e.key === 'ArrowRight') next = (cur + 1) % slides.length;
        else if (e.key === 'ArrowLeft') next = (cur - 1 + slides.length) % slides.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = slides.length - 1;
        if (next >= 0) {
          e.preventDefault();
          deckBtns[next]?.focus();
          goToSlide(next);
        }
      });
    });
    dotBtns.forEach(dot => {
      dot.addEventListener('click', () => goToSlide(Number(dot.dataset.labDot || 0)));
    });
    prevDeckBtn?.addEventListener('click', () => goToSlide(activeIdx - 1));
    nextDeckBtn?.addEventListener('click', () => goToSlide(activeIdx + 1));

    const onScrollSettled = () => {
      if (lockedTarget !== null) {
        const dist = Math.abs(track.scrollLeft - slideLeft(lockedTarget));
        if (dist <= 4) {
          lockedTarget = null;
          clearTimeout(unlockTimer);
        }
        return;
      }
      const nearest = nearestSlideIndex();
      if (nearest !== activeIdx) syncDeckUI(nearest, true);
    };

    let scrollTimer = 0;
    track.addEventListener(
      'scroll',
      () => {
        clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(onScrollSettled, 90);
      },
      { passive: true },
    );
    track.addEventListener('scrollend', () => {
      clearTimeout(scrollTimer);
      lockedTarget = null;
      clearTimeout(unlockTimer);
      const nearest = nearestSlideIndex();
      if (nearest !== activeIdx) syncDeckUI(nearest, true);
    });

    // Keep active slide aligned on viewport resize
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        track.scrollTo({ left: slideLeft(activeIdx), behavior: 'instant' });
      }, 60);
    });

    track.addEventListener('keydown', e => {
      if ((e.target as HTMLElement)?.closest('input,button,select,textarea,a')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToSlide(activeIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToSlide(activeIdx - 1);
      }
    });

    const syncHashSlide = (instant: boolean) => {
      const hashId = location.hash.replace(/^#/, '');
      if (!hashId) {
        syncDeckUI(0, false);
        track.scrollTo({ left: 0, behavior: 'instant' });
        return;
      }
      const idx = slides.findIndex(s => s.id === hashId);
      if (idx >= 0) goToSlide(idx, instant);
    };
    syncDeckUI(0, false);
    // Defer initial hash scroll one frame so browser native anchor jump cannot override us
    requestAnimationFrame(() => syncHashSlide(true));
    window.addEventListener('hashchange', () => syncHashSlide(false));
  }

  // Lab 1: RAG Chunk & Overlap
  const sizeInput = document.getElementById('rag-size') as HTMLInputElement | null;
  const overlapInput = document.getElementById('rag-overlap') as HTMLInputElement | null;
  const sizeVal = document.getElementById('rag-size-val');
  const overlapVal = document.getElementById('rag-overlap-val');
  const ragSummary = document.getElementById('rag-summary');
  const ragChunks = document.getElementById('rag-chunks');

  function renderRag() {
    if (!sizeInput || !overlapInput || !ragSummary || !ragChunks) return;
    const size = Number(sizeInput.value);
    const maxOverlap = Math.max(0, size - 8);
    if (Number(overlapInput.value) > maxOverlap) overlapInput.value = String(maxOverlap);
    const overlap = Number(overlapInput.value);
    if (sizeVal) sizeVal.textContent = `${size} 字`;
    if (overlapVal) overlapVal.textContent = `${overlap} 字`;
    const chunks = simulateRagChunks(SAMPLE_DOC, size, overlap);
    const totalChars = chunks.reduce((sum, c) => sum + c.text.length, 0);
    const overhead = Math.round(((totalChars - SAMPLE_DOC.length) / SAMPLE_DOC.length) * 100);
    ragSummary.innerHTML = `原文 <strong>${SAMPLE_DOC.length}</strong> 字 → 生成 <strong>${chunks.length}</strong> 个分片 · 重叠冗余约 <strong>${Math.max(0, overhead)}%</strong>`;
    ragChunks.innerHTML = chunks
      .map(c => {
        const prefix = c.overlapLen > 0 ? `<mark class="rag-ov">${esc(c.text.slice(0, c.overlapLen))}</mark>` : '';
        const rest = esc(c.text.slice(c.overlapLen));
        return `<div class="rag-chunk"><header><strong>Chunk #${c.index}</strong><small>${c.start}–${c.end}（${c.text.length} 字${c.overlapLen ? ` · 含 ${c.overlapLen} 字重叠` : ''}）</small></header><p>${prefix}${rest}</p></div>`;
      })
      .join('');
  }
  sizeInput?.addEventListener('input', renderRag);
  overlapInput?.addEventListener('input', renderRag);
  renderRag();

  // Lab 2: Redis Delayed Double Delete
  const modeBtns = [...document.querySelectorAll<HTMLButtonElement>('[data-redis-mode]')];
  const statesEl = document.getElementById('redis-states');
  const timelineEl = document.getElementById('redis-timeline');
  const prevBtn = document.getElementById('redis-prev') as HTMLButtonElement | null;
  const nextBtn = document.getElementById('redis-next') as HTMLButtonElement | null;
  const resetBtn = document.getElementById('redis-reset') as HTMLButtonElement | null;

  let redisMode: 'single' | 'double' = 'double';
  let stepIdx = 0;

  function renderRedis() {
    if (!statesEl || !timelineEl) return;
    const steps = redisMode === 'double' ? REDIS_DOUBLE_STEPS : REDIS_SINGLE_STEPS;
    const current = steps[stepIdx];
    statesEl.innerHTML = `
      <div class="redis-box"><small>MySQL（持久化真值）</small><strong>${esc(current.db)}</strong></div>
      <div class="redis-box${current.stale ? ' is-stale' : ''}"><small>Redis（当前缓存）</small><strong>${esc(current.cache)}</strong></div>
      <div class="redis-box"><small>一致性状态</small><strong>${current.stale ? '存在脏读风险' : '一致 / 已收敛'}</strong></div>
    `;
    timelineEl.innerHTML = steps
      .map(
        (s, i) =>
          `<li class="${i === stepIdx ? 'is-now' : i < stepIdx ? 'is-done' : ''}"><b>${i + 1}. ${esc(s.actor)}</b><span>${esc(s.action)}</span></li>`,
      )
      .join('');
    if (prevBtn) prevBtn.disabled = stepIdx === 0;
    if (nextBtn) nextBtn.disabled = stepIdx === steps.length - 1;
  }

  for (const b of modeBtns) {
    b.addEventListener('click', () => {
      redisMode = b.dataset.redisMode === 'single' ? 'single' : 'double';
      stepIdx = 0;
      for (const btn of modeBtns) btn.setAttribute('aria-pressed', String(btn === b));
      renderRedis();
    });
  }
  prevBtn?.addEventListener('click', () => {
    if (stepIdx > 0) {
      stepIdx--;
      renderRedis();
    }
  });
  nextBtn?.addEventListener('click', () => {
    const max = (redisMode === 'double' ? REDIS_DOUBLE_STEPS : REDIS_SINGLE_STEPS).length - 1;
    if (stepIdx < max) {
      stepIdx++;
      renderRedis();
    }
  });
  resetBtn?.addEventListener('click', () => {
    stepIdx = 0;
    renderRedis();
  });
  renderRedis();

  // Lab 3: Sync vs SSE TTFT
  const tokensInput = document.getElementById('sse-tokens') as HTMLInputElement | null;
  const ttftInput = document.getElementById('sse-ttft') as HTMLInputElement | null;
  const speedInput = document.getElementById('sse-speed') as HTMLInputElement | null;
  const tokensVal = document.getElementById('sse-tokens-val');
  const ttftVal = document.getElementById('sse-ttft-val');
  const speedVal = document.getElementById('sse-speed-val');
  const compareEl = document.getElementById('sse-compare');

  function renderSse() {
    if (!tokensInput || !ttftInput || !speedInput || !compareEl) return;
    const tokens = Number(tokensInput.value);
    const ttftSec = Number(ttftInput.value) / 1000;
    const speed = Number(speedInput.value);
    const genSec = tokens / speed;
    const totalSec = ttftSec + genSec;
    const sseRatio = Math.min(100, Math.max(4, Math.round((ttftSec / totalSec) * 100)));
    const saved = Math.max(0, totalSec - ttftSec);

    if (tokensVal) tokensVal.textContent = `${tokens} 字`;
    if (ttftVal) ttftVal.textContent = `${ttftSec.toFixed(1)} s`;
    if (speedVal) speedVal.textContent = `${speed} 字/秒`;

    compareEl.innerHTML = `
      <div class="sse-row">
        <div class="sse-row-head"><strong>一次性 JSON 返回</strong><span>首屏白屏等待 ${totalSec.toFixed(1)} s</span></div>
        <div class="sse-bar"><i class="is-wait" data-bar-width="100"></i></div>
        <small>服务端生成完全部 ${tokens} 字后才一次性返回响应体。</small>
      </div>
      <div class="sse-row">
        <div class="sse-row-head"><strong>SSE 流式推送</strong><span>首字仅等 ${ttftSec.toFixed(1)} s（提前 ${saved.toFixed(1)} s 看到内容）</span></div>
        <div class="sse-bar"><i class="is-wait" data-bar-width="${sseRatio}"></i><i class="is-stream" data-bar-width="${100 - sseRatio}"></i></div>
        <small>总耗时同为 ${totalSec.toFixed(1)} s，但读者在第 ${ttftSec.toFixed(1)} 秒即可开始阅读。</small>
      </div>
    `;
    paintBars(compareEl);
  }

  tokensInput?.addEventListener('input', renderSse);
  ttftInput?.addEventListener('input', renderSse);
  speedInput?.addEventListener('input', renderSse);
  renderSse();
}
