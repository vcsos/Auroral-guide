import fs from 'node:fs';
import path from 'node:path';

const ignored = new Set(['node_modules', 'dist', 'target']);

function inside(root, file) {
  const rel = path.relative(root, file);
  return !path.isAbsolute(rel) && !rel.split(path.sep).some(part => part.startsWith('.') || ignored.has(part));
}

function discoverVault(file) {
  const dir = path.dirname(file);
  for (let current = dir; ; current = path.dirname(current)) {
    if (fs.existsSync(path.join(current, '.obsidian'))) return current;
    if (current === path.dirname(current)) break;
  }
  return path.basename(dir).toLowerCase() === 'notes' ? path.dirname(dir) : dir;
}

export function openVault(input, vault) {
  const file = fs.realpathSync(input);
  const root = fs.realpathSync(vault || discoverVault(file));
  if (!inside(root, file) || !/\.md$/i.test(file) || !fs.statSync(file).isFile()) {
    throw new Error('请选择写作库中的 Markdown 文件，并用 --vault 指定库根目录');
  }
  let names;
  function find(reference, wiki = false) {
    const ref = reference.replaceAll('\\', '/');
    if (!ref || ref.startsWith('/') || /^[a-z]+:/i.test(ref)) throw new Error('不支持绝对路径：' + reference);
    const relative = path.resolve(path.dirname(file), ref);
    const absolute = path.resolve(root, ref);
    const candidates = wiki ? [absolute, relative] : [relative, absolute];
    for (const candidate of candidates) {
      if (!inside(root, candidate)) continue;
      if (fs.existsSync(candidate)) {
        const real = fs.realpathSync(candidate);
        if (!inside(root, real) || !fs.statSync(real).isFile()) throw new Error('附件超出写作库：' + reference);
        return real;
      }
    }
    // Obsidian's shortest-path mode can leave just a basename or a path suffix.
    if (!ref.split('/').some(part => part.startsWith('.'))) {
      names ??= fs.readdirSync(root, { recursive: true, withFileTypes: true })
        .filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name))
        .filter(p => inside(root, p) && inside(root, fs.realpathSync(p)));
      const matches = names.filter(p => p.replaceAll('\\', '/').endsWith('/' + ref));
      if (matches.length === 1) return matches[0];
      if (matches.length > 1) throw new Error('存在同名附件，请写明相对路径：' + reference);
    }
    throw new Error('找不到库内文件：' + reference + '，请核对 --vault 和文件路径');
  }
  return { file, root, find };
}
