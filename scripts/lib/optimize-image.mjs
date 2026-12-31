import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { imagePrefix } from '../../src/utils/note-images.ts';
import { imageDir, imageKey, readImage } from '../../src/utils/read-image.ts';

export function imagePlan(root, { width = 1600, quality = 82, lossless = false }) {
  const images = new Map();
  const sources = new Map();
  const report = [];
  const publicImages = new Map();
  const legacy = path.join(root, 'public/assets/articles');
  if (fs.existsSync(legacy)) {
    for (const rel of fs.readdirSync(legacy, { recursive: true }).sort()) {
      if (!/\.webp$/i.test(rel)) continue;
      publicImages.set(imageKey(fs.readFileSync(path.join(legacy, rel))),
        '/assets/articles/' + rel.split(path.sep).map(encodeURIComponent).join('/'));
    }
  }

  async function add(file) {
    if (!/\.(png|jpe?g|webp|avif|gif)$/i.test(file)) throw new Error('不支持的图片格式：' + file);
    const source = fs.readFileSync(file);
    const hash = imageKey(source);
    if (sources.has(hash)) {
      const url = sources.get(hash);
      report.push({ file, url, reused: true, bytes: source.length });
      return url;
    }
    const input = sharp(source, { failOn: 'error' });
    const meta = await input.metadata();
    if ((meta.pages || 1) > 1 || !['png', 'jpeg', 'webp', 'heif', 'gif'].includes(meta.format)) {
      throw new Error('请先将动图或不支持的格式导出为静态图：' + file);
    }

    // Keep small WebP originals byte-for-byte when safe; avoid another lossy encoding.
    const keep = meta.format === 'webp' && meta.width <= width && !meta.exif && !meta.xmp && !meta.iptc;
    let bytes = source;
    if (!keep || (!lossless && source.length > 300 * 1024)) {
      const pipeline = input.autoOrient().resize({ width, withoutEnlargement: true });
      bytes = await pipeline.webp({ quality, lossless, smartSubsample: true, effort: 5 }).toBuffer();
      if (keep && bytes.length >= source.length) bytes = source;
    }
    const key = imageKey(bytes);
    const url = publicImages.get(key) || imagePrefix + key;
    const exists = fs.existsSync(path.join(root, imageDir, key));
    const reused = exists || images.has(key) || publicImages.has(key);
    if (exists) readImage(key, root);
    if (!reused) images.set(key, bytes);
    sources.set(hash, url);
    report.push({ file, url, reused, bytes: source.length, output: bytes.length });
    return url;
  }
  return { add, images, report };
}
