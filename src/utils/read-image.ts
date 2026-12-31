import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { imageName } from './note-images.ts';

export const imageDir = 'src/note-images';

export function imageKey(data: Buffer) {
  return createHash('sha256').update(data).digest('hex') + '.webp';
}

export function readImage(name: string, root = process.cwd()) {
  if (!imageName.test(name)) throw new Error('Invalid image name');
  const file = path.resolve(root, imageDir, name);
  const bytes = fs.readFileSync(file);
  if (imageKey(bytes) !== name) throw new Error('Corrupt image: ' + file);
  return bytes;
}
