import { parseArgs } from 'node:util';
import { importNote } from './lib/import-note.mjs';

const help = `用法：npm run import:obsidian -- "E:\\Aurora-writing\\notes\\git-history.md" [选项]
  --type <类型>        note（默认）、devlog、cheatsheet、project、glossary、changelog、pick、opensource、page
  --vault <文件夹>     指定 Obsidian 库根目录
  --id <id>            指定内容 ID，例如 git-history
  --dir <分类>         java、ai、database、tools（用于 note / cheatsheet / glossary）
  --tags <标签>        逗号分隔标签，例如 "Redis,缓存一致性"
  --series <专题id>    归属专题 ID（用于 note）
  --series-order <n>   专题内顺序编号（正整数，用于 note）
  --difficulty <级别>  beginner、intermediate、advanced（用于 note）
  --tag <主题>         短记主题分类（用于 devlog，如 "Java 与缓存"）
  --version <版本号>   更新记录版本号（用于 changelog，如 "v4.6"）
  --related <笔记id>   逗号分隔关联笔记 ID（用于 devlog / cheatsheet / opensource）
  --dry-run            只预览，不写文件
  --update             更新同一篇已导入的副本
  --recalc-minutes     忽略原文手填的 minutes，按中文字数 + 代码行数重新估算
  --draft | --publish  作为草稿或直接发布（无状态时默认草稿）
  --width <像素>       默认最大宽度 1600
  --quality <1-100>    默认 WebP 质量 82
  --lossless           使用无损 WebP 编码`;

try {
  const string = { type: 'string' };
  const flag = { type: 'boolean' };
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      type: string, vault: string, id: string, dir: string, width: string, quality: string,
      tags: string, series: string, 'series-order': string, difficulty: string, tag: string, related: string, source: string, version: string,
      'dry-run': flag, draft: flag, publish: flag, update: flag, 'recalc-minutes': flag, lossless: flag, help: flag,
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
      ...values,
      seriesOrder: values['series-order'] !== undefined ? Number(values['series-order']) : undefined,
      recalcMinutes: values['recalc-minutes'],
      dryRun, width, quality,
      draft: values.draft ? true : values.publish ? false : undefined,
    });
    console.log(dryRun ? '预览（未写入）' : '导入结果', `[${result.type}]`, result.data.draft ? '[草稿]' : '[公开]', result.file);
    console.log('标题：' + (result.data.title || result.data.term || result.data.name || result.id), result.data.dir || result.data.category ? '分类：' + (result.data.dir || result.data.category) : '');
    for (const item of result.report) {
      console.log(item.reused ? '复用' : '转换', item.file, '→', item.url,
        item.output ? `(${item.bytes} → ${item.output} bytes)` : '');
    }
    console.log('内容：' + (result.modified ? '更新' : result.changed ? '新增' : '无变化'), '新增图片：' + result.images);
    if (result.readingStats) {
      console.log(
        `阅读估算：${result.data.minutes} 分钟（正文 ${result.readingStats.wordCount} 词/字，代码 ${result.readingStats.codeLines} 行，自动估算 ${result.readingStats.minutes} 分钟）`,
      );
    }
    if (dryRun && result.modified) console.log('确认更新已有副本时使用 --update');
    if (result.type === 'note' && result.data.draft) console.log('发布命令：npm run notes -- publish ' + result.id);
  }
} catch (error) {
  console.error('导入失败：' + error.message);
  process.exitCode = 1;
}
