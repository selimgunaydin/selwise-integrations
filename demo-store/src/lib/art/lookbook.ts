/**
 * Lookbook pictures: a few products laid out on one canvas, and where each of them sits.
 *
 * A "shop the look" board is a picture with points on it, and a point is a FRACTION of the
 * picture's natural size (0-1 across, 0-1 down). The picture and the fractions therefore have
 * to come from the same place: this file draws the canvas from `items`, and `lookboards()`
 * hands out the same placements as fractions, so moving a garment moves its point with it.
 * The products are named by catalogue code; the board names them by group and colour.
 */
import { getByCode } from '../catalog';
import { palette, TEMPLATES } from './templates';

/** The canvas every look is drawn on (width x height, the picture's natural size). */
export const LOOK_WIDTH = 1000;
export const LOOK_HEIGHT = 800;

interface LookItem {
  /** Catalogue item code (`<group>-<COLOUR>`). */
  code: string;
  /** Where the 800 x 1000 product drawing lands on the canvas. */
  x: number;
  y: number;
  scale: number;
  /** A spot on the garment itself, in the drawing's own coordinates (the point sits there). */
  anchor: { x: number; y: number };
}

interface Look {
  slug: string;
  name: string;
  background: string;
  alt: string;
  items: LookItem[];
}

const LOOKS: readonly Look[] = [
  {
    slug: 'kadin-sehir',
    name: 'Kadın — Şehir stili',
    background: '#EADFD3',
    alt: 'Kaşmir kazak, yüksek bel jean, mini el çantası ve platform sneaker',
    items: [
      { code: 'AR1016-CAMEL', x: -30, y: 50, scale: 0.66, anchor: { x: 400, y: 430 } },
      { code: 'AR1020-DENIM', x: 270, y: 20, scale: 0.74, anchor: { x: 360, y: 330 } },
      { code: 'AR1067-SIYAH', x: 650, y: 10, scale: 0.42, anchor: { x: 400, y: 520 } },
      { code: 'AR1058-BEYAZ', x: 610, y: 380, scale: 0.42, anchor: { x: 400, y: 620 } },
    ],
  },
  {
    slug: 'erkek-hafta-sonu',
    name: 'Erkek — Hafta sonu',
    background: '#DCE0E2',
    alt: 'Basic tişört, slim fit jean, keten blazer ve retro koşu ayakkabısı',
    items: [
      { code: 'AR1033-BEYAZ', x: -30, y: 70, scale: 0.66, anchor: { x: 400, y: 460 } },
      { code: 'AR1044-DENIM', x: 270, y: 20, scale: 0.74, anchor: { x: 330, y: 330 } },
      { code: 'AR1054-BEJ', x: 600, y: 40, scale: 0.42, anchor: { x: 400, y: 460 } },
      { code: 'AR1056-GRI', x: 610, y: 380, scale: 0.42, anchor: { x: 400, y: 620 } },
    ],
  },
];

export const lookSlugs = (): string[] => LOOKS.map((look) => look.slug);

/** The look as an SVG of `LOOK_WIDTH` x `LOOK_HEIGHT`, or null for a slug that is not one. */
export function renderLook(slug: string): string | null {
  const look = LOOKS.find((candidate) => candidate.slug === slug);
  if (!look) return null;
  const cells = look.items
    .map((item) => {
      const product = getByCode(item.code);
      if (!product) return '';
      const body = TEMPLATES[product.type](palette(product.colorHex), {
        pattern: product.pattern ?? null,
        brand: product.brand.split(' ')[0],
      });
      return `<g transform="translate(${item.x} ${item.y}) scale(${item.scale})">${body}</g>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LOOK_WIDTH} ${LOOK_HEIGHT}" width="${LOOK_WIDTH}" height="${LOOK_HEIGHT}" role="img">
<defs><filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="10"/></filter></defs>
<rect width="${LOOK_WIDTH}" height="${LOOK_HEIGHT}" fill="${look.background}"/>
${cells}
</svg>`;
}

/** One point as the board stores it: a fraction of the picture, and a product by group and colour. */
export interface LookboardPoint {
  id: string;
  x: number;
  y: number;
  groupCode: string;
  color: string;
  label: string;
}

export interface Lookboard {
  id: string;
  name: string;
  /** Path of the picture on this store; the caller puts its own origin in front. */
  imagePath: string;
  width: number;
  height: number;
  alt: string;
  points: LookboardPoint[];
}

const fraction = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 10000) / 10000;

export function lookboards(): Lookboard[] {
  return LOOKS.map((look) => ({
    id: look.slug,
    name: look.name,
    imagePath: `/img/look/${look.slug}.svg`,
    width: LOOK_WIDTH,
    height: LOOK_HEIGHT,
    alt: look.alt,
    points: look.items.flatMap((item, index) => {
      const product = getByCode(item.code);
      if (!product) return [];
      return [
        {
          id: `p${index + 1}`,
          x: fraction((item.x + item.scale * item.anchor.x) / LOOK_WIDTH),
          y: fraction((item.y + item.scale * item.anchor.y) / LOOK_HEIGHT),
          groupCode: product.groupCode,
          color: product.colorName,
          label: product.name,
        },
      ];
    }),
  }));
}
