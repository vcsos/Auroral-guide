import type { APIRoute } from 'astro';
import { getNoteIndex } from '../../utils/catalog';
import { SHELVES } from '../../data/site';
import { renderCover, type Cover } from '../../utils/og-card';

export async function getStaticPaths() {
  const { notes } = await getNoteIndex();
  return [
    { params: { slug: 'default' }, props: { title: '生存与认知', shelf: 'java', label: '技术笔记' } },
    ...notes.map(({ id, data }) => ({
      params: { slug: 'notes/' + id },
      props: {
        title: data.title, shelf: data.dir, date: data.date,
        label: SHELVES.find(s => s.id === data.dir)!.title,
      },
    })),
  ];
}

export const GET: APIRoute<Cover> = async ({ props }) => {
  const png = await renderCover(props);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
