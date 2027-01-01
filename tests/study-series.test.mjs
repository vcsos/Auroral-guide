import test from 'node:test';
import assert from 'node:assert/strict';
import { noteSchema } from '../src/utils/note-index.ts';
import { buildSeriesGroups, buildTagGroups, difficultyLabel, seriesHref, tagHref } from '../src/utils/series-tags.ts';
import { matchNote, searchTerms } from '../src/utils/search-match.ts';
import {
  computeFootprintStats,
  parseBackup,
  restoreData,
  serializeBackup,
  validateData,
  writeStudyData,
} from '../src/utils/study-data.ts';
import { readNoteIndex } from '../scripts/lib/collection.mjs';
import * as liveSite from '../src/data/site.ts';

function memoryStorage() {
  const map = new Map();
  return {
    get length() { return map.size; },
    clear() { map.clear(); },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}

test('noteSchema validates tags, series, seriesOrder and difficulty and rejects seriesOrder without series', () => {
  const base = {
    title: 'Redis 深度解析',
    rawTitle: 'Redis 深度解析',
    shortTitle: 'Redis 深度',
    dir: 'database',
    date: '2026-12-31',
    minutes: 8,
    intro: '介绍',
  };

  const ok = noteSchema.parse({
    ...base,
    tags: ['Redis', '缓存一致性', 'Java'],
    series: 'mysql-and-redis',
    seriesOrder: 3,
    difficulty: 'intermediate',
  });
  assert.deepEqual(ok.tags, ['Redis', '缓存一致性', 'Java']);
  assert.equal(ok.series, 'mysql-and-redis');
  assert.equal(ok.seriesOrder, 3);
  assert.equal(difficultyLabel(ok.difficulty), '进阶');

  assert.throws(() => noteSchema.parse({ ...base, seriesOrder: 2 }), /series/);
  assert.throws(() => noteSchema.parse({ ...base, difficulty: 'expert' }));
});

test('buildSeriesGroups and buildTagGroups order correctly and match live repository notes', () => {
  const { notes } = readNoteIndex();
  const seriesGroups = buildSeriesGroups(notes, liveSite.SERIES);
  assert.equal(seriesGroups.length, 4);

  const ragSeries = seriesGroups.find(g => g.meta.id === 'rag-and-agent');
  assert.ok(ragSeries);
  assert.equal(ragSeries.notes.length, 6);
  assert.deepEqual(
    ragSeries.notes.map(n => n.data.seriesOrder),
    [1, 2, 3, 4, 5, 6],
  );
  assert.equal(seriesHref('rag-and-agent'), '/series/rag-and-agent');

  const tagGroups = buildTagGroups(notes);
  assert.ok(tagGroups.length >= 20);
  const javaTag = tagGroups.find(g => g.tag === 'Java');
  assert.ok(javaTag && javaTag.notes.length >= 5);
  assert.equal(tagHref('缓存一致性'), '/tags/%E7%BC%93%E5%AD%98%E4%B8%80%E8%87%B4%E6%80%A7');

  // Search matches by tag and series title
  const sample = {
    id: 'redis-core',
    dir: 'database',
    category: '数据库与缓存',
    title: 'Redis 核心',
    shortTitle: 'Redis',
    rawTitle: 'Redis',
    intro: '缓存设计',
    date: '2026-12-31',
    author: 'Aurora',
    tags: ['Redis', '缓存一致性'],
    series: 'mysql-and-redis',
    seriesTitle: 'MySQL 与 Redis 原理及实战',
    chapterTitles: ['概览'],
    sections: ['概览'],
  };
  assert.ok(matchNote(sample, searchTerms('缓存一致性')));
  assert.ok(matchNote(sample, searchTerms('原理及实战')));
});

test('study-data validates, merges, serializes and writes chapters, highlights, reviews and activity while staying backward compatible', () => {
  const catalog = new Map([
    ['rag-basics', { chapterIds: ['rag', 'document-splitting'] }],
    ['redis-core', { chapterIds: ['cache-penetration'] }],
  ]);

  // Legacy schema: 1 backup without new fields parses cleanly
  const legacyJson = JSON.stringify({
    schema: 1,
    bookmarks: ['rag-basics'],
    completed: [],
    reading: {},
    savedAt: { 'rag-basics': 1000 },
    reader: { size: 18 },
    night: false,
    paused: false,
  });
  const parsedLegacy = parseBackup(legacyJson, catalog);
  assert.deepEqual(parsedLegacy.data.bookmarks, ['rag-basics']);
  assert.equal(parsedLegacy.data.highlights, undefined);

  // Extended backup with chapters, highlights, reviews, activity + unknown note skipped
  const extended = validateData({
    bookmarks: ['rag-basics', 'deleted-note'],
    completed: ['redis-core'],
    reading: {},
    savedAt: { 'rag-basics': 2000 },
    chapters: [
      { noteId: 'rag-basics', chapterId: 'document-splitting', title: '文档切分', savedAt: 2100 },
      { noteId: 'deleted-note', chapterId: 'x', title: '已删', savedAt: 2100 },
    ],
    highlights: [
      { id: 'hl-1', noteId: 'rag-basics', chapterId: 'rag', quote: '向量检索与关键词检索互补', note: '重点复习', createdAt: 2200, updatedAt: 2300 },
    ],
    reviews: [
      { noteId: 'redis-core', title: 'Redis 核心', reason: '复习延迟双删', addedAt: 2400 },
    ],
    activity: {
      firstVisit: '2026-12-28',
      days: {
        '2026-12-30': ['rag-basics'],
        '2026-12-31': ['rag-basics', 'redis-core', 'deleted-note'],
        '2027-01-01': ['redis-core'],
      },
    },
    reader: { size: 20 },
    night: true,
    paused: false,
  }, catalog);

  assert.equal(extended.skipped, 1);
  assert.equal(extended.data.chapters.length, 1);
  assert.equal(extended.data.highlights.length, 1);
  assert.equal(extended.data.reviews.length, 1);
  assert.deepEqual(extended.data.activity.days['2026-12-31'], ['rag-basics', 'redis-core']);

  // Round-trip serialize + merge
  const roundTrip = parseBackup(serializeBackup(extended.data), catalog).data;
  const merged = restoreData(parsedLegacy.data, roundTrip, false, true);
  assert.equal(merged.highlights.length, 1);
  assert.equal(merged.chapters.length, 1);
  assert.equal(merged.reviews.length, 1);
  assert.equal(merged.activity.firstVisit, '2026-12-28');

  const store = memoryStorage();
  writeStudyData(store, merged, true);
  assert.equal(JSON.parse(store.getItem('a2-highlights')).length, 1);
  assert.equal(JSON.parse(store.getItem('a2-chapters')).length, 1);
  assert.equal(JSON.parse(store.getItem('a2-review')).length, 1);
  assert.equal(JSON.parse(store.getItem('a2-activity')).firstVisit, '2026-12-28');
});

test('computeFootprintStats calculates 365 cells, active days, unique notes, current streak and longest streak', () => {
  const stats = computeFootprintStats(
    {
      firstVisit: '2026-12-28',
      days: {
        '2026-12-28': ['a'],
        '2026-12-30': ['a', 'b'],
        '2026-12-31': ['b', 'c', 'd'],
        '2027-01-01': ['e'],
      },
    },
    '2027-01-01',
  );

  assert.equal(stats.cells.length, 365);
  assert.equal(stats.joinedDays, 5);
  assert.equal(stats.activeDays, 4);
  assert.equal(stats.uniqueNotes, 5);
  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.longestStreak, 3);
  assert.equal(stats.cells.at(-1).date, '2027-01-01');
  assert.equal(stats.cells.at(-1).level, 1);
  assert.equal(stats.cells.at(-2).level, 3);
});
