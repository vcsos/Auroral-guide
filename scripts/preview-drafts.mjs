import { dev } from 'astro';
import { readNoteIndex } from './lib/collection.mjs';

process.env.AURORA_DRAFTS = '1';
const { drafts } = readNoteIndex();
console.log('本机草稿预览，仅供本地检查。列表和搜索仍只展示已发布内容。');
for (const { id, data } of drafts) console.log('/notes/' + id, data.title);
await dev({ server: { host: '127.0.0.1' } });
