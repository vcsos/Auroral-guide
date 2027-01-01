import test from 'node:test';
import assert from 'node:assert/strict';
import { localReaderPrefs, parseBackup, serializeBackup, restoreData, writeStudyData } from '../src/utils/study-data.ts';
import { resolvePart } from '../src/utils/progress.ts';
import { chapterDetails, chaptersOf } from '../src/utils/chapters.ts';
import legacy from '../src/data/legacy-anchors.json' with { type: 'json' };

const catalog = new Map([
  ['git', { chapterIds: ['intro', 'changes'] }],
  ['redis', { chapterIds: ['first', 'new', 'cache'], legacyParts: [0, 2] }],
]);

const old = {
  schema: 1, bookmarks: ['git', 'retired', 'git'], completed: ['redis', 'retired'],
  reading: {
    redis: { at: 11, updated: 10, part: 1, progress: 0.6, hidden: true },
    retired: { at: 12, part: 2, progress: 0.9 },
  },
  savedAt: { git: 123, retired: 321 }, reader: { face: 2, paper: null, size: 18 }, night: true,
};
const fresh = {
  schema: 1, bookmarks: ['redis'], completed: ['git'], savedAt: { redis: 456 },
  reading: {
    redis: { at: 8, part: 0, progress: 0.3 },
    git: { at: 20, part: 0, anchor: 'changes', progress: 0.4, sectionOffset: 0.2 },
  },
  reader: { face: 'misans', paper: 1 }, night: false, paused: true,
};
const load = obj => parseBackup(JSON.stringify(obj), catalog).data;

test('a new chapter does not steal a frozen URL or a pre-migration progress record', () => {
  const id = 'redis-core';
  const original = legacy[id].flatMap(([main, ...subs]) => [
    `## 改过的标题 {#${main}}`, ...subs.map(sub => `### 小节 {#${sub}}`),
  ]);
  const body = ['## 插入的章节 {#new}', '正文', ...original].join('\n\n');
  const details = chapterDetails(body, id);
  assert.deepEqual(details.problems, []);
  const { chapters } = details;
  assert.equal(chapters[21].id, 'cache-penetration');
  assert.equal(chapters[21].alias, 'part20');
  assert.equal(chapters[21].title, '改过的标题');
  assert.equal(resolvePart({ part: 20 }, details), 21);
  assert.equal(resolvePart({ part: 20, anchor: 'cache-breakdown' }, details), 22);
  assert.equal(chapterDetails(body.replace(' {#cache-penetration}', ''), id).problems[0].value, 'cache-penetration');
  const { chapterTitles, sections } = chaptersOf(body, id);
  assert.equal(chapterTitles[21], '改过的标题');
  assert.ok(!sections.join('').includes('{#cache-penetration}'));
});

test('inline code showing a marker is text, not an anchor', () => {
  const { chapters } = chapterDetails('## 示例 `{#example}`\n\n### 说明 `{#detail}`');
  assert.equal(chapters[0].id, 'part0');
  assert.equal(chapters[0].title, '示例 {#example}');
  assert.equal(chapters[0].subs[0].id, 'part0-0');
});

test('legacy storage, numeric font preference and retired articles are handled on backup round-trip', () => {
  const { data, skipped } = parseBackup('\uFEFF' + JSON.stringify(old), catalog);
  assert.equal(skipped, 1);
  assert.deepEqual(data.bookmarks, ['git']);
  assert.deepEqual(data.completed, ['redis']);
  assert.equal(data.savedAt.git, 123);
  assert.equal(data.reader.face, 'serif');
  assert.deepEqual(data.reading.redis, { ...old.reading.redis, anchor: 'cache', part: 2, sectionOffset: 0 });
  assert.deepEqual(parseBackup(serializeBackup(data), catalog).data, data);
});

test('merge retains newer progress and combines bookmarks, completion and dates without writing the inputs', () => {
  const a = load(old), b = load(fresh);
  const before = JSON.stringify([a, b]);
  const merged = restoreData(a, b, false, true);
  assert.deepEqual(merged.bookmarks, ['git', 'redis']);
  assert.deepEqual(merged.completed, ['redis', 'git']);
  assert.deepEqual(merged.savedAt, { git: 123, redis: 456 });
  assert.equal(merged.reading.redis.progress, 0.6);
  assert.equal(merged.reading.redis.hidden, true);
  assert.equal(merged.reading.git.part, 1);
  assert.equal(merged.reading.git.sectionOffset, 0.2);
  assert.equal(merged.night, false);
  // Removed MiSans preference in older backups gracefully normalizes to default 'sans'
  assert.equal(merged.reader.face, 'sans');
  assert.equal(restoreData(b, a, false, false).reading.redis.progress, 0.6);
  const replaced = restoreData(a, b, true, false);
  assert.equal(replaced.night, true);
  assert.deepEqual(replaced.bookmarks, ['redis']);
  assert.equal(replaced.reading.redis.progress, 0.3);
  assert.equal(JSON.stringify([a, b]), before);
});

test('bad backup shape, wrong versions, invalid progress and arbitrary preferences cannot enter storage', () => {
  for (const bad of [
    { schema: 2 }, { bookmarks: 'git' }, { completed: [1] }, { reading: [] },
    { reading: { git: { progress: 3 } } }, { reading: { git: { progress: 0.1, part: -1 } } },
    { reader: { face: 'unknown' } }, { reader: { size: 1000 } }, { night: 'yes' },
  ]) assert.throws(() => load({ ...old, ...bad }), /备份/);
  assert.throws(() => parseBackup('[', catalog), /JSON/);
  const cleaned = load({ ...old, reader: { paper: 1, injected: 'x' }, bookmarks: ['__proto__', 'git'] });
  assert.deepEqual(cleaned.reader, { paper: 1 });
  assert.deepEqual(cleaned.bookmarks, ['git']);
});

test('opting out of preference recovery leaves the original settings untouched', () => {
  assert.deepEqual(localReaderPrefs('{'), {});
  assert.deepEqual(localReaderPrefs('{"size":99}'), {});
  const writes = new Map();
  writeStudyData({ getItem: () => null, setItem: (k, v) => writes.set(k, v) }, load(fresh), false);
  assert.deepEqual([...writes.keys()], ['a2-bookmarks', 'a2-done', 'a2-reading', 'a2-savedAt']);
});

test('transaction writes only existing Aurora keys and rolls back on quota error', () => {
  const state = new Map([['other', 'safe'], ['a2-bookmarks', 'git'], ['a2-reader', '{"paper":0}']]);
  const store = {
    getItem: k => state.get(k) ?? null,
    removeItem: k => state.delete(k),
    setItem(k, v) {
      if (k === 'a2-savedAt') throw new Error('quota');
      state.set(k, v);
    },
  };
  const before = new Map(state);
  assert.throws(() => writeStudyData(store, load(fresh)), /撤回/);
  assert.deepEqual(state, before);
  writeStudyData({ ...store, setItem: (k, v) => state.set(k, v) }, load(fresh));
  assert.equal(state.get('other'), 'safe');
  assert.equal(state.get('a2-done'), 'git');
  assert.equal(state.get('a2-bookmarks'), 'redis');
  assert.equal(JSON.parse(state.get('a2-reading')).git.anchor, 'changes');
  assert.equal(state.size, 8);
});
