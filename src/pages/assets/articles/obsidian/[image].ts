import type { APIRoute } from 'astro';
import { getNoteIndex, previewDrafts } from '../../../../utils/catalog';
import { imageFiles } from '../../../../utils/note-images';
import { readImage } from '../../../../utils/read-image';

export async function getStaticPaths() {
  const { notes, drafts } = await getNoteIndex();
  const pages = previewDrafts ? [...notes, ...drafts] : notes;
  const images = new Set(pages.flatMap(note => [...imageFiles(note.body || '')]));
  return [...images].map(image => ({ params: { image } }));
}

export const GET: APIRoute = ({ params }) => {
  const bytes = readImage(params.image!);
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } });
};
