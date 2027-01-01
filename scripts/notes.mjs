import { parseArgs } from 'node:util';
import { COLLECTION_REGISTRY, readAllPublishedFiles, readCollectionEntries } from './lib/collection.mjs';
import { changeState } from './lib/write-note.mjs';

const usage = '用法：npm run notes -- list | drafts | draft <id> | publish <id> [--type note|devlog|cheatsheet|project|glossary|changelog|pick|opensource|page|all]';

function titleOf(entry) {
  return entry.data.title || entry.data.term || entry.data.name || entry.id;
}

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { type: { type: 'string' } },
  });
  const [command = 'list', id] = positionals;
  const type = values.type || 'note';

  if (command === 'files') {
    const { published } = readCollectionEntries('note');
    console.log(JSON.stringify(published.map(n => n.file)));
  } else if (command === 'files-all') {
    console.log(JSON.stringify(readAllPublishedFiles()));
  } else if (command === 'draft' || command === 'publish') {
    if (!id) throw new Error('请给出内容 ID');
    if (type === 'all') throw new Error('切换发布状态时请指定具体 --type（默认 note）');
    const changed = changeState(id, command === 'draft', process.cwd(), type);
    console.log(`[${type}]`, id, changed ? (command === 'publish' ? '已发布' : '已转为草稿') : '状态未改变');
  } else if (command === 'list' || command === 'drafts') {
    const types = type === 'all' ? Object.keys(COLLECTION_REGISTRY) : [type];
    let totalPub = 0;
    let totalDraft = 0;
    const rows = [];
    for (const t of types) {
      const { published, drafts, label } = readCollectionEntries(t);
      totalPub += published.length;
      totalDraft += drafts.length;
      const items = command === 'list' ? [...drafts, ...published] : drafts;
      for (const item of items) {
        rows.push(`${item.data.draft ? '[草稿]' : '[公开]'} ${types.length > 1 ? `[${t}:${label}] ` : ''}${item.id} ${titleOf(item)}`);
      }
    }
    console.log(`已发布 ${totalPub} 篇，草稿 ${totalDraft} 篇`);
    for (const row of rows) console.log(row);
  } else {
    throw new Error(usage);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
