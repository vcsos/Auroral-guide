import type { APIRoute } from 'astro';
import {
  getCheatsheetIndex,
  getDevlogIndex,
  getNoteIndex,
  getPickIndex,
  getProjectIndex,
} from '../utils/catalog';
import { SHELVES, SERIES } from '../data/site';
import { buildSeriesGroups, buildTagGroups } from '../utils/series-tags';
import { withBase } from '../utils/paths';

function xmlEscape(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL('https://aauroral.cn');
  const [
    { notes },
    { items: devlogs },
    { items: projects },
    { items: cheatsheets },
    { items: picks },
  ] = await Promise.all([
    getNoteIndex(),
    getDevlogIndex(),
    getProjectIndex(),
    getCheatsheetIndex(),
    getPickIndex(),
  ]);

  const entries: { path: string; lastmod?: string }[] = [
    { path: '/' },
    { path: '/notes' },
    { path: '/paths' },
    { path: '/series' },
    { path: '/tags' },
    { path: '/cheatsheets' },
    { path: '/glossary' },
    { path: '/projects' },
    { path: '/opensource' },
    { path: '/devlog' },
    { path: '/labs' },
    { path: '/picks' },
    { path: '/about' },
    { path: '/now' },
    { path: '/goals' },
    { path: '/changelog' },
    { path: '/study' },
  ];

  for (const s of SHELVES) entries.push({ path: `/notes/category/${s.id}` });
  for (const group of buildSeriesGroups(notes, SERIES)) entries.push({ path: `/series/${group.meta.id}` });
  for (const tg of buildTagGroups(notes)) entries.push({ path: `/tags/${encodeURIComponent(tg.tag)}` });
  for (const n of notes) entries.push({ path: `/notes/${n.id}`, lastmod: n.data.updated || n.data.date });
  for (const d of devlogs) entries.push({ path: `/devlog/${d.id}`, lastmod: d.data.date });
  for (const c of cheatsheets) entries.push({ path: `/cheatsheets/${c.id}`, lastmod: c.data.updated || c.data.date });
  for (const p of projects) entries.push({ path: `/projects/${p.id}` });
  for (const item of picks) {
    if (item.data.guide || item.data.hasGuide) entries.push({ path: `/picks/${item.id}` });
  }

  const urls = entries
    .map(entry => {
      const normalized = entry.path.endsWith('/') ? entry.path : `${entry.path}/`;
      const loc = new URL(withBase(normalized), origin).href;
      const lastmod = entry.lastmod ? `<lastmod>${xmlEscape(entry.lastmod)}</lastmod>` : '';
      return `  <url><loc>${xmlEscape(loc)}</loc>${lastmod}</url>`;
    })
    .join('\n');

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls +
    '\n</urlset>\n';

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
