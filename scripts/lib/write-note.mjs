import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { parseFrontmatter } from '@astrojs/markdown-remark';
import { imageFiles } from '../../src/utils/note-images.ts';
import { imageDir, readImage } from '../../src/utils/read-image.ts';
import { parseNote, readCollectionEntries } from './collection.mjs';
import { writeSearchIndex } from './search.mjs';

// Validate the whole operation first. Never write to the source vault or public image tree.
export function saveNote({ file, text, original, images = new Map(), dryRun = false, schema }, root = process.cwd()) {
  const target = path.resolve(root, file);
  let body;
  if (schema) {
    const { frontmatter, content } = parseFrontmatter(text.replace(/^\uFEFF/, ''));
    schema.parse(frontmatter);
    body = content;
  } else {
    body = parseNote(file, text).body;
  }
  for (const name of imageFiles(body)) {
    if (!images.has(name)) readImage(name, root);
  }
  const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : undefined;
  if (current !== original) throw new Error('目标文件已变化，请重新预览：' + file);
  const changed = text !== original;
  if (dryRun || (!changed && !images.size)) return changed;

  const created = [];
  const temp = target + '.' + randomUUID() + '.tmp';
  let replaced = false;
  try {
    for (const [name, bytes] of images) {
      const dest = path.resolve(root, imageDir, name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, bytes, { flag: 'wx' });
      created.push(dest);
    }
    if (changed) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(temp, text, { flag: 'wx' });
      if (original === undefined) fs.linkSync(temp, target);
      else fs.renameSync(temp, target);
      replaced = true;
    }
    writeSearchIndex(root);
  } catch (error) {
    if (replaced) {
      if (original === undefined) fs.unlinkSync(target);
      else fs.writeFileSync(target, original);
    }
    for (const dest of created) fs.unlinkSync(dest);
    throw error;
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
  return changed;
}

export function changeState(id, draft, root = process.cwd(), type = 'note') {
  const { published, drafts, schema, label } = readCollectionEntries(type, root);
  const entry = [...published, ...drafts].find(n => n.id === id);
  if (!entry) throw new Error(`找不到${label} ID：` + id);
  if (entry.data.draft === draft) return false;
  const original = fs.readFileSync(path.resolve(root, entry.file), 'utf8');
  const pattern = /^(\uFEFF?---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/;
  const text = original.replace(pattern, (_, start, yaml, end) => {
    const key = /^(draft:[ \t]*)(true|false)(?=[ \t]*(?:#.*)?\r?$)/m;
    const updated = key.test(yaml)
      ? yaml.replace(key, '$1' + draft)
      : yaml + (start.endsWith('\r\n') ? '\r\n' : '\n') + 'draft: ' + draft;
    return start + updated + end;
  });
  const parsedDraft = schema
    ? schema.parse(parseFrontmatter(text.replace(/^\uFEFF/, '')).frontmatter).draft
    : parseNote(entry.file, text).data.draft;
  if (parsedDraft !== draft) throw new Error('请检查 YAML 中的 draft 字段');
  return saveNote({ file: entry.file, text, original, schema: schema || undefined }, root);
}
