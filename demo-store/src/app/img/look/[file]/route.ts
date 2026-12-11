import { renderLook } from '@/lib/art/lookbook';

/** A lookbook picture (`/img/look/<slug>.svg`): the canvas a Shop the Look board is drawn on. */
export async function GET(_req: Request, props: { params: Promise<{ file: string }> }) {
  const params = await props.params;
  const svg = renderLook(params.file.replace(/\.svg$/, ''));
  if (!svg) return new Response('Not found', { status: 404 });
  return new Response(svg, {
    headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}
