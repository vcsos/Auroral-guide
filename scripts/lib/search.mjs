import fs from 'node:fs';
import path from 'node:path';
import * as siteMod from '../../src/data/site.ts';
import { chaptersOf } from '../../src/utils/chapters.ts';
import { readNoteIndex } from './collection.mjs';

export function searchPayload(index = readNoteIndex(), site = siteMod) {
  const { featured, byId, canLink } = index;
  const seriesMap = new Map((site.SERIES || []).map(s => [s.id, s]));
  const notes = index.notes.map(({ id, data, body }) => ({
    id,
    dir: data.dir,
    category: site.shelfById(data.dir).title,
    title: data.title,
    shortTitle: data.shortTitle,
    rawTitle: data.rawTitle,
    featuredTitle: data.featuredTitle || '',
    intro: data.intro,
    date: data.date,
    author: data.author,
    tags: data.tags || [],
    series: data.series || '',
    seriesTitle: data.series ? seriesMap.get(data.series)?.title || '' : '',
    difficulty: data.difficulty || '',
    ...chaptersOf(body, id),
  }));
  return {
    featuredIds: featured.map(n => n.id),
    notes,
    projects: site.PROJECTS.map(p => ({
      id: p.id,
      title: p.title,
      type: p.type,
      intro: p.intro,
      stack: p.stack,
      detail: p.detail,
    })),
    repos: site.SOURCE_NOTES.map(([repo, name, description, id]) => [repo, name, description, byId.has(id) ? id : '']),
    devlogs: site.DEVLOGS.map(d => ({
      date: d.date,
      tag: d.tag,
      source: d.source,
      title: d.title,
      issue: d.issue,
      fix: d.fix,
    })),
    picks: site.PICKS_DATA.map(p => ({
      id: p.id,
      name: p.name,
      subtitle: p.subtitle,
      category: p.category,
      year: p.year,
      summary: p.summary,
      href: p.shareHref && canLink(p.shareHref) ? p.shareHref : '/picks',
    })),
    goals: {
      year: site.GOALS_DATA.year,
      items: site.GOALS_DATA.items.map(g => ({
        tag: g.tag,
        status: g.status,
        title: g.title,
        detail: g.detail,
      })),
    },
  };
}

export function writeSearchIndex(root = process.cwd()) {
  const payload = searchPayload(readNoteIndex(root));
  const file = path.join(root, 'public/search-index.json');
  const text = JSON.stringify(payload);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
  return payload.notes.length;
}
