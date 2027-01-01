import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { previewDrafts } from '../../../../utils/catalog';
import { imageFiles } from '../../../../utils/note-images';
import { readImage } from '../../../../utils/read-image';

export async function getStaticPaths() {
  const collections = ['notes', 'devlogs', 'projects', 'cheatsheets', 'glossary', 'changelog', 'picks', 'opensource', 'pages'] as const;
  const entries = await Promise.all(collections.map(name => getCollection(name)));
  const pages = entries.flat().filter(entry => previewDrafts || !entry.data.draft);
  const images = new Set(pages.flatMap(note => [...imageFiles(note.body || '')]));
  return [...images].map(image => ({ params: { image } }));
}

export const GET: APIRoute = ({ params }) => {
  const bytes = readImage(params.image!);
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } });
};
