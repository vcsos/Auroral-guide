export const FEEDBACK_TYPES = [
  '事实或代码错误',
  '错别字或排版问题',
  '补充更好的解释',
  '链接或配图异常',
] as const;

export type FeedbackType = (typeof FEEDBACK_TYPES)[number];

export interface FeedbackDraftInput {
  title: string;
  noteId: string;
  chapterTitle?: string;
  chapterId?: string;
  pageUrl: string;
  type: string;
  detail?: string;
}

export function normalizeRepoSlug(repo?: string): string {
  const clean = (repo || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
  return /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(clean) ? clean : '';
}

export function buildFeedbackAnchorUrl(pageUrl: string, chapterId?: string): string {
  const base = (pageUrl || '').split('#')[0];
  return chapterId ? `${base}#${chapterId}` : base;
}

export function buildFeedbackDraft(input: FeedbackDraftInput): { subject: string; body: string; locationUrl: string } {
  const locationUrl = buildFeedbackAnchorUrl(input.pageUrl, input.chapterId);
  const subject = `[文章纠错] ${input.title}${input.chapterTitle ? ` - ${input.chapterTitle}` : ''}`;
  const detail = (input.detail || '').trim() || '（请在此补充具体位置、问题描述或建议修改内容）';
  const lines = [
    `文章标题：${input.title}`,
    `文章标识：${input.noteId}`,
    `所在章节：${input.chapterTitle || '全文'}`,
    `页面地址：${locationUrl}`,
    `反馈类型：${input.type || FEEDBACK_TYPES[0]}`,
    '',
    '问题说明 / 建议修改：',
    detail,
  ];
  return { subject, body: lines.join('\n'), locationUrl };
}

export function buildGitHubIssueUrl(repo: string | undefined, subject: string, body: string): string {
  const slug = normalizeRepoSlug(repo);
  if (!slug) return '';
  return `https://github.com/${slug}/issues/new?title=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildMailtoUrl(email: string, subject: string, body: string): string {
  const cleanEmail = (email || '').trim();
  if (!cleanEmail) return '';
  return `mailto:${cleanEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
