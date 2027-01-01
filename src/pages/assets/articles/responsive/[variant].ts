import fs from 'node:fs';
import sharp from 'sharp';
import type { APIRoute } from 'astro';
import {
  getCheatsheetIndex,
  getDevlogIndex,
  getNoteIndex,
  getProjectIndex,
  previewDrafts,
} from '../../../../utils/catalog';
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
  const [notesIdx, projectsIdx, devlogsIdx, sheetsIdx] = await Promise.all([
    getNoteIndex(),
    getProjectIndex(),
    getDevlogIndex(),
    getCheatsheetIndex(),
  ]);
  const visible = [
    ...(previewDrafts ? [...notesIdx.notes, ...notesIdx.drafts] : notesIdx.notes),
    ...(previewDrafts ? [...projectsIdx.items, ...projectsIdx.drafts] : projectsIdx.items),
    ...(previewDrafts ? [...devlogsIdx.items, ...devlogsIdx.drafts] : devlogsIdx.items),
    ...(previewDrafts ? [...sheetsIdx.items, ...sheetsIdx.drafts] : sheetsIdx.items),
  ];
  const byVariant = new Map<string, string>();

  for (const entry of visible) {
    for (const decodedUrl of extractMarkdownArticleImages(entry.body || '')) {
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
