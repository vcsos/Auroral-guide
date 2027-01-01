import fs from 'node:fs';
import path from 'node:path';
import * as siteMod from '../../src/data/site.ts';
import { GLOSSARY_TERMS } from '../../src/data/glossary.ts';
import { chaptersOf } from '../../src/utils/chapters.ts';
import {
  CHEATSHEETS_DIR,
  DEVLOGS_DIR,
  GLOSSARY_DIR,
  OPENSOURCE_DIR,
  PAGES_DIR,
  PICKS_DIR,
  PROJECTS_DIR,
  readCheatsheetIndex,
  readDevlogIndex,
  readGlossaryIndex,
  readNoteIndex,
  readOpensourceIndex,
  readPageIndex,
  readPickIndex,
  readProjectIndex,
} from './collection.mjs';

export function searchPayload(index = readNoteIndex(), site = siteMod, root = site === siteMod ? process.cwd() : null) {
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

  const hasProjectsDir = Boolean(root && fs.existsSync(path.resolve(root, PROJECTS_DIR)));
  const projects = hasProjectsDir
    ? readProjectIndex(root).items.map(p => ({
        id: p.id,
        title: p.data.title,
        type: p.data.type,
        intro: p.data.intro,
        stack: p.data.stack,
        detail: p.data.detail,
      }))
    : (site.PROJECTS || []).map(p => ({
        id: p.id,
        title: p.title,
        type: p.type,
        intro: p.intro,
        stack: p.stack,
        detail: p.detail,
      }));

  const hasDevlogsDir = Boolean(root && fs.existsSync(path.resolve(root, DEVLOGS_DIR)));
  const devlogs = hasDevlogsDir
    ? readDevlogIndex(root).items.map(d => ({
        id: d.id,
        date: d.data.date,
        tag: d.data.tag,
        source: d.data.source,
        title: d.data.title,
        issue: d.data.issue,
        fix: d.data.fix,
        tags: d.data.tags || [],
      }))
    : (site.DEVLOGS || []).map(d => ({
        date: d.date,
        tag: d.tag,
        source: d.source,
        title: d.title,
        issue: d.issue,
        fix: d.fix,
      }));

  const hasCheatsheetsDir = Boolean(root && fs.existsSync(path.resolve(root, CHEATSHEETS_DIR)));
  const cheatsheets = hasCheatsheetsDir
    ? readCheatsheetIndex(root).items.map(c => ({
        id: c.id,
        dir: c.data.dir,
        category: site.shelfById(c.data.dir)?.title || c.data.dir,
        title: c.data.title,
        shortTitle: c.data.shortTitle,
        summary: c.data.intro,
        tags: c.data.tags || [],
      }))
    : [];

  const hasGlossaryDir = Boolean(root && fs.existsSync(path.resolve(root, GLOSSARY_DIR)));
  const hasGlossaryFallback = Boolean(root && fs.existsSync(path.resolve(root, 'src/data/glossary.ts')));
  const glossary = hasGlossaryDir
    ? readGlossaryIndex(root).items.map(g => ({
        id: g.id,
        term: g.data.term,
        fullName: g.data.fullName || '',
        category: site.shelfById(g.data.category)?.title || g.data.category,
        summary: g.data.summary,
        intuition: g.data.intuition,
      }))
    : hasGlossaryFallback
      ? GLOSSARY_TERMS.map(g => ({
          id: g.id,
          term: g.term,
          fullName: g.fullName || '',
          category: site.shelfById(g.category)?.title || g.category,
          summary: g.summary,
          intuition: g.intuition,
        }))
      : [];

  const hasOpensourceDir = Boolean(root && fs.existsSync(path.resolve(root, OPENSOURCE_DIR)));
  const repos = hasOpensourceDir
    ? readOpensourceIndex(root).items.map(r => [
        r.data.repo,
        r.data.name,
        r.data.description,
        r.data.noteId && byId.has(r.data.noteId) ? r.data.noteId : '',
      ])
    : site.SOURCE_NOTES.map(([repo, name, description, id]) => [repo, name, description, byId.has(id) ? id : '']);

  const hasPicksDir = Boolean(root && fs.existsSync(path.resolve(root, PICKS_DIR)));
  const picks = hasPicksDir
    ? readPickIndex(root).items.map(p => {
        const rawHref = p.data.shareHref || ((p.data.guide || p.data.hasGuide) ? `/picks/${p.id}` : '');
        return {
          id: p.id,
          name: p.data.name,
          subtitle: p.data.subtitle,
          category: p.data.category,
          year: p.data.year,
          summary: p.data.summary,
          href: rawHref && (rawHref.startsWith('/notes/') ? canLink(rawHref) : true) ? rawHref : '/picks',
        };
      })
    : site.PICKS_DATA.map(p => ({
        id: p.id,
        name: p.name,
        subtitle: p.subtitle,
        category: p.category,
        year: p.year,
        summary: p.summary,
        href: p.shareHref && canLink(p.shareHref) ? p.shareHref : '/picks',
      }));

  const hasPagesDir = Boolean(root && fs.existsSync(path.resolve(root, PAGES_DIR)));
  const goalsPage = hasPagesDir ? readPageIndex(root).byId.get('goals') : undefined;
  const goals = goalsPage?.data.year && goalsPage?.data.items
    ? {
        year: goalsPage.data.year,
        items: goalsPage.data.items.map(g => ({
          tag: g.tag,
          status: g.status,
          title: g.title,
          detail: g.detail,
        })),
      }
    : {
        year: site.GOALS_DATA.year,
        items: site.GOALS_DATA.items.map(g => ({
          tag: g.tag,
          status: g.status,
          title: g.title,
          detail: g.detail,
        })),
      };

  return {
    featuredIds: featured.map(n => n.id),
    notes,
    projects,
    repos,
    devlogs,
    cheatsheets,
    glossary,
    picks,
    goals,
  };
}

export function writeSearchIndex(root = process.cwd()) {
  const payload = searchPayload(readNoteIndex(root), siteMod, root);
  const file = path.join(root, 'public/search-index.json');
  const text = JSON.stringify(payload);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text);
  return payload.notes.length;
}
