import { renderLook } from '@/lib/art/lookbook';

/** A lookbook picture (`/img/look/<slug>.svg`): the canvas a Shop the Look board is drawn on. */
export function GET(_req: Request, { params }: { params: { file: string } }) {
  const svg = renderLook(params.file.replace(/\.svg$/, ''));
  if (!svg) return new Response('Not found', { status: 404 });
  return new Response(svg, {
    headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}
