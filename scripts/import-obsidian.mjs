import { parseArgs } from 'node:util';
import { importNote } from './lib/import-note.mjs';

const help = `用法：npm run import:obsidian -- "E:\\Aurora-writing\\notes\\git-history.md" [选项]
  --vault <文件夹>     指定 Obsidian 库根目录
  --id <id>           指定文章 ID，例如 git-history
  --dir <分类>         java、ai、database、tools
  --dry-run           只预览，不写文件
  --update            更新同一篇已导入的副本
  --draft | --publish 作为草稿或直接发布（无状态时默认草稿）
  --width <像素>       默认最大宽度 1600
  --quality <1-100>   默认 WebP 质量 82
  --lossless          使用无损 WebP 编码`;

try {
  const string = { type: 'string' };
  const flag = { type: 'boolean' };
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      vault: string, id: string, dir: string, width: string, quality: string,
      'dry-run': flag, draft: flag, publish: flag, update: flag, lossless: flag, help: flag,
    },
  });
  if (values.help) {
    console.log(help);
  } else {
    if (positionals.length !== 1 || (values.draft && values.publish)) throw new Error(help);
    const width = Number(values.width ?? 1600);
    const quality = Number(values.quality ?? 82);
    if (!Number.isInteger(width) || width < 1 || width > 16383 || !Number.isInteger(quality) || quality < 1 || quality > 100) {
      throw new Error('宽度应为 1–16383 的整数，质量应为 1–100 的整数。');
    }
    const dryRun = values['dry-run'];
    const result = await importNote(positionals[0], {
      ...values, dryRun, width, quality,
      draft: values.draft ? true : values.publish ? false : undefined,
    });
    console.log(dryRun ? '预览（未写入）' : '导入结果', result.data.draft ? '[草稿]' : '[公开]', result.file);
    console.log('标题：' + result.data.title, '分类：' + result.data.dir);
    for (const item of result.report) {
      console.log(item.reused ? '复用' : '转换', item.file, '→', item.url,
        item.output ? `(\${item.bytes} → \${item.output} bytes)` : '');
    }
    console.log('文章：' + (result.modified ? '更新' : result.changed ? '新增' : '无变化'), '新增图片：' + result.images);
    if (dryRun && result.modified) console.log('确认更新已有副本时使用 --update');
    if (result.data.draft) console.log('发布命令：npm run notes -- publish ' + result.id);
  }
} catch (error) {
  console.error('导入失败：' + error.message);
  process.exitCode = 1;
}
