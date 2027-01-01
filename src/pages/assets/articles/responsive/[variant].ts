import fs from 'node:fs';
import sharp from 'sharp';
import type { APIRoute } from 'astro';
import { getNoteIndex, previewDrafts } from '../../../../utils/catalog';
import {
  RESPONSIVE_MIN_WIDTH,
  RESPONSIVE_WIDTH,
  extractMarkdownArticleImages,
  resolveLocalImageFile,
  responsiveVariantName,
} from '../../../../utils/responsive-images';

interface VariantProps {
  sourceFile: string;
}

export async function getStaticPaths() {
  const { notes, drafts } = await getNoteIndex();
  const visible = previewDrafts ? [...notes, ...drafts] : notes;
  const byVariant = new Map<string, string>();

  for (const note of visible) {
    for (const decodedUrl of extractMarkdownArticleImages(note.body || '')) {
      const variant = responsiveVariantName(decodedUrl);
      if (byVariant.has(variant)) continue;
      const file = resolveLocalImageFile(decodedUrl);
      if (!file || !fs.existsSync(file)) continue;
      try {
        const meta = await sharp(file).metadata();
        const width = meta.autoOrient?.width ?? meta.width ?? 0;
        if (width > RESPONSIVE_MIN_WIDTH) {
          byVariant.set(variant, file);
        }
      } catch {
        // Broken images are caught by source/dist audit.
      }
    }
  }

  return [...byVariant.entries()].map(([variant, sourceFile]) => ({
    params: { variant },
    props: { sourceFile },
  }));
}

export const GET: APIRoute<VariantProps> = async ({ props }) => {
  const bytes = await sharp(props.sourceFile)
    .rotate()
    .resize({ width: RESPONSIVE_WIDTH, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  return new Response(new Uint8Array(bytes), {
    headers: { 'Content-Type': 'image/webp' },
  });
};
