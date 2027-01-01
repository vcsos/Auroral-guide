import { ic } from '../utils/icons';
import { withBase } from '../utils/paths';
import { notify, showModalDialog } from './storage';

const SETUP_CMD = 'sudo bash setup-goaccess.sh --enable-web --user aurora --run-now';
let activeBlobUrl = '';

function encodeBasicAuth(user: string, password: string): string {
  const bytes = new TextEncoder().encode(`${user}:${password}`);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return `Basic ${btoa(binary)}`;
}

function looksLikeGoAccessReport(html: string): boolean {
  return /goaccess/i.test(html) || /id=["']?goaccess/i.test(html) || /Aurora\s*·\s*站点访问统计/.test(html);
}

export function openAnalyticsDialog(): void {
  const dialog = document.querySelector<HTMLDialogElement>('dialog#site-dialog');
  if (!dialog) return;

  const base = document.body.dataset.base || '/';
  const reportEndpoint = withBase('/_analytics/report.html', base);

  dialog.className = 'analytics-dialog';
  dialog.innerHTML = `<div class="modal analytics-modal">
    <div class="analytics-head">
      <div class="analytics-head-copy">
        <h2 id="modal-title">${ic('chart', 19)}<span>站点访问统计</span></h2>
        <p class="analytics-note">由云服务器 GoAccess 零前端脚本定时生成，需通过服务端验证后查看图表报表。</p>
      </div>
      <button type="button" data-do="close" title="关闭" aria-label="关闭">${ic('close', 20)}</button>
    </div>

    <form class="analytics-form" id="analytics-form" autocomplete="off">
      <div class="analytics-field">
        <label class="analytics-label" for="an-user">管理员账号</label>
        <input id="an-user" name="username" type="text" value="aurora" autocomplete="username" required />
      </div>
      <div class="analytics-field">
        <label class="analytics-label" for="an-pass">访问密码</label>
        <input id="an-pass" name="password" type="password" placeholder="请输入服务器配置的统计访问密码" autocomplete="current-password" required />
      </div>

      <div class="analytics-status" id="an-status" role="status" aria-live="polite" hidden></div>

      <div class="analytics-hint" id="an-local-hint" hidden>
        <p><strong>当前环境未启用线上统计接口</strong>（本地开发无 Nginx 访问日志，或云服务器尚未开启网页入口）。在 ECS 上以 <code>root</code> 运行一次即可生效：</p>
        <div class="analytics-cmd">
          <code>${SETUP_CMD}</code>
          <button type="button" class="study-op" data-copy-setup>复制命令</button>
        </div>
      </div>

      <div class="analytics-ready" id="an-ready" hidden>
        <p>验证通过！若浏览器拦截了自动弹出窗口，请点击下方按钮打开完整统计图表：</p>
        <a class="analytics-open-link" id="an-open-link" target="_blank" rel="noopener noreferrer">${ic('arrow', 15)}<span>打开 GoAccess 统计报表</span></a>
      </div>

      <div class="analytics-actions">
        <button class="analytics-btn-primary" id="an-submit" type="submit">${ic('lock', 15)}<span>验证并查看报表</span></button>
        <button class="analytics-btn-cancel" type="button" data-do="close">关闭</button>
      </div>
    </form>
  </div>`;

  showModalDialog(dialog);

  const form = dialog.querySelector<HTMLFormElement>('#analytics-form')!;
  const userInput = dialog.querySelector<HTMLInputElement>('#an-user')!;
  const passInput = dialog.querySelector<HTMLInputElement>('#an-pass')!;
  const submitBtn = dialog.querySelector<HTMLButtonElement>('#an-submit')!;
  const statusEl = dialog.querySelector<HTMLElement>('#an-status')!;
  const localHint = dialog.querySelector<HTMLElement>('#an-local-hint')!;
  const readyBox = dialog.querySelector<HTMLElement>('#an-ready')!;
  const openLink = dialog.querySelector<HTMLAnchorElement>('#an-open-link')!;
  const copySetupBtn = dialog.querySelector<HTMLButtonElement>('[data-copy-setup]')!;

  const setStatus = (msg: string, tone: 'error' | 'info' | 'ok' = 'info') => {
    statusEl.textContent = msg;
    statusEl.dataset.tone = tone;
    statusEl.hidden = !msg;
  };

  copySetupBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(SETUP_CMD);
      notify('已复制服务器配置命令');
    } catch {
      notify('请手动复制上方配置命令');
    }
  };

  passInput.focus();

  form.onsubmit = async e => {
    e.preventDefault();
    const user = userInput.value.trim();
    const password = passInput.value;
    if (!user || !password) {
      setStatus('请填写完整的管理员账号与访问密码。', 'error');
      return;
    }

    localHint.hidden = true;
    readyBox.hidden = true;
    setStatus('正在向服务器验证口令…', 'info');
    submitBtn.disabled = true;

    try {
      const resp = await fetch(reportEndpoint, {
        method: 'GET',
        headers: { Authorization: encodeBasicAuth(user, password) },
        cache: 'no-store',
        credentials: 'include',
      });

      if (resp.status === 401 || resp.status === 403) {
        passInput.value = '';
        passInput.focus();
        setStatus('账号或密码错误，请重新输入（连续输错将触发服务器限流保护）。', 'error');
        return;
      }

      if (resp.status === 429) {
        setStatus('验证尝试过于频繁，已触发 Nginx 限流保护，请稍后再试。', 'error');
        return;
      }

      if (!resp.ok) {
        setStatus('', 'info');
        localHint.hidden = false;
        return;
      }

      const html = await resp.text();
      if (!looksLikeGoAccessReport(html)) {
        setStatus('', 'info');
        localHint.hidden = false;
        return;
      }

      if (activeBlobUrl) URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
      openLink.href = activeBlobUrl;
      passInput.value = '';

      const opened = window.open(activeBlobUrl, '_blank', 'noopener,noreferrer');
      if (opened) {
        dialog.close();
        notify('验证通过，已在新标签页打开 GoAccess 访问报表');
      } else {
        setStatus('验证通过，但浏览器拦截了自动弹窗。', 'ok');
        readyBox.hidden = false;
      }
    } catch {
      setStatus('无法连接到服务器验证接口，请检查网络或稍后再试。', 'error');
    } finally {
      submitBtn.disabled = false;
    }
  };
}
