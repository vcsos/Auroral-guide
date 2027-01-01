import { createHash } from 'node:crypto';
import path from 'node:path';
import { visit } from 'unist-util-visit';
import { parseMarkdown } from './chapters.ts';

export const RESPONSIVE_WIDTH = 800;
export const RESPONSIVE_MIN_WIDTH = 960;
export const RESPONSIVE_PREFIX = '/assets/articles/responsive/';
export const RESPONSIVE_SIZES = '(max-width: 800px) calc(100vw - 48px), 979px';

const RASTER_EXT = /\.(?:webp|png|jpe?g|avif)$/i;
const MANAGED_OBSIDIAN = /^\/assets\/articles\/obsidian\/[0-9a-f]{64}\.webp$/;

/**
 * Returns true if a decoded root-relative URL points to a local raster article image
 * eligible for responsive 800w WebP generation.
 */
export function isResponsiveRasterPath(decodedUrl: string): boolean {
  if (!decodedUrl.startsWith('/assets/articles/')) return false;
  if (decodedUrl.startsWith(RESPONSIVE_PREFIX)) return false;
  if (decodedUrl.includes('\\') || decodedUrl.split('/').includes('..')) return false;
  return RASTER_EXT.test(decodedUrl);
}

/**
 * Resolves a decoded root-relative local article image URL to its source file on disk.
 */
export function resolveLocalImageFile(decodedUrl: string, root: string = process.cwd()): string | null {
  if (!decodedUrl.startsWith('/') || decodedUrl.startsWith('//') || decodedUrl.includes('\\') || decodedUrl.split('/').includes('..')) {
    return null;
  }
  if (MANAGED_OBSIDIAN.test(decodedUrl)) {
    return path.resolve(root, 'src/note-images', path.basename(decodedUrl));
  }
  return path.resolve(root, 'public', '.' + decodedUrl);
}

/**
 * Deterministic ASCII filename for the 800w responsive WebP variant of a decoded local URL.
 */
export function responsiveVariantName(decodedUrl: string): string {
  const hash = createHash('sha256').update(decodedUrl).digest('hex').slice(0, 16);
  return `${hash}-${RESPONSIVE_WIDTH}w.webp`;
}

export function responsiveVariantUrl(decodedUrl: string): string {
  return RESPONSIVE_PREFIX + responsiveVariantName(decodedUrl);
}

/**
 * Extracts all decoded local raster article image URLs referenced in Markdown bodies.
 */
export function extractMarkdownArticleImages(markdown: string): string[] {
  if (!markdown) return [];
  const tree = parseMarkdown(markdown);
  const definitions = new Map<string, string>();
  visit(tree, 'definition', (node: { identifier?: string; url?: string }) => {
    if (node.identifier && node.url && !definitions.has(node.identifier)) {
      definitions.set(node.identifier, node.url);
    }
  });
  const urls: string[] = [];
  const pushUrl = (raw: string | undefined) => {
    if (!raw) return;
    const clean = String(raw).trim().split(/[?#]/)[0];
    try {
      const decoded = decodeURIComponent(clean);
      if (isResponsiveRasterPath(decoded)) urls.push(decoded);
    } catch {
      // Ignore malformed percent-encoding; source audit reports it separately.
    }
  };
  visit(tree, 'image', (node: { url?: string }) => pushUrl(node.url));
  visit(tree, 'imageReference', (node: { identifier?: string }) => {
    if (node.identifier) pushUrl(definitions.get(node.identifier));
  });
  return urls;
}
