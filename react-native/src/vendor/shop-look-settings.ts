// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/recommendation-contract/src/shop-look-settings.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/recommendation-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The Shop the Look boards as a storefront and an app READ them — the half of
 * `./shop-look` that carries no imports.
 *
 * Split out so the app SDK can vendor it (`scripts/sync-vendored-page-targeting.js`):
 * `./shop-look` normalizes and validates the STORED document (language maps,
 * the catalogue's colour keys), which the app never does — the public answer's
 * `shopLook` arrives resolved: texts are plain strings, every hotspot already
 * names the catalogue row that serves it. What the widget, the dashboard
 * preview and the app share is this: the limits, the tolerant reader of that
 * answer and where a point and its popover sit. `./shop-look` re-exports all of
 * it, so a server-side importer needs one path.
 *
 * ## Geometry (one answer for a phone and a desktop)
 *
 * A point is a fraction of the image's NATURAL size (`x`, `y` in 0–1). The
 * board is drawn at the image's own aspect ratio, never cropped (`cover` would
 * move every point off its product on a narrow screen), and a point is
 * positioned in percent of that box. The same fraction therefore lands on the
 * same pixel of the picture at any width.
 */

/** A strip shows at most this many boards (a slider of looks). */
export const SHOP_LOOK_MAX_BOARDS = 6;
/** One board carries at most this many points. */
export const SHOP_LOOK_MAX_HOTSPOTS = 12;
/** A board's and a point's own id. */
export const SHOP_LOOK_ID_MAX_LENGTH = 40;
/** A point's label (the caption in its popover), per language. */
export const SHOP_LOOK_LABEL_MAX_LENGTH = 60;
/** A board's own title (the heading over or under its picture), per language. */
export const SHOP_LOOK_TITLE_MAX_LENGTH = 80;
/** A board's alternative text, per language. */
export const SHOP_LOOK_ALT_MAX_LENGTH = 160;
/** A board image address. */
export const SHOP_LOOK_IMAGE_URL_MAX_LENGTH = 2048;
/** The largest edge a board image may declare, in pixels (`MEDIA_IMAGE_MAX_EDGE_PX`'s own bound). */
export const SHOP_LOOK_IMAGE_MAX_EDGE_PX = 8000;
/** A point's product reference (`group_code`, or the row's own code). */
export const SHOP_LOOK_CODE_MAX_LENGTH = 100;
/** A point's colour (`products.attributes_json` colour). */
export const SHOP_LOOK_COLOR_MAX_LENGTH = 80;

/** The tracking metadata keys a board point writes (`sanitizeRecommendationEventMetadata`'s allow-list reads these). */
export const SHOP_LOOK_EVENT_KEYS = { BOARD: 'boardId', HOTSPOT: 'hotspotId' } as const;

/** One point as the storefront and the app read it: resolved text, and the catalogue row behind it. */
export interface ShopLookHotspotView {
  id: string;
  /** Fraction of the image width, 0–1. */
  x: number;
  /** Fraction of the image height, 0–1. */
  y: number;
  label: string | null;
  /** The catalogue row (`item_code`) the point shows — present in the strip's `products`. */
  itemCode: string;
}

export interface ShopLookBoardView {
  id: string;
  imageUrl: string;
  /** The image's natural size: the board's aspect ratio. */
  width: number;
  height: number;
  alt: string | null;
  /** The board's heading, in the shopper's language; also the name its region is announced with. */
  title: string | null;
  hotspots: ShopLookHotspotView[];
}

/** What `POST …/recommendations/:id/products` answers under `shopLook`. */
export interface ShopLookView {
  boards: ShopLookBoardView[];
  /** The look the merchant gave the strip, normalized (`normalizeShopLookStyle`); empty = every default. */
  style: ShopLookStyle;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.replace(/\s+/g, ' ').trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function fraction(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : null;
}

function edge(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= SHOP_LOOK_IMAGE_MAX_EDGE_PX
    ? Math.round(value)
    : null;
}

/**
 * The answer's `shopLook`, read tolerantly. A board with no usable picture, a
 * point with no row or a position off the picture is dropped — never drawn in
 * a guessed place; a strip left with no board answers `null`.
 */
export function readShopLookView(raw: unknown): ShopLookView | null {
  if (!isRecord(raw) || !Array.isArray(raw.boards)) return null;
  const boards: ShopLookBoardView[] = [];
  for (const entry of raw.boards.slice(0, SHOP_LOOK_MAX_BOARDS)) {
    if (!isRecord(entry)) continue;
    const id = text(entry.id, SHOP_LOOK_ID_MAX_LENGTH);
    const imageUrl = text(entry.imageUrl, SHOP_LOOK_IMAGE_URL_MAX_LENGTH);
    const width = edge(entry.width);
    const height = edge(entry.height);
    if (!id || !imageUrl || !width || !height || !Array.isArray(entry.hotspots)) continue;
    const hotspots: ShopLookHotspotView[] = [];
    for (const point of entry.hotspots.slice(0, SHOP_LOOK_MAX_HOTSPOTS)) {
      if (!isRecord(point)) continue;
      const pointId = text(point.id, SHOP_LOOK_ID_MAX_LENGTH);
      const itemCode = text(point.itemCode, SHOP_LOOK_CODE_MAX_LENGTH);
      const x = fraction(point.x);
      const y = fraction(point.y);
      if (!pointId || !itemCode || x === null || y === null) continue;
      hotspots.push({ id: pointId, x, y, label: text(point.label, SHOP_LOOK_LABEL_MAX_LENGTH), itemCode });
    }
    if (hotspots.length === 0) continue;
    boards.push({
      id,
      imageUrl,
      width,
      height,
      alt: text(entry.alt, SHOP_LOOK_ALT_MAX_LENGTH),
      title: text(entry.title, SHOP_LOOK_TITLE_MAX_LENGTH),
      hotspots,
    });
  }
  return boards.length > 0 ? { boards, style: normalizeShopLookStyle(raw.style) } : null;
}

/** A fraction as a CSS percentage with two decimals (`0.4237` → `42.37%`). */
export function shopLookPercent(value: number): string {
  return `${Math.round(value * 10000) / 100}%`;
}

/** The board box's `aspect-ratio` value — the picture's own, so it is never cropped. */
export function shopLookAspectRatio(board: Pick<ShopLookBoardView, 'width' | 'height'>): string {
  return `${board.width} / ${board.height}`;
}

export interface ShopLookPopoverPlacement {
  /** Above the point when it sits in the lower part of the picture, below otherwise. */
  vertical: 'above' | 'below';
  /** Anchored by its left edge, right edge or centred on the point — so it stays inside the board. */
  horizontal: 'start' | 'center' | 'end';
}

/** Where a point's popover opens so that it stays on the board. One rule for the widget and the app. */
export function shopLookPopoverPlacement(x: number, y: number): ShopLookPopoverPlacement {
  return {
    vertical: y > 0.55 ? 'above' : 'below',
    horizontal: x < 0.28 ? 'start' : x > 0.72 ? 'end' : 'center',
  };
}

/* ---------------------------------------------------------------------------
 * The look — what a merchant may change about how the boards are drawn
 *
 * ONE table (`SHOP_LOOK_STYLE_FIELDS`) names every control: its group, kind,
 * bounds, default, whether a phone may differ and whether the app draws it.
 * The dashboard builds its form from the table (so a control is always
 * labelled: `recommendations.shopLook.style.<key>`), the storefront and the
 * app resolve the values through `resolveShopLookStyle`, the writer refuses
 * through `shopLookStyleProblem`, and the guard spec reads the table against
 * the renderer's CSS so a key nothing paints cannot be added. A control is
 * never labelled and left unpainted.
 *
 * Stored SPARSE inside `strategy_config.shopLook.style`; an absent key is the
 * default, so every strip saved before this table drew exactly what it drew.
 * The phone's layer is `style.mobile`, a partial over the `phone: true` fields
 * (the same shape as a surface's `devices.mobile`): base, then the phone's own
 * defaults (`phoneDefault`, which the desktop's own value does not override),
 * then what the merchant set for a phone. An app
 * channel is always a phone.
 * ------------------------------------------------------------------------- */

export const SHOP_LOOK_HOTSPOT_SHAPES = ['circle', 'ring', 'plus', 'number'] as const;
export const SHOP_LOOK_HOTSPOT_ANIMATIONS = ['none', 'pulse'] as const;
export const SHOP_LOOK_POPOVER_PLACEMENTS = ['auto', 'above', 'below'] as const;
/** `popover` opens beside the point; `sheet` is a bottom sheet over a scrim — the shape a phone has room for. */
export const SHOP_LOOK_POPOVER_MODES = ['popover', 'sheet'] as const;
export const SHOP_LOOK_ALIGNS = ['start', 'center', 'end'] as const;
export const SHOP_LOOK_TITLE_POSITIONS = ['above', 'below'] as const;
export const SHOP_LOOK_PAGER_STYLES = ['dots', 'arrows', 'both'] as const;

export type ShopLookStyleGroup = 'hotspot' | 'popover' | 'board' | 'pager';

interface FieldBase {
  key: keyof ShopLookStyleValues;
  group: ShopLookStyleGroup;
  /** A phone may differ (`style.mobile`). */
  phone: boolean;
  /** The app SDK draws it; a field it cannot honour is hidden in the app's panel (`channel-fields`). */
  appDraws: boolean;
}
export type ShopLookStyleField =
  | (FieldBase & { kind: 'number'; min: number; max: number; default: number | null; phoneDefault?: number | null })
  | (FieldBase & { kind: 'select'; options: readonly string[]; default: string; phoneDefault?: string })
  | (FieldBase & { kind: 'color'; default: '' })
  | (FieldBase & { kind: 'toggle'; default: boolean });

/** The resolved values (every key present). A `null` number is "follow the theme" / "the container's full width". */
export interface ShopLookStyleValues {
  hotspotSize: number;
  hotspotShape: (typeof SHOP_LOOK_HOTSPOT_SHAPES)[number];
  /** '' = the brand colour (`--selwise-brand`). */
  hotspotColor: string;
  /** The ring, the plus and the number: '' = the brand's text colour. */
  hotspotIconColor: string;
  /** `pulse` (the default) or `none`; a visitor who asked for reduced motion always gets none. */
  hotspotAnimation: (typeof SHOP_LOOK_HOTSPOT_ANIMATIONS)[number];
  /** The ring round the point, in px (0 = none). It is what keeps a dark point visible on a dark picture. */
  hotspotRingWidth: number;
  /** The ring's colour: '' = the icon colour (the brand's text colour), which is the light one by default. */
  hotspotRingColor: string;
  /** A soft dark shadow under the point, so a light point keeps its edge on a light picture. */
  hotspotShadow: boolean;
  /** A line under the picture until the first point is pressed ("tap the dots"). */
  hotspotHint: boolean;
  popoverWidth: number;
  popoverPlacement: (typeof SHOP_LOOK_POPOVER_PLACEMENTS)[number];
  /** null = the brand's corner (`--selwise-radius`). */
  popoverRadius: number | null;
  /** The popover floats above the picture with a shadow (the storefront; the app's sheet has its own). */
  popoverShadow: boolean;
  popoverMode: (typeof SHOP_LOOK_POPOVER_MODES)[number];
  /** The board's widest size in px; null = the container's width. */
  boardMaxWidth: number | null;
  boardAlign: (typeof SHOP_LOOK_ALIGNS)[number];
  boardRadius: number;
  boardTitlePosition: (typeof SHOP_LOOK_TITLE_POSITIONS)[number];
  pagerStyle: (typeof SHOP_LOOK_PAGER_STYLES)[number];
  /** A horizontal swipe on the picture changes the board (the storefront; an app's board changes by its pager). */
  pagerSwipe: boolean;
  /** Seconds between boards turning by themselves; 0 = never (the storefront; an app's board changes by its pager). */
  pagerAutoplaySeconds: number;
}

export const SHOP_LOOK_STYLE_FIELDS: readonly ShopLookStyleField[] = [
  { key: 'hotspotSize', group: 'hotspot', kind: 'number', min: 12, max: 48, default: 22, phone: true, appDraws: true },
  { key: 'hotspotShape', group: 'hotspot', kind: 'select', options: SHOP_LOOK_HOTSPOT_SHAPES, default: 'circle', phone: true, appDraws: true },
  { key: 'hotspotColor', group: 'hotspot', kind: 'color', default: '', phone: false, appDraws: true },
  { key: 'hotspotIconColor', group: 'hotspot', kind: 'color', default: '', phone: false, appDraws: true },
  // `pulse` by default: a still dot on a photograph is not seen as something to press (measured 2026-11-26: a
  // dark dot on a dark bag vanished). The ring that pulses is the dot's light ring, never its own fill.
  { key: 'hotspotAnimation', group: 'hotspot', kind: 'select', options: SHOP_LOOK_HOTSPOT_ANIMATIONS, default: 'pulse', phone: true, appDraws: true },
  { key: 'hotspotRingWidth', group: 'hotspot', kind: 'number', min: 0, max: 6, default: 2, phone: true, appDraws: true },
  { key: 'hotspotRingColor', group: 'hotspot', kind: 'color', default: '', phone: false, appDraws: true },
  { key: 'hotspotShadow', group: 'hotspot', kind: 'toggle', default: true, phone: false, appDraws: true },
  { key: 'hotspotHint', group: 'hotspot', kind: 'toggle', default: false, phone: true, appDraws: true },
  { key: 'popoverMode', group: 'popover', kind: 'select', options: SHOP_LOOK_POPOVER_MODES, default: 'popover', phoneDefault: 'sheet', phone: true, appDraws: false },
  { key: 'popoverWidth', group: 'popover', kind: 'number', min: 200, max: 400, default: 240, phone: false, appDraws: false },
  { key: 'popoverPlacement', group: 'popover', kind: 'select', options: SHOP_LOOK_POPOVER_PLACEMENTS, default: 'auto', phone: false, appDraws: false },
  { key: 'popoverRadius', group: 'popover', kind: 'number', min: 0, max: 32, default: null, phone: false, appDraws: false },
  { key: 'popoverShadow', group: 'popover', kind: 'toggle', default: true, phone: false, appDraws: false },
  { key: 'boardMaxWidth', group: 'board', kind: 'number', min: 240, max: 1600, default: null, phone: true, appDraws: true },
  { key: 'boardAlign', group: 'board', kind: 'select', options: SHOP_LOOK_ALIGNS, default: 'center', phone: true, appDraws: true },
  { key: 'boardRadius', group: 'board', kind: 'number', min: 0, max: 48, default: 0, phone: true, appDraws: true },
  { key: 'boardTitlePosition', group: 'board', kind: 'select', options: SHOP_LOOK_TITLE_POSITIONS, default: 'below', phone: false, appDraws: true },
  { key: 'pagerStyle', group: 'pager', kind: 'select', options: SHOP_LOOK_PAGER_STYLES, default: 'dots', phone: true, appDraws: true },
  { key: 'pagerSwipe', group: 'pager', kind: 'toggle', default: true, phone: false, appDraws: false },
  { key: 'pagerAutoplaySeconds', group: 'pager', kind: 'number', min: 0, max: 30, default: 0, phone: false, appDraws: false },
];

// Looked up per call, not held in a top-level `new Map`: a module with one cannot be tree-shaken,
// and the storefront entry imports `readShopLookView` from here.
const styleFieldOf = (key: string): ShopLookStyleField | undefined => SHOP_LOOK_STYLE_FIELDS.find((field) => field.key === key);

/** A stored look: sparse, with the phone's layer under `mobile`. */
export type ShopLookStyle = Partial<ShopLookStyleValues> & { mobile?: Partial<ShopLookStyleValues> };

/** A colour a merchant may type: hex, rgb/hsl, a named colour or one of the brand tokens — never anything that can end a declaration. */
export const SHOP_LOOK_COLOR_PATTERN =
  /^(#[0-9a-f]{3,8}|(?:rgb|hsl)a?\([0-9.,%\s/-]{3,40}\)|var\(--selwise-[a-z0-9-]{1,40}(?:,\s*#[0-9a-f]{3,8})?\)|transparent|[a-z]{3,20})$/i;

/** One field's value out of raw input, or `undefined` when it is not a legal value for it. */
function readStyleValue(field: ShopLookStyleField, raw: unknown): ShopLookStyleValues[typeof field.key] | undefined {
  if (field.kind === 'toggle') return typeof raw === 'boolean' ? raw : undefined;
  if (field.kind === 'select') return typeof raw === 'string' && field.options.includes(raw) ? (raw as never) : undefined;
  if (field.kind === 'color') {
    if (typeof raw !== 'string') return undefined;
    const value = raw.trim();
    return value === '' || SHOP_LOOK_COLOR_PATTERN.test(value) ? (value as never) : undefined;
  }
  if (raw === null) return field.default === null ? (null as never) : undefined;
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < field.min || raw > field.max) return undefined;
  return raw as never;
}

/**
 * The stored or delivered look, read tolerantly: an unknown key, a value out of
 * range or a phone override of a field a phone may not change is dropped.
 */
export function normalizeShopLookStyle(raw: unknown): ShopLookStyle {
  const out: Record<string, unknown> = {};
  if (!isRecord(raw)) return out as ShopLookStyle;
  const take = (source: Record<string, unknown>, target: Record<string, unknown>, phone: boolean) => {
    for (const [key, value] of Object.entries(source)) {
      const field = styleFieldOf(key);
      if (!field || (phone && !field.phone)) continue;
      const read = readStyleValue(field, value);
      if (read !== undefined) target[key] = read;
    }
  };
  take(raw, out, false);
  if (isRecord(raw.mobile)) {
    const mobile: Record<string, unknown> = {};
    take(raw.mobile, mobile, true);
    if (Object.keys(mobile).length > 0) out.mobile = mobile;
  }
  return out as ShopLookStyle;
}

/** The first thing wrong with a look the WRITER is handed, as a path and a rule; null = fine. */
export function shopLookStyleProblem(raw: unknown): { path: string; rule: string } | null {
  if (raw === undefined) return null;
  if (!isRecord(raw)) return { path: 'shopLook.style', rule: 'must be an object' };
  const judge = (source: Record<string, unknown>, base: string, phone: boolean) => {
    for (const [key, value] of Object.entries(source)) {
      if (phone === false && key === 'mobile') continue;
      const field = styleFieldOf(key);
      if (!field) return { path: `${base}.${key}`, rule: 'is not a Shop the Look style setting' };
      if (phone && !field.phone) return { path: `${base}.${key}`, rule: 'cannot differ on a phone' };
      if (readStyleValue(field, value) === undefined) {
        const bound =
          field.kind === 'number'
            ? `must be a whole number from ${field.min} to ${field.max}${field.default === null ? ' (or null)' : ''}`
            : field.kind === 'select'
              ? `must be one of ${field.options.join(', ')}`
              : field.kind === 'color'
                ? 'must be a colour (hex, rgb(), hsl(), a name or a brand token) or empty'
                : 'must be true or false';
        return { path: `${base}.${key}`, rule: bound };
      }
    }
    return null;
  };
  const own = judge(raw, 'shopLook.style', false);
  if (own) return own;
  if (raw.mobile !== undefined) {
    if (!isRecord(raw.mobile)) return { path: 'shopLook.style.mobile', rule: 'must be an object' };
    return judge(raw.mobile, 'shopLook.style.mobile', true);
  }
  return null;
}

/**
 * The values a device draws: the defaults, the stored look, and on a phone the
 * phone's own defaults and then the merchant's phone layer. ONE function for
 * the storefront (which asks `matchMedia(MOBILE_MEDIA_QUERY)`), the dashboard
 * preview (the same renderer) and the app (always `phone: true`).
 */
export function resolveShopLookStyle(style: ShopLookStyle | null | undefined, phone: boolean): ShopLookStyleValues {
  const values: Record<string, unknown> = {};
  const stored: Record<string, unknown> = (style ?? {}) as Record<string, unknown>;
  const layer: Record<string, unknown> = phone && isRecord(stored.mobile) ? stored.mobile : {};
  for (const field of SHOP_LOOK_STYLE_FIELDS) {
    const phoneDefault = phone && 'phoneDefault' in field ? field.phoneDefault : undefined;
    // A field with a phone default (the popover's mode) ignores the desktop's stored value on a phone:
    // "popover" chosen for a desktop must not put a 240px card over a 375px board.
    values[field.key] =
      field.key in layer
        ? layer[field.key]
        : phoneDefault !== undefined
          ? phoneDefault
          : field.key in stored
            ? stored[field.key]
            : field.default;
  }
  return values as unknown as ShopLookStyleValues;
}
