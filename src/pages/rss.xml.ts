import type { APIRoute } from 'astro';
import { getDevlogIndex, getNoteIndex } from '../utils/catalog';
import { shelfById } from '../data/site';
import { withBase } from '../utils/paths';

function xmlEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function rfc822Date(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00+08:00`);
  return Number.isFinite(d.getTime()) ? d.toUTCString() : new Date().toUTCString();
}

export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL('https://aauroral.cn');
  const [{ notes }, { items: devlogs }] = await Promise.all([getNoteIndex(), getDevlogIndex()]);

  const feedItems = [
    ...notes.map(n => ({
      title: n.data.title,
      link: new URL(withBase(`/notes/${n.id}/`), origin).href,
      date: n.data.date,
      description: n.data.intro,
      category: shelfById(n.data.dir)?.title || n.data.dir,
    })),
    ...devlogs.map(d => ({
      title: `[短记] ${d.data.title}`,
      link: new URL(withBase(`/devlog/${d.id}/`), origin).href,
      date: d.data.date,
      description: [d.data.issue, d.data.fix].filter(Boolean).join(' '),
      category: d.data.tag,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date) || a.link.localeCompare(b.link));

  const homeUrl = new URL(withBase('/'), origin).href;
  const selfUrl = new URL(withBase('/rss.xml'), origin).href;
  const lastBuild = feedItems[0] ? rfc822Date(feedItems[0].date) : new Date().toUTCString();

  const itemsXml = feedItems
    .map(
      item =>
        `    <item>\n` +
        `      <title>${xmlEscape(item.title)}</title>\n` +
        `      <link>${xmlEscape(item.link)}</link>\n` +
        `      <guid isPermaLink="true">${xmlEscape(item.link)}</guid>\n` +
        `      <pubDate>${rfc822Date(item.date)}</pubDate>\n` +
        `      <category>${xmlEscape(item.category)}</category>\n` +
        `      <description>${xmlEscape(item.description)}</description>\n` +
        `    </item>`,
    )
    .join('\n');

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n' +
    '  <channel>\n' +
    '    <title>Aurora · 生存与认知</title>\n' +
    `    <link>${xmlEscape(homeUrl)}</link>\n` +
    `    <atom:link href="${xmlEscape(selfUrl)}" rel="self" type="application/rss+xml" />\n` +
    '    <description>Java 后端、AI 应用（RAG / Agent）、数据库与缓存及实战项目手记。</description>\n' +
    '    <language>zh-CN</language>\n' +
    `    <lastBuildDate>${lastBuild}</lastBuildDate>\n` +
    itemsXml +
    '\n  </channel>\n' +
    '</rss>\n';

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
