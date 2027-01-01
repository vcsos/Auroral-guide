import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { sitemapConflicts } from '../scripts/lib/audit/discovery.mjs';
import { manifest, packageRelease } from '../scripts/package-release.mjs';
import { readNoteIndex } from '../scripts/lib/collection.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const built = fs.existsSync('dist/index.html');

test('sitemap excludes private pages and generic disallow paths, including under a base', () => {
  const robots = 'User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\nDisallow: /aurora/private/';
  const xml = ['notes/', 'study/', 'private/one'].map(url => '<loc>https://aauroral.cn/aurora/' + url + '</loc>').join('');
  assert.deepEqual(sitemapConflicts(robots, xml), ['/aurora/study/', '/aurora/private/one']);
  if (built) {
    const rules = read('dist/robots.txt');
    const sitemap = read('dist/sitemap.xml');
    assert.deepEqual(sitemapConflicts(rules, sitemap), []);
    assert.match(read('dist/study/index.html'), /name="robots" content="noindex, nofollow"/);
    assert.doesNotMatch(rules, /Disallow:\s*\/study/);
  }
});

test('every public note has a dedicated PNG and matching social and Article URLs', { skip: !built }, () => {
  const { notes } = readNoteIndex();
  const covers = fs.readdirSync('dist/og/notes').sort();
  assert.deepEqual(covers, notes.map(n => n.id + '.png').sort());
  for (const name of ['default', ...notes.map(n => 'notes/' + n.id)]) {
    const html = read(name === 'default' ? 'dist/index.html' : 'dist/' + name + '/index.html');
    const url = 'https://aauroral.cn/og/' + name + '.png';
    const image = fs.readFileSync('dist/og/' + name + '.png');
    assert.equal(image.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1200, 630]);
    assert.ok(html.includes('property="og:image" content="' + url + '"'));
    assert.ok(html.includes('name="twitter:image" content="' + url + '"'));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    if (name !== 'default') {
      const data = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
      assert.equal(data.find(entry => entry['@type'] === 'Article').image, url);
    }
  }
});

test('serif font declarations are isolated from the initial reader stylesheets', { skip: !built }, () => {
  const html = read('dist/notes/git/index.html');
  const serif = html.match(/data-serif-css="([^"]+\.css)"/)[1];
  assert.match(read('dist' + serif), /Noto Serif SC Variable/);
  const sheets = [...html.matchAll(/<link [^>]*?href="([^"]+\.css)"/g)];
  assert.ok(sheets.length > 0);
  for (const [, href] of sheets) {
    assert.notEqual(href, serif);
    assert.doesNotMatch(read('dist' + href), /@font-face\s*{\s*font-family:["']?Noto Serif SC/);
  }
});

test('delta archives reuse identical paths and bytes, carry changes and omit deletions', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aurora-delta-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = path.join(dir, 'site');
  fs.mkdirSync(root);
  const put = (file, value) => fs.writeFileSync(path.join(root, file), value);
  put('font.woff2', 'same');
  put('old.html', 'old');
  put('index.html', 'one');
  const first = manifest(root);
  fs.unlinkSync(path.join(root, 'old.html'));
  put('index.html', 'two');
  put('new file.html', 'old');
  const archive = path.join(dir, 'delta.tar.gz');
  const result = packageRelease(root, archive, first);
  assert.equal(result.reused, 1);
  assert.equal(result.changed, 2);
  const listing = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' });
  assert.doesNotMatch(listing, /font\.woff2|old\.html/);
  assert.match(listing, /payload\/index\.html/);
  assert.match(listing, /payload\/new file\.html/);
  const hashes = execFileSync('tar', ['-xOzf', archive, 'manifest.sha256'], { encoding: 'utf8' });
  assert.equal(hashes, manifest(root).join('\n') + '\n');
  assert.equal(packageRelease(root, archive).changed, 3);
});
