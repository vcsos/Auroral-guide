/**
 * Build-time search index generator -> public/search-index.json
 * Scans src/content/notes/*.md and src/data/site.ts so Ctrl+K searches all 6 content domains offline-first.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const NOTES_DIR = path.join(ROOT, 'src/content/notes');
const OUT_FILE = path.join(ROOT, 'public/search-index.json');

const SHELF_TITLES = {
  java: 'Java 后端',
  ai: 'AI 应用',
  database: '数据库与缓存',
  tools: '开发工具',
};

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) throw new Error('Invalid frontmatter');
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const key = line.slice(0, idx).trim();
    const valRaw = line.slice(idx + 1).trim();
    fm[key] = valRaw.startsWith('"') ? JSON.parse(valRaw) : valRaw === 'true' ? true : valRaw === 'false' ? false : Number.isFinite(Number(valRaw)) ? Number(valRaw) : valRaw;
  }
  return { fm, body: m[2] };
}

function stripMarkdown(md) {
  return md
    .replace(/`{3,}[^\n]*\n([\s\S]*?)`{3,}/g, ' $1 ')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, ' $1 ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, ' $1 ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(lt|gt|quot|amp|apos);/g, (_, k) => ({ lt: '<', gt: '>', quot: '"', amp: '&', apos: "'" }[k]))
    .replace(/[`*_#>|~-]/g, ' ')
    .replace(/\\([.|#*+-])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

const files = fs.existsSync(NOTES_DIR)
  ? fs.readdirSync(NOTES_DIR).filter(f => f.endsWith('.md')).sort()
  : [];

const notes = [];
const featuredPairs = [];

for (const file of files) {
  const id = path.basename(file, '.md');
  const raw = fs.readFileSync(path.join(NOTES_DIR, file), 'utf8');
  const { fm, body } = parseFrontmatter(raw);

  // Split sections by top-level ## heading (ignoring ## inside code fences)
  const chapterTitles = [];
  const sections = [];
  let inFence = false;
  let fenceTicks = 0;
  let curTitle = '导读';
  let curLines = [];

  for (const line of body.split(/\r?\n/)) {
    const fenceMatch = line.match(/^(`{3,})/);
    if (fenceMatch) {
      const len = fenceMatch[1].length;
      if (!inFence) {
        inFence = true;
        fenceTicks = len;
      } else if (len >= fenceTicks) {
        inFence = false;
        fenceTicks = 0;
      }
      curLines.push(line);
      continue;
    }
    if (!inFence && line.startsWith('## ')) {
      if (curLines.some(l => l.trim()) || chapterTitles.length > 0) {
        if (chapterTitles.length > 0 || curLines.some(l => l.trim())) {
          chapterTitles.push(curTitle);
          sections.push(`${curTitle} ${stripMarkdown(curLines.join('\n'))}`.trim());
        }
      }
      curTitle = line.slice(3).trim();
      curLines = [];
    } else {
      curLines.push(line);
    }
  }
  if (curLines.some(l => l.trim()) || !chapterTitles.length) {
    chapterTitles.push(curTitle);
    sections.push(`${curTitle} ${stripMarkdown(curLines.join('\n'))}`.trim());
  }

  if (fm.featuredOrder) {
    featuredPairs.push([fm.featuredOrder, id]);
  }

  notes.push({
    id,
    dir: fm.dir,
    category: SHELF_TITLES[fm.dir] || fm.dir,
    title: fm.title,
    shortTitle: fm.shortTitle,
    rawTitle: fm.rawTitle || fm.title,
    featuredTitle: fm.featuredTitle || '',
    intro: fm.intro,
    date: fm.date,
    author: fm.author || 'Aurora',
    chapterTitles,
    sections,
  });
}

featuredPairs.sort((a, b) => a[0] - b[0]);

// Dynamic import of TypeScript site data stripped or parsed via lightweight regex/ts loader
// Read site.ts cleanly via Node 24 native TypeScript stripping!
const siteMod = await import('../src/data/site.ts');

const payload = {
  featuredIds: featuredPairs.map(([, id]) => id),
  notes,
  projects: siteMod.PROJECTS.map(p => ({
    id: p.id,
    title: p.title,
    type: p.type,
    intro: p.intro,
    stack: p.stack,
    detail: p.detail,
  })),
  repos: siteMod.SOURCE_NOTES,
  devlogs: siteMod.DEVLOGS.map(d => ({
    date: d.date,
    tag: d.tag,
    source: d.source,
    title: d.title,
    issue: d.issue,
    fix: d.fix,
  })),
  picks: siteMod.PICKS_DATA.map(p => ({
    id: p.id,
    name: p.name,
    subtitle: p.subtitle,
    category: p.category,
    year: p.year,
    summary: p.summary,
    href: p.shareHref || '/picks',
  })),
  goals: {
    year: siteMod.GOALS_DATA.year,
    items: siteMod.GOALS_DATA.items.map(g => ({
      tag: g.tag,
      status: g.status,
      title: g.title,
      detail: g.detail,
    })),
  },
};

fs.writeFileSync(OUT_FILE, JSON.stringify(payload), 'utf8');
console.log(`Built search-index.json: ${notes.length} notes (${ (fs.statSync(OUT_FILE).size / 1024).toFixed(1) } KB)`);
