import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function manifest(root) {
  return fs.readdirSync(root, { recursive: true, withFileTypes: true }).flatMap(entry => {
    if (entry.isDirectory()) return [];
    const file = path.join(entry.parentPath, entry.name);
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (!entry.isFile() || /[\r\n\\]/.test(rel) || rel.split('/').some(p => p.startsWith('.'))) {
      throw new Error('不支持的发布路径：' + rel);
    }
    const hash = createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    return [hash + '  ./' + rel];
  }).sort();
}

// Never use remote paths to read local files. Only exact digest + path pairs can be reused.
export function packageRelease(root, archive, previous = []) {
  const known = new Set(previous);
  const lines = manifest(root);
  const stage = fs.mkdtempSync(path.join(path.dirname(archive), 'aurora-stage-'));
  let changed = 0;
  try {
    fs.mkdirSync(path.join(stage, 'payload'));
    fs.writeFileSync(path.join(stage, 'manifest.sha256'), lines.join('\n') + '\n');
    for (const line of lines) {
      if (known.has(line)) continue;
      const file = line.slice(64 + '  ./'.length);
      const target = path.join(stage, 'payload', file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.join(root, file), target);
      changed++;
    }
    execFileSync('tar', ['-czf', archive, '-C', stage, 'manifest.sha256', 'payload']);
    return { changed, reused: lines.length - changed, bytes: fs.statSync(archive).size };
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [archive, mode, source] = process.argv.slice(2);
  const previous = mode === 'baseline' ? manifest(source)
    : mode === 'remote' ? fs.readFileSync(source, 'utf8').split(/\r?\n/) : [];
  const result = packageRelease('dist', archive, previous);
  console.log('上传 ' + result.changed + ' 个文件，复用 ' + result.reused + ' 个文件，压缩包 ' + result.bytes + ' 字节。');
}
