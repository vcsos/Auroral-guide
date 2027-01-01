import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { articleImages, imagePrefix } from '../../src/utils/note-images.ts';
import { readImageIndex } from './collection.mjs';
import { searchPayload, writeSearchIndex } from './search.mjs';

// Legacy articles use public/assets/articles. Hide private-only copies without moving originals.
export function privateImages({ drafts, notes }) {
  const blocked = new Set();
  for (const note of drafts) {
    for (const url of articleImages(note.body)) {
      if (!url.startsWith(imagePrefix)) blocked.add(decodeURIComponent(url));
    }
  }
  if (blocked.size) {
    for (const note of notes) {
      for (const url of articleImages(note.body)) blocked.delete(decodeURIComponent(url));
    }
  }
  return blocked;
}

export function excludePrivateCopies(out, index, root = process.cwd()) {
  const blocked = privateImages(index);
  if (!blocked.size) return;
  const dir = fs.realpathSync(out);
  const source = fs.realpathSync(path.resolve(root, 'public'));
  // Iterate actual output files, never use paths supplied by articles as deletion targets.
  const articles = path.join(dir, 'assets/articles');
  if (!fs.existsSync(articles)) return;
  if (dir === source || fs.realpathSync(articles) !== articles) throw new Error('Unsafe output directory');
  for (const entry of fs.readdirSync(articles, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const copy = path.join(entry.parentPath, entry.name);
    const rel = path.relative(articles, copy);
    if (!blocked.has('/assets/articles/' + rel.replaceAll('\\', '/'))) continue;
    const original = path.join(source, 'assets/articles', rel);
    if (!copy.startsWith(articles + path.sep) || fs.realpathSync(copy) !== copy || !fs.existsSync(original)) continue;
    if (fs.realpathSync(original) === copy) throw new Error('Refusing to remove source image');
    if (fs.readFileSync(copy).equals(fs.readFileSync(original))) fs.unlinkSync(copy);
  }
}

export function publication() {
  let base = '/';
  return {
    name: 'aurora-publication',
    hooks: {
      'astro:config:done': ({ config }) => { base = config.base; },
      'astro:build:start': () => { writeSearchIndex(); },
      'astro:build:done': async ({ dir }) => {
        const outDir = fileURLToPath(dir);
        excludePrivateCopies(outDir, readImageIndex());
        const { runAudit } = await import('./audit/index.mjs');
        const result = await runAudit({
          outDir,
          base,
          checkSource: true,
          checkIndex: true,
          checkDist: true,
        });
        if (!result.ok) {
          for (const issue of result.issues) console.error(issue.message);
          throw new Error(`发布前自动检查未通过（共 ${result.issues.length} 处问题）`);
        }
      },
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const pathname = req.url?.split('?')[0] || '';
          if (pathname.endsWith('/search-index.json')) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(JSON.stringify(searchPayload()));
            return;
          }
          if (process.env.AURORA_DRAFTS !== '1' && pathname.includes('/assets/articles/') &&
              !pathname.includes(imagePrefix)) {
            let url;
            try { url = decodeURIComponent(pathname.slice(pathname.indexOf('/assets/articles/'))); }
            catch { res.writeHead(400).end(); return; }
            if (privateImages(readImageIndex()).has(url)) {
              res.writeHead(404).end();
              return;
            }
          }
          next();
        });
      },
    },
  };
}
