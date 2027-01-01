import type { APIRoute } from 'astro';
import { withBase } from '../utils/paths';

const BLOCKED_BOTS = [
  'GPTBot',
  'ChatGPT-User',
  'CCBot',
  'ClaudeBot',
  'anthropic-ai',
  'Bytespider',
  'PetalBot',
  'Amazonbot',
  'PerplexityBot',
  'AhrefsBot',
  'SemrushBot',
  'MJ12bot',
  'DotBot',
  'BLEXBot',
  'DataForSeoBot',
];

export const GET: APIRoute = ({ site }) => {
  const origin = site ?? new URL('https://aauroral.cn');
  const sitemapUrl = new URL(withBase('/sitemap.xml'), origin).href;
  const studyPath = withBase('/study/');
  const searchJsonPath = withBase('/search-index.json');

  const botRules = BLOCKED_BOTS.map(bot => `User-agent: ${bot}\nDisallow: /`).join('\n\n');
  const body =
    `# Aurora · 生存与认知 — 爬虫访问策略\n` +
    `# 欢迎常规搜索引擎索引公开技术文章；禁止 AI 批量训练爬虫与高频商业 SEO 采集器\n\n` +
    `${botRules}\n\n` +
    `User-agent: *\n` +
    `Allow: /\n` +
    `Disallow: ${studyPath}\n` +
    `Disallow: ${searchJsonPath}\n\n` +
    `Sitemap: ${sitemapUrl}\n`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
