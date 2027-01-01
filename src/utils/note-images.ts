import { visit } from 'unist-util-visit';
import { parseMarkdown } from './chapters.ts';

export const imagePrefix = '/assets/articles/obsidian/';
export const imageName = /^[a-f0-9]{64}\.webp$/;

// Only real Markdown images count. Examples in code fences must never publish a file.
export function articleImages(body: string): Set<string> {
  const urls = new Set<string>();
  if (!body.includes('/assets/articles/')) return urls;
  const tree = parseMarkdown(body);
  const definitions = new Map<string, string>();
  visit(tree, 'definition', node => { if (!definitions.has(node.identifier)) definitions.set(node.identifier, node.url); });
  visit(tree, node => {
    const url = node.type === 'image' ? node.url
      : node.type === 'imageReference' ? definitions.get(node.identifier) : null;
    if (url?.startsWith('/assets/articles/')) urls.add(url.split(/[?#]/)[0]);
  });
  return urls;
}

export function imageFiles(body: string): Set<string> {
  const files = new Set<string>();
  if (!body.includes(imagePrefix)) return files;
  for (const url of articleImages(body)) {
    if (!url.startsWith(imagePrefix)) continue;
    const name = url.slice(imagePrefix.length);
    if (!imageName.test(name)) throw new Error('Invalid managed image: ' + url);
    files.add(name);
  }
  return files;
}
