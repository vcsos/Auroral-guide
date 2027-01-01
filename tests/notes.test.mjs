import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import sharp from 'sharp';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { importNote } from '../scripts/lib/import-note.mjs';
import { readNoteIndex } from '../scripts/lib/collection.mjs';
import { changeState } from '../scripts/lib/write-note.mjs';
import { searchPayload } from '../scripts/lib/search.mjs';
import { excludePrivateCopies, privateImages } from '../scripts/lib/publication.mjs';
import { imageFiles, imagePrefix } from '../src/utils/note-images.ts';
import { imageDir, readImage } from '../src/utils/read-image.ts';

function fixture(t) {
  const parent = path.resolve('.astro');
  fs.mkdirSync(parent, { recursive: true });
  const base = fs.mkdtempSync(path.join(parent, 'notes-test-'));
  t.after(() => {
    if (path.dirname(base) === parent && path.basename(base).startsWith('notes-test-')) {
      fs.rmSync(base, { recursive: true, force: true });
    }
  });
  const root = path.join(base, 'project');
  const notes = path.join(root, 'src/content/notes');
  const vault = path.join(base, 'vault');
  const input = path.join(vault, 'notes/first.md');
  const image = path.join(vault, 'assets/图 1.png');
  for (const dir of [notes, path.join(root, 'public'), path.join(vault, '.obsidian'), path.dirname(input), path.dirname(image)]) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const load = options => importNote(input, options, root);
  const catalog = () => readNoteIndex(root);
  const index = () => JSON.parse(fs.readFileSync(path.join(root, 'public/search-index.json'), 'utf8'));
  const files = () => fs.existsSync(path.join(root, imageDir)) ? fs.readdirSync(path.join(root, imageDir)) : [];
  return { root, notes, vault, input, image, load, catalog, index, files };
}

test('Obsidian links by title, ID or old number resolve to a stable chapter without changing the vault', async t => {
  const { input, load } = fixture(t);
  const original = [
    '## 起点 {#entry}', '', '### 详情 {#details}', '',
    '[[#详情|转到小节]] [按 ID](#details) [旧链接](#part0) [标题](#起点)',
    '[[#详情 {#details}|完整标题]]',
  ].join('\n');
  fs.writeFileSync(input, original);
  const result = await load({ dryRun: true });
  assert.ok(result.text.includes('[转到小节](#details) [按 ID](#details) [旧链接](#entry) [标题](#entry)'));
  assert.ok(result.text.includes('[完整标题](#details)'));
  assert.equal(fs.readFileSync(input, 'utf8'), original);
});

async function makeImage(file) {
  await sharp({ create: { width: 2000, height: 1000, channels: 3, background: '#305690' } }).png().toFile(file);
}

test('import, publish, withdraw and republish keep originals and reuse one WebP', async t => {
  const { root, notes, input, image, load, catalog, index, files } = fixture(t);
  await makeImage(image);
  fs.copyFileSync(image, path.join(path.dirname(image), 'second.png'));
  const original = [
    '---', 'title: 发布测试', 'date: 2026-12-30', 'featuredOrder: 2', 'dir: ai', '---',
    '## 先看这里', '', '一段说明。', '', '![[图 1.png|300]]', '',
    '![说明](<../assets/图%201.png> "图注")', '', '![另一个文件][image]', '',
    '[image]: ../assets/second.png', '', '```md', '![[missing.png]]', '## 示例', '```', '',
    '## 再看这里', '', '`![[missing.png]]`', '', '[返回](#先看这里)',
  ].join('\r\n');
  fs.writeFileSync(input, original);
  const bytes = fs.readFileSync(image);
  const preview = await load({ dryRun: true });
  assert.equal(preview.images, 1);
  assert.deepEqual(fs.readdirSync(notes), []);
  assert.deepEqual(files(), []);
  const first = await load();
  assert.equal(first.text, preview.text);
  assert.equal(first.data.draft, true);
  assert.equal(first.report.length, 3);
  assert.equal(first.images, 1);
  assert.equal(files().length, 1);
  const [name] = files();
  const info = await sharp(readImage(name, root)).metadata();
  assert.deepEqual([info.format, info.width, info.height], ['webp', 1600, 800]);
  assert.equal(first.text.split(imagePrefix + name).length, 4);
  assert.ok(!first.text.includes('../assets/'));
  assert.ok(first.text.includes('`![[missing.png]]`'));
  assert.ok(first.text.includes('[返回](#part0)'));
  assert.equal((await load()).changed, false);
  assert.deepEqual(index().notes, []);
  assert.deepEqual(index().featuredIds, []);
  assert.deepEqual(catalog().notes, []);
  changeState('first', false, root);
  assert.equal(index().notes[0].id, 'first');
  assert.deepEqual(index().featuredIds, ['first']);
  assert.deepEqual(index().notes[0].chapterTitles, ['先看这里', '再看这里']);
  assert.deepEqual([...imageFiles(catalog().notes[0].body)], [name]);
  assert.equal((await load()).data.draft, false);
  changeState('first', true, root);
  assert.deepEqual(index().notes, []);
  assert.equal(files().length, 1);
  changeState('first', false, root);
  assert.equal(index().notes.length, 1);
  assert.equal(fs.readFileSync(input, 'utf8'), original);
  assert.deepEqual(fs.readFileSync(image), bytes);
});

test('a new import cannot overwrite other articles, and an update requires opt-in', async t => {
  const { input, image, root, load, files, notes, catalog } = fixture(t);
  await makeImage(image);
  fs.writeFileSync(input, '# 标题\n\n![[图 1.png]]');
  await load();
  const target = path.join(notes, 'first.md');
  const before = fs.readFileSync(target, 'utf8');
  fs.appendFileSync(input, '\n\n## 更新\n\n变更内容');
  await assert.rejects(load(), /--update/);
  assert.equal(fs.readFileSync(target, 'utf8'), before);
  assert.equal((await load({ update: true })).images, 0);
  assert.equal(catalog().drafts[0].data.title, '标题');
  const second = path.join(path.dirname(input), 'another.md');
  fs.writeFileSync(second, '## 其他文章\n\n![[图 1.png]]\n\n[[first|第一篇]]');
  await assert.rejects(importNote(second, { update: true, id: 'first' }, root), /另选/);
  const copy = await importNote(second, { draft: false }, root);
  assert.equal(copy.images, 0);
  assert.ok(copy.text.includes('[第一篇](/notes/first)'));
  assert.equal(files().length, 1);
  assert.equal(catalog().notes.length, 1);
  await assert.rejects(load({ id: '../other' }), /ID/);
});

test('invalid images, ambiguous vault paths and missing attachments never leave partial files', async t => {
  const { vault, input, image, load, files, notes } = fixture(t);
  await makeImage(image);
  fs.writeFileSync(path.join(vault, '../outside.png'), fs.readFileSync(image));
  fs.writeFileSync(path.join(vault, 'assets/bad.png'), 'not an image');
  for (const ref of ['../../outside.png', 'missing.png', 'bad.png']) {
    fs.writeFileSync(input, '## Test\n\n![[图 1.png]]\n\n![[' + ref + ']]');
    await assert.rejects(load());
    assert.deepEqual(files(), []);
    assert.deepEqual(fs.readdirSync(notes), []);
  }
  fs.mkdirSync(path.join(vault, 'dupe'));
  fs.copyFileSync(image, path.join(vault, 'dupe/图 1.png'));
  fs.writeFileSync(input, '![[图 1.png]]');
  await assert.rejects(load(), /同名/);
});

test('nested sources, YAML, featured order, duplicate IDs and incomplete drafts use the same rules', t => {
  const { notes, root, catalog } = fixture(t);
  const nested = path.join(notes, 'nested');
  fs.mkdirSync(nested);
  const article = order => [
    '---', "title: 'Title: YAML'", 'rawTitle: Original', 'shortTitle: Short', 'intro: >-', '  two',
    '  lines', 'dir: tools', 'date: 2026-10-12', 'minutes: 3', 'featuredOrder: ' + order,
    '---', 'Intro', '', '## Heading', '### Subtitle', '', 'Test.',
  ].join('\n');
  fs.writeFileSync(path.join(notes, 'one.md'), article(2));
  fs.writeFileSync(path.join(nested, 'two.md'), article(1));
  fs.writeFileSync(path.join(notes, 'private.md'), '---\ndraft: true\n---\nSecret');
  const data = searchPayload(catalog());
  assert.deepEqual(data.featuredIds, ['two', 'one']);
  assert.deepEqual(data.notes.map(n => n.id), ['one', 'two']);
  assert.deepEqual(data.notes[0].chapterTitles, ['导读', 'Heading']);
  assert.equal(data.notes[0].intro, 'two lines');
  assert.ok(!JSON.stringify(data).includes('Secret'));
  assert.throws(() => changeState('private', false, root));
  assert.equal(catalog().drafts.length, 1);
  fs.writeFileSync(path.join(nested, 'one.md'), article(3));
  assert.throws(catalog, /Duplicate note ID/);
});

test('a draft-only file or code example never authorizes a public asset', async t => {
  const { root, input, image, load, files, notes, catalog } = fixture(t);
  await makeImage(image);
  fs.writeFileSync(input, '## 演示\n\n![[图 1.png]]');
  const result = await load();
  const { content } = parseFrontmatter(result.text);
  assert.equal(imageFiles('```md\n' + content + '\n```').size, 0);
  const [name] = files();
  fs.writeFileSync(path.join(root, imageDir, name), 'broken');
  assert.throws(() => changeState('first', false, root), /Corrupt image/);
  assert.equal(catalog().notes.length, 0);
  assert.equal(fs.readFileSync(path.join(notes, 'first.md'), 'utf8'), result.text);
});

test('legacy draft images leave only the build output, shared and original files survive', t => {
  const { root } = fixture(t);
  const dir = 'assets/articles';
  for (const folder of ['public', 'dist']) {
    fs.mkdirSync(path.join(root, folder, dir), { recursive: true });
    for (const file of ['图.webp', 'shared.webp']) fs.writeFileSync(path.join(root, folder, dir, file), file);
  }
  const index = {
    notes: [{ body: '![](/assets/articles/shared.webp)' }],
    drafts: [{ body: '![](/assets/articles/%E5%9B%BE.webp)\n\n![](/assets/articles/shared.webp)' }],
  };
  assert.deepEqual([...privateImages(index)], ['/assets/articles/图.webp']);
  assert.throws(() => excludePrivateCopies(path.join(root, 'public'), index, root));
  excludePrivateCopies(path.join(root, 'dist'), index, root);
  assert.equal(fs.readdirSync(path.join(root, 'public', dir)).length, 2);
  assert.deepEqual(fs.readdirSync(path.join(root, 'dist', dir)), ['shared.webp']);
});
