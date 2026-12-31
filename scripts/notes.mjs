import { readNoteIndex } from './lib/collection.mjs';
import { changeState } from './lib/write-note.mjs';

const [command = 'list', id] = process.argv.slice(2);
try {
  if (command === 'draft' || command === 'publish') {
    if (!id) throw new Error('请给出笔记 ID');
    const changed = changeState(id, command === 'draft');
    console.log(id, changed ? (command === 'publish' ? '已发布' : '已转为草稿') : '状态未改变');
  } else if (['list', 'drafts', 'files'].includes(command)) {
    const { notes, drafts } = readNoteIndex();
    if (command === 'files') {
      console.log(JSON.stringify(notes.map(n => n.file)));
    } else {
      console.log(`已发布 ${notes.length} 篇，草稿 ${drafts.length} 篇`);
      for (const { id, data } of command === 'list' ? [...drafts, ...notes] : drafts) {
        console.log(data.draft ? '[草稿]' : '[公开]', id, data.title);
      }
    }
  } else throw new Error('npm run notes -- list | drafts | draft <id> | publish <id>');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
