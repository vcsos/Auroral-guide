import path from 'node:path';
import { runAudit } from './lib/audit/index.mjs';

function parseArgs(argv) {
  let mode = 'auto';
  let outDir = path.resolve('dist');
  let base;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--source') {
      mode = 'source';
    } else if (arg === '--index') {
      mode = 'index';
    } else if (arg === '--dist') {
      mode = 'dist';
      if (argv[i + 1] && !argv[i + 1].startsWith('--')) {
        outDir = path.resolve(argv[++i]);
      }
    } else if (arg === '--base') {
      if (!argv[i + 1]) throw new Error('--base 需要提供路径参数，例如 --base /aurora');
      base = argv[++i];
    } else if (arg === '--help' || arg === '-h') {
      mode = 'help';
    } else {
      throw new Error(`未知参数：${arg}（可用参数：--source | --index | --dist [dir] | --base <path>）`);
    }
  }

  return { mode, outDir, base };
}

try {
  const { mode, outDir, base } = parseArgs(process.argv.slice(2));
  if (mode === 'help') {
    console.log('用法：node scripts/audit.mjs [--source | --index | --dist [dir]] [--base <path>]');
    process.exit(0);
  }

  const result = await runAudit({
    outDir,
    base,
    checkSource: true,
    checkIndex: mode !== 'source',
    checkDist: mode === 'dist' ? true : mode === 'auto' ? 'auto' : false,
  });

  if (!result.ok) {
    for (const issue of result.issues) console.error(issue.message);
    console.error(`检查未通过：共发现 ${result.issues.length} 处问题`);
    process.exitCode = 1;
  } else {
    const { notes, drafts } = result.sourceResult.noteIndex;
    const parts = [`公开笔记 ${notes.length} 篇`, `草稿 ${drafts.length} 篇`];
    if (result.checkedIndex) parts.push('搜索索引一致');
    if (result.distResult) {
      const htmlCount = result.distResult.distInv.list.filter(f => f.endsWith('.html')).length;
      parts.push(`HTML 页面 ${htmlCount} 个（base: ${result.distResult.base}）`);
    }
    console.log(`发布前检查通过：${parts.join('，')}`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
