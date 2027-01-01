import { createHash } from 'node:crypto';
import { visit } from 'unist-util-visit';
import {
  DEVLOGS,
  PICKS_DATA,
  PROJECTS,
  SERIES,
  SOURCE_NOTES,
  TRACKS,
  type DevlogItem,
  type PickItem,
  type ProjectItem,
  type SeriesItem,
  type TrackItem,
} from '../data/site.ts';
import { parseMarkdown } from './chapters.ts';
import { buildSeriesGroups, seriesHref } from './series-tags.ts';

export interface KnowledgeSiteData {
  TRACKS: TrackItem[];
  PROJECTS: Array<Pick<ProjectItem, 'id' | 'title' | 'type' | 'posts'>>;
  SOURCE_NOTES: [string, string, string, string][];
  DEVLOGS: Array<Pick<DevlogItem, 'date' | 'tag' | 'title'> & { link?: string; related?: string[] }>;
  PICKS_DATA: PickItem[];
  SERIES?: SeriesItem[];
}

export interface PublishableNote {
  id: string;
  body?: string;
  data?: {
    title?: string;
    shortTitle?: string;
    date?: string;
    dir?: 'java' | 'ai' | 'database' | 'tools';
    intro?: string;
    tags?: string[];
    series?: string;
    seriesOrder?: number;
    difficulty?: 'beginner' | 'intermediate' | 'advanced';
  };
}

export interface SeriesRelation {
  id: string;
  title: string;
  position: number;
  total: number;
  href: string;
}

export interface TrackRelation {
  id: TrackItem['id'];
  title: string;
  goal: string;
  kind: 'main' | 'optional';
  position?: number;
  total?: number;
  href: string;
}

export interface ProjectRelation {
  id: ProjectItem['id'];
  title: string;
  type: string;
  href: string;
}

export interface RepoRelation {
  repo: string;
  name: string;
  description: string;
}

export interface DevlogRelation {
  id: string;
  date: string;
  tag: string;
  title: string;
  href: string;
}

export interface PickRelation {
  id: string;
  name: string;
  subtitle: string;
  href: string;
}

export interface NoteKnowledge<T extends PublishableNote = PublishableNote> {
  backlinks: T[];
  tracks: TrackRelation[];
  series?: SeriesRelation;
  projects: ProjectRelation[];
  repos: RepoRelation[];
  devlogs: DevlogRelation[];
  picks: PickRelation[];
}

const DEFAULT_SITE: KnowledgeSiteData = {
  TRACKS,
  PROJECTS,
  SOURCE_NOTES,
  DEVLOGS,
  PICKS_DATA,
  SERIES,
};

/** Generate stable, unique anchor IDs for devlog entries independent of array index. */
export function devlogAnchors(items: Array<{ date: string; title: string }> = DEVLOGS): string[] {
  const seen = new Set<string>();
  return items.map(item => {
    const hash = createHash('sha256')
      .update(`${item.date}\0${item.title}`)
      .digest('hex')
      .slice(0, 8);
    const base = `log-${item.date}-${hash}`;
    let id = base;
    let seq = 2;
    while (seen.has(id)) id = `${base}-${seq++}`;
    seen.add(id);
    return id;
  });
}

/** Resolve an internal link to a note ID, ignoring external links, hashes, queries and trailing slashes. */
export function resolveNoteLinkId(rawUrl: string, currentPage = '/notes/'): string | null {
  const href = String(rawUrl ?? '').trim();
  if (!href || href.startsWith('#')) return null;
  if (/^[a-z]:[\\/]/i.test(href) || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href)) return null;

  let pathname: string;
  try {
    const page = currentPage.startsWith('/') ? currentPage : '/' + currentPage;
    const url = new URL(href, 'https://local.invalid' + page);
    if (url.origin !== 'https://local.invalid') return null;
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }

  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const match = /^\/notes\/([^/]+)$/.exec(clean);
  if (!match || match[1] === 'category') return null;
  return match[1];
}

/**
 * Extract distinct target note IDs referenced by real Markdown links (inline or used reference links).
 * Ignores code fences, inline code, images, external URLs, unused definitions and self-references.
 */
export function extractNoteReferences(body: string, sourceId = ''): string[] {
  if (!body) return [];
  const tree = parseMarkdown(body);
  const definitions = new Map<string, string>();
  visit(tree, 'definition', node => {
    if (!definitions.has(node.identifier)) definitions.set(node.identifier, node.url);
  });

  const currentPage = sourceId ? `/notes/${sourceId}/` : '/notes/';
  const targets: string[] = [];
  const seen = new Set<string>();

  visit(tree, node => {
    let url: string | undefined;
    if (node.type === 'link') {
      url = node.url;
    } else if (node.type === 'linkReference') {
      url = definitions.get(node.identifier);
    } else {
      return;
    }
    if (!url) return;
    const targetId = resolveNoteLinkId(url, currentPage);
    if (!targetId || targetId === sourceId || seen.has(targetId)) return;
    seen.add(targetId);
    targets.push(targetId);
  });

  return targets;
}

export function emptyKnowledge<T extends PublishableNote = PublishableNote>(): NoteKnowledge<T> {
  return {
    backlinks: [],
    tracks: [],
    projects: [],
    repos: [],
    devlogs: [],
    picks: [],
  };
}

export function hasKnowledge<T extends PublishableNote>(knowledge: NoteKnowledge<T>): boolean {
  return (
    knowledge.backlinks.length > 0 ||
    knowledge.tracks.length > 0 ||
    Boolean(knowledge.series) ||
    knowledge.projects.length > 0 ||
    knowledge.repos.length > 0 ||
    knowledge.devlogs.length > 0 ||
    knowledge.picks.length > 0
  );
}

/**
 * Build the complete knowledge graph once for all published notes.
 * Draft notes must NOT be passed in `publishedNotes`, ensuring strict draft isolation.
 */
export function buildKnowledgeGraph<T extends PublishableNote>(
  publishedNotes: T[],
  site: KnowledgeSiteData = DEFAULT_SITE,
): Map<string, NoteKnowledge<T>> {
  const publishedById = new Map<string, T>();
  const graph = new Map<string, NoteKnowledge<T>>();

  for (const note of publishedNotes) {
    publishedById.set(note.id, note);
    graph.set(note.id, emptyKnowledge<T>());
  }

  // 1. Backlinks from published Markdown bodies (preserve publishedNotes order, dedupe by source ID)
  for (const source of publishedNotes) {
    const targets = extractNoteReferences(source.body || '', source.id);
    for (const targetId of targets) {
      const entry = graph.get(targetId);
      if (!entry) continue;
      if (!entry.backlinks.some(n => n.id === source.id)) {
        entry.backlinks.push(source);
      }
    }
  }

  // 2. Learning tracks (filter unpublished IDs first, matching paths.astro)
  for (const track of site.TRACKS || []) {
    const pubMain = (track.ids || []).filter(id => publishedById.has(id));
    const pubMainSet = new Set(pubMain);
    const pubOpt = (track.optional || []).filter(id => publishedById.has(id) && !pubMainSet.has(id));

    pubMain.forEach((id, index) => {
      const entry = graph.get(id);
      if (!entry || entry.tracks.some(t => t.id === track.id)) return;
      entry.tracks.push({
        id: track.id,
        title: track.title,
        goal: track.goal,
        kind: 'main',
        position: index + 1,
        total: pubMain.length,
        href: `/paths#${track.id}`,
      });
    });

    for (const id of pubOpt) {
      const entry = graph.get(id);
      if (!entry || entry.tracks.some(t => t.id === track.id)) continue;
      entry.tracks.push({
        id: track.id,
        title: track.title,
        goal: track.goal,
        kind: 'optional',
        href: `/paths#${track.id}`,
      });
    }
  }

  // 3. Projects (dedupe by project ID)
  for (const project of site.PROJECTS || []) {
    for (const id of project.posts || []) {
      const entry = graph.get(id);
      if (!entry || entry.projects.some(p => p.id === project.id)) continue;
      entry.projects.push({
        id: project.id,
        title: project.title,
        type: project.type,
        href: `/projects/${project.id}`,
      });
    }
  }

  // 4. Open-source repositories (dedupe by repo name)
  for (const [repo, name, description, noteId] of site.SOURCE_NOTES || []) {
    const entry = graph.get(noteId);
    if (!entry || entry.repos.some(r => r.repo === repo)) continue;
    entry.repos.push({ repo, name, description });
  }

  // 5. Devlogs (keep each distinct devlog entry even when multiple point to the same note)
  const devlogs = site.DEVLOGS || [];
  const anchors = devlogAnchors(devlogs);
  devlogs.forEach((item, index) => {
    const targets = new Set<string>();
    const fromLink = item.link ? resolveNoteLinkId(item.link, '/devlog/') : null;
    if (fromLink) targets.add(fromLink);
    for (const relId of item.related || []) targets.add(relId);
    const id = anchors[index];
    for (const targetId of targets) {
      const entry = graph.get(targetId);
      if (!entry || entry.devlogs.some(d => d.id === id)) continue;
      entry.devlogs.push({
        id,
        date: item.date,
        tag: item.tag,
        title: item.title,
        href: `/devlog#${id}`,
      });
    }
  });

  // 6. Picks guides (only items with standalone guide pages; dedupe by pick ID)
  for (const pick of site.PICKS_DATA || []) {
    if (!pick.guide) continue;
    for (const id of pick.guide.related || []) {
      const entry = graph.get(id);
      if (!entry || entry.picks.some(p => p.id === pick.id)) continue;
      entry.picks.push({
        id: pick.id,
        name: pick.name,
        subtitle: pick.subtitle,
        href: `/picks/${pick.id}`,
      });
    }
  }

  // 7. Series membership (only published notes)
  const notesWithData = publishedNotes.filter((n): n is T & { data: NonNullable<PublishableNote['data']> } => Boolean(n.data?.series));
  const seriesGroups = buildSeriesGroups(
    notesWithData.map(n => ({
      id: n.id,
      data: {
        title: n.data.title || n.id,
        shortTitle: n.data.shortTitle || n.id,
        date: n.data.date || '1970-01-01',
        dir: n.data.dir || 'tools',
        intro: n.data.intro || '',
        tags: n.data.tags || [],
        series: n.data.series,
        seriesOrder: n.data.seriesOrder,
        difficulty: n.data.difficulty,
      },
    })),
    site.SERIES ?? SERIES,
  );
  for (const group of seriesGroups) {
    group.notes.forEach((n, index) => {
      const entry = graph.get(n.id);
      if (!entry) return;
      entry.series = {
        id: group.meta.id,
        title: group.meta.title,
        position: index + 1,
        total: group.notes.length,
        href: seriesHref(group.meta.id),
      };
    });
  }

  return graph;
}
