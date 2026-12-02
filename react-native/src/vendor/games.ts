// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/games.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The game campaigns: a prize wheel (`spin_wheel`), a scratch card
 * (`scratch_card`) and a surprise box (`gift_box`).
 *
 * One paragraph: a game is an ordinary
 * campaign whose content carries a list of PRIZES ("slices"). The SERVER picks
 * which one the shopper wins — `POST /public/sites/:siteKey/games/:campaignId/play`
 * chooses by weight and takes the code out of that prize's coupon pool in the
 * same request — and the storefront or the app only animates towards the answer.
 * A result the client chose would be a result anybody could forge, and every
 * forgery would drain a pool.
 *
 * Two rules the whole feature stands on, both about the law and not the code:
 *
 *  - **Every game wins (decision K3).** There is no empty slice and no "try
 *    again": a slice IS a prize, so it names a coupon pool and has a label.
 *    `weight` only decides how BIG the prize is, never whether there is one.
 *    A chance-based prize draw can count as a lottery and need a licence; a
 *    game that always pays something is a way of revealing a discount.
 *  - **Without consent a game is off unless the merchant switched it on (K4).**
 *    `allowWithoutConsent` defaults to false.
 *
 * Pure and dependency-free: the app SDK vendors this file
 * (`scripts/sync-vendored-page-targeting.js`), so it imports nothing, and it is
 * its own subpath (`@selwise/widget-contract/games`) so the widget's draw chunks
 * and the dashboard read it without the barrel.
 */

export const GAME_WIDGET_TYPES = ['spin_wheel', 'scratch_card', 'gift_box'] as const;
export type GameWidgetType = (typeof GAME_WIDGET_TYPES)[number];

export function isGameWidgetType(type: unknown): type is GameWidgetType {
  return typeof type === 'string' && (GAME_WIDGET_TYPES as readonly string[]).includes(type);
}

/**
 * How many prizes a type holds. A wheel needs two to be a wheel; a scratch card
 * and a box may hold one prize (everybody wins it) or a weighted choice.
 */
export const GAME_SLICE_BOUNDS: Readonly<Record<GameWidgetType, { min: number; max: number }>> = {
  spin_wheel: { min: 2, max: 12 },
  scratch_card: { min: 1, max: 8 },
  gift_box: { min: 1, max: 6 },
};

export const GAME_SLICE_LABEL_MAX_LENGTH = 40;
/** A weight is a whole number: 1 is as rare as it gets, 1000 as common. */
export const GAME_SLICE_WEIGHT_MIN = 1;
export const GAME_SLICE_WEIGHT_MAX = 1000;
export const GAME_SLICE_WEIGHT_DEFAULT = 10;
export const GAME_SLICES_KEY = 'slices';

/** A slice id is short, lower-case and safe in a `source_id` (`<campaign uuid>:<slice id>` must fit 64). */
const SLICE_ID = /^[a-z0-9]{1,16}$/;
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The colours a slice without one is painted with, in turn — brand-neutral, readable beside each other. */
export const GAME_SLICE_PALETTE = [
  '#0f766e',
  '#f59e0b',
  '#2563eb',
  '#e11d48',
  '#7c3aed',
  '#16a34a',
  '#ea580c',
  '#0891b2',
] as const;

/**
 * The words a result sentence (`resultText`, `resultTitle`) may say: the prize
 * the shopper won, its code and when it stops being valid. Filled by the
 * renderer once the server has answered, and nowhere else — they are NOT
 * campaign placeholders (those are filled before a surface is drawn).
 */
export const GAME_RESULT_TOKENS = ['game.prize', 'game.code', 'game.expiresAt'] as const;
export type GameResultToken = (typeof GAME_RESULT_TOKENS)[number];

export type GameStoredText = string | { $i18n: Record<string, string> };

/** A prize as it is STORED in `contentJson.slices`. */
export interface GameSlice {
  id: string;
  label: GameStoredText;
  /** `#rgb` / `#rrggbb`; '' means "the palette's colour for this position". */
  color: string;
  weight: number;
  /** The coupon pool the prize's code comes from. Required: no prize, no slice (K3). */
  couponPoolId: string;
  /** An emoji or a few characters drawn above the label on a wheel slice; '' draws none. */
  icon: string;
}

/** A prize as the storefront and the app receive it: no weight, no pool — those are the server's. */
export interface PublicGameSlice {
  id: string;
  /** Resolved to one string by the API's locale interceptor before it reaches a client. */
  label: string;
  color: string;
  icon: string;
}

/** An icon is a handful of characters (an emoji with its modifiers fits); never markup. */
export const GAME_SLICE_ICON_MAX_LENGTH = 8;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function languageMap(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) return null;
  const inner = value.$i18n;
  if (!isRecord(inner)) return null;
  const map: Record<string, string> = {};
  for (const [locale, text] of Object.entries(inner)) if (typeof text === 'string') map[locale] = text;
  return map;
}

function labelSaid(value: unknown): boolean {
  if (typeof value === 'string') return value.trim() !== '';
  const map = languageMap(value);
  return map !== null && Object.values(map).some((text) => text.trim() !== '');
}

function cleanLabel(value: unknown): GameStoredText {
  if (typeof value === 'string') return value.trim().slice(0, GAME_SLICE_LABEL_MAX_LENGTH);
  const map = languageMap(value);
  if (!map) return '';
  const kept: Record<string, string> = {};
  for (const [locale, text] of Object.entries(map)) {
    const trimmed = text.trim().slice(0, GAME_SLICE_LABEL_MAX_LENGTH);
    if (trimmed) kept[locale] = trimmed;
  }
  return Object.keys(kept).length > 0 ? { $i18n: kept } : '';
}

function cleanIcon(value: unknown): string {
  if (typeof value !== 'string') return '';
  return Array.from(value.replace(/[<>&"'`\\]/g, '').trim()).slice(0, GAME_SLICE_ICON_MAX_LENGTH).join('');
}

function cleanWeight(value: unknown): number | null {
  const numeric = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof numeric !== 'number' || !Number.isFinite(numeric)) return null;
  const whole = Math.round(numeric);
  return whole >= GAME_SLICE_WEIGHT_MIN && whole <= GAME_SLICE_WEIGHT_MAX ? whole : null;
}

/** The pool id a stored slice names, or null. */
export function gameSlicePoolId(slice: unknown): string | null {
  if (!isRecord(slice)) return null;
  const value = slice.couponPoolId;
  return typeof value === 'string' && UUID.test(value) ? value : null;
}

/** Every distinct pool a game's content draws from, in slice order. */
export function gamePoolIds(content: unknown): string[] {
  if (!isRecord(content) || !Array.isArray(content[GAME_SLICES_KEY])) return [];
  const seen: string[] = [];
  for (const slice of content[GAME_SLICES_KEY] as unknown[]) {
    const id = gameSlicePoolId(slice);
    if (id && !seen.includes(id)) seen.push(id);
  }
  return seen;
}

/**
 * Why a game's prizes cannot be saved. The dashboard words each code in the
 * merchant's language and the API answers `GAME_<CODE>`; the SAME function
 * decides in both, so the editor never accepts what the server would refuse.
 */
export type GameContentProblem =
  | { code: 'too_few_slices'; min: number }
  | { code: 'too_many_slices'; max: number }
  | { code: 'slice_no_label'; index: number }
  | { code: 'slice_no_prize'; index: number }
  | { code: 'slice_bad_weight'; index: number }
  | { code: 'slice_bad_color'; index: number }
  | { code: 'slice_bad_id'; index: number };

export function gameContentProblems(type: GameWidgetType, content: unknown): GameContentProblem[] {
  const bounds = GAME_SLICE_BOUNDS[type];
  const raw = isRecord(content) && Array.isArray(content[GAME_SLICES_KEY]) ? (content[GAME_SLICES_KEY] as unknown[]) : [];
  const problems: GameContentProblem[] = [];
  if (raw.length < bounds.min) problems.push({ code: 'too_few_slices', min: bounds.min });
  if (raw.length > bounds.max) problems.push({ code: 'too_many_slices', max: bounds.max });
  const seen = new Set<string>();
  raw.forEach((slice, index) => {
    if (!isRecord(slice)) {
      problems.push({ code: 'slice_no_prize', index });
      return;
    }
    if (typeof slice.id !== 'string' || !SLICE_ID.test(slice.id) || seen.has(slice.id)) {
      problems.push({ code: 'slice_bad_id', index });
    } else {
      seen.add(slice.id);
    }
    if (!labelSaid(slice.label)) problems.push({ code: 'slice_no_label', index });
    // K3: a slice without a prize is the empty slice the product refuses.
    if (gameSlicePoolId(slice) === null) problems.push({ code: 'slice_no_prize', index });
    if (cleanWeight(slice.weight) === null) problems.push({ code: 'slice_bad_weight', index });
    if (slice.color !== undefined && slice.color !== '' && !(typeof slice.color === 'string' && HEX_COLOR.test(slice.color))) {
      problems.push({ code: 'slice_bad_color', index });
    }
  });
  return problems;
}

/**
 * The prizes as they are stored: cleaned (labels cut, weights whole, colours
 * checked), at most the type's maximum. A slice that is not an object is
 * dropped; a missing or repeated id is replaced, so a stored list always has
 * unique ids. Whether the list is VALID is `gameContentProblems`'s question —
 * this never invents a pool or a weight.
 */
export function normalizeGameSlices(type: GameWidgetType, value: unknown): GameSlice[] {
  if (!Array.isArray(value)) return [];
  const used = new Set<string>();
  for (const raw of value) {
    if (isRecord(raw) && typeof raw.id === 'string' && SLICE_ID.test(raw.id)) used.add(raw.id);
  }
  const taken = new Set<string>();
  let counter = 0;
  const nextId = (): string => {
    do counter += 1;
    while (used.has(`s${counter}`) || taken.has(`s${counter}`));
    return `s${counter}`;
  };
  const out: GameSlice[] = [];
  for (const raw of value) {
    if (!isRecord(raw)) continue;
    let id = typeof raw.id === 'string' && SLICE_ID.test(raw.id) ? raw.id : '';
    if (!id || taken.has(id)) id = nextId();
    taken.add(id);
    out.push({
      id,
      label: cleanLabel(raw.label),
      color: typeof raw.color === 'string' && HEX_COLOR.test(raw.color) ? raw.color : '',
      weight: cleanWeight(raw.weight) ?? GAME_SLICE_WEIGHT_DEFAULT,
      couponPoolId: gameSlicePoolId(raw) ?? '',
      icon: cleanIcon(raw.icon),
    });
    if (out.length >= GAME_SLICE_BOUNDS[type].max) break;
  }
  return out;
}

/** The colour a slice is painted with: its own, or the palette's for its position. */
export function gameSliceColor(slice: { color?: string }, index: number): string {
  if (typeof slice.color === 'string' && HEX_COLOR.test(slice.color)) return slice.color;
  return GAME_SLICE_PALETTE[index % GAME_SLICE_PALETTE.length] as string;
}

/**
 * `#rrggbb` text colour that reads on `background`: black on a light slice,
 * white on a dark one. Slices are painted with merchant colours, so a wheel
 * must not print white labels on yellow.
 */
export function readableOn(background: string): '#111827' | '#ffffff' {
  let hex = background.trim().replace('#', '');
  if (hex.length === 3) hex = hex.split('').map((char) => char + char).join('');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return '#ffffff';
  const channel = (offset: number) => parseInt(hex.slice(offset, offset + 2), 16) / 255;
  const linear = (value: number) => (value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
  const luminance = 0.2126 * linear(channel(0)) + 0.7152 * linear(channel(2)) + 0.0722 * linear(channel(4));
  return luminance > 0.4 ? '#111827' : '#ffffff';
}

/**
 * The weighted choice, from a roll in [0, 1). Only slices `usable` says yes to
 * take part (a prize whose pool ran dry is never picked); `null` when none is.
 * Pure — the roll comes from the caller, so the server can derive it
 * deterministically for a shopper and a test can pin it.
 */
export function pickGameSlice<T extends { weight: number }>(
  slices: readonly T[],
  roll: number,
  usable: (slice: T) => boolean = () => true,
): T | null {
  const candidates = slices.filter((slice) => usable(slice) && slice.weight > 0);
  if (candidates.length === 0) return null;
  const total = candidates.reduce((sum, slice) => sum + slice.weight, 0);
  const point = Math.min(Math.max(roll, 0), 0.9999999999) * total;
  let cumulative = 0;
  for (const slice of candidates) {
    cumulative += slice.weight;
    if (point < cumulative) return slice;
  }
  return candidates[candidates.length - 1] as T;
}

/** A roll in [0, 1) from the first 12 hex characters of a digest (48 bits: exact in a double). */
export function rollFromHex(hex: string): number {
  const head = hex.replace(/[^0-9a-f]/gi, '').slice(0, 12).padEnd(12, '0');
  return parseInt(head, 16) / 2 ** 48;
}

/**
 * The slices a client is sent: what to draw, never the odds or the pool. The label stays as stored
 * (a string or a `{ $i18n }` map): the API's locale interceptor resolves it on the way out, so a
 * prize named in several languages is not blanked here.
 */
export function toPublicGameSlices(
  slices: readonly { id: string; label: unknown; color?: string; icon?: unknown }[],
): PublicGameSlice[] {
  return slices.map((slice, index) => ({
    id: slice.id,
    label: (typeof slice.label === 'string' || languageMap(slice.label) !== null ? slice.label : '') as string,
    color: gameSliceColor(slice, index),
    icon: cleanIcon(slice.icon),
  }));
}

/** The content keys a game keeps on the server: the odds and the pools. Nothing public reads them. */
const GAME_SERVER_KEYS = ['couponPoolId'] as const;

/**
 * Anything a game's stored shape holds that a shopper must not read, removed from a value of any
 * depth. `/config` delivers a game's content in more places than `contentJson` — a variant's
 * snapshot, an experiment arm, a phone layer — and each carries its own copy of the prizes; one
 * walk over all of them is the only way "no weight, no pool" holds for every path. A list under
 * `slices` becomes the public prizes (`toPublicGameSlices`); a bare `couponPoolId` (the legacy
 * single-pool key) anywhere is dropped. Returns a new value; the input is untouched.
 */
export function stripGameSecrets<T>(value: T): T {
  if (Array.isArray(value)) return value.map((entry) => stripGameSecrets(entry)) as unknown as T;
  if (!isRecord(value)) return value;
  const out: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if ((GAME_SERVER_KEYS as readonly string[]).includes(key)) continue;
    if (key === GAME_SLICES_KEY && Array.isArray(entry)) {
      out[key] = toPublicGameSlices(entry.filter(isRecord).map((slice) => slice as { id: string; label: unknown }));
      continue;
    }
    out[key] = stripGameSecrets(entry);
  }
  return out as T;
}

/**
 * Which cell of a `columns` × `rows` grid a point inside a `width` × `height` box falls in
 * (row-major); -1 outside the box. A scratch card's cover is such a grid, on the web and
 * in the app, so both ask this one function which cell a finger is on.
 */
export function gridCellAt(x: number, y: number, width: number, height: number, columns: number, rows: number): number {
  if (width <= 0 || height <= 0 || x < 0 || y < 0 || x >= width || y >= height) return -1;
  return Math.floor((y / height) * rows) * columns + Math.floor((x / width) * columns);
}

/**
 * The prize's id as part of the coupon ledger's `source_id`:
 * `<campaign id>:<slice id>`. Which prize a shopper won is therefore read back
 * from their assignment — the ledger is the record, no table of plays exists.
 */
export function gameSourceId(campaignId: string, sliceId: string): string {
  return `${campaignId}:${sliceId}`;
}

/** The slice id inside a game `source_id` for `campaignId`; null for anything else. */
export function sliceIdOfGameSource(campaignId: string, sourceId: string): string | null {
  const prefix = `${campaignId}:`;
  if (!sourceId.startsWith(prefix)) return null;
  const sliceId = sourceId.slice(prefix.length);
  return SLICE_ID.test(sliceId) ? sliceId : null;
}

/**
 * What the play endpoint answers.
 *
 * - `won` — `sliceId` is the prize, `code` the shopper's. Nothing remembers a
 *   shopper, so every play is a fresh draw.
 * - `exhausted` — every prize's pool is empty (or the pool the roll chose ran
 *   out between the delivery and the play). Nothing is awarded.
 * - `unavailable` — the campaign is not live, not a game, or its pool is off.
 * - `consent_required` — the shopper did not allow measurement and the
 *   campaign does not play without it (K4).
 * - `email_required` — the game asks for an e-mail address (`requireEmail`) and
 *   the request carried none the sign-up could take. The gate is the SERVER's:
 *   a caller that skips the form gets no code.
 */
export const GAME_PLAY_STATUSES = ['won', 'exhausted', 'unavailable', 'consent_required', 'email_required'] as const;
export type GamePlayStatus = (typeof GAME_PLAY_STATUSES)[number];

export interface GamePlayResult {
  status: GamePlayStatus;
  sliceId: string | null;
  code: string | null;
  expiresAt: string | null;
  /** The pool's own words about the code, in the shopper's language. */
  description: string | null;
}

/** The content key that switches a game on for a shopper who did not allow measurement. */
export const GAME_WITHOUT_CONSENT_KEY = 'allowWithoutConsent';

/** Does this game play for a shopper who did not allow measurement? False unless the merchant said so (K4). */
export function gameAllowsWithoutConsent(content: unknown): boolean {
  return isRecord(content) && content[GAME_WITHOUT_CONSENT_KEY] === true;
}

/** Does the game ask for an e-mail address before it plays? */
export function gameRequiresEmail(content: unknown): boolean {
  return isRecord(content) && content.requireEmail === true;
}

/**
 * The e-mail gate's marketing permission.
 *
 * The address a game asks for is collected to GIVE THE PRIZE. A marketing permission is a
 * different thing — it cannot be a condition of the prize (KVKK art. 5/6 and the Ticaret
 * Yönetmeliği: consent given for the price of a service is not free) — so it is its own tick,
 * beside the address, OFF until the shopper ticks it, and the play body carries it ONLY when
 * ticked. The server never derives a permission from playing or from giving an address.
 *
 * The WORDING of the tick is the campaign's (`marketingConsentText`, a `LocalizedText`) or the
 * platform's default (`game.marketingConsent`): the server stores ITS OWN copy of that wording as
 * the proof (`gameMarketingConsentText`), never a text the request carries — a caller could send
 * any sentence and have it recorded as what a shopper agreed to.
 */
export const GAME_MARKETING_CONSENT_TEXT_KEY = 'marketingConsentText';

/**
 * The permission's half of a play body, for a tick the shopper ticked: `marketingConsent: true` and
 * nothing else. Nothing at all when the tick was not ticked. One function for the page and the app,
 * so the two send the same bytes.
 */
export function gameMarketingConsentFields(ticked: boolean | null | undefined): { marketingConsent?: true } {
  return ticked === true ? { marketingConsent: true } : {};
}

/**
 * Did a play body carry a marketing permission? Only an explicit `marketingConsent: true`: anything
 * else (absent, `"true"`, `1`) is "not ticked". Read by the API; the same rule that
 * `gameMarketingConsentFields` writes.
 */
export function gameMarketingConsentGiven(body: { marketingConsent?: unknown }): boolean {
  return body.marketingConsent === true;
}

/**
 * The result sentence with `{game.prize}`, `{game.code}` and `{game.expiresAt}`
 * filled. A token with no value stays as typed — the renderer shows no code
 * rather than an empty gap only when the result really has none, which a `won`
 * answer never lacks.
 */
export function fillGameResult(
  template: string,
  values: Partial<Record<GameResultToken, string | null | undefined>>,
): string {
  return template.replace(/\{(game\.(?:prize|code|expiresAt))\}/g, (whole, name: GameResultToken) => {
    const value = values[name];
    return value === null || value === undefined || value === '' ? whole : value;
  });
}

/**
 * Do the merchant's own result words (title and sentence) put the code where THEY want it
 * (`{game.code}`)? Then the code is drawn there, once, as the framed code box; if not it is a block
 * under the words. ONE rule for the page and the app: a result never says the code in its sentence and
 * again in a box beneath it.
 */
export function gameResultSaysCode(...words: Array<string | null | undefined>): boolean {
  return words.some((text) => typeof text === 'string' && text.indexOf('{game.code}') !== -1);
}

// ===========================================
// THE E-MAIL ADDRESS A GAME ASKS FOR
// ===========================================

const GAME_EMAIL_LOCAL_MAX = 64;
const GAME_EMAIL_MAX = 254;
/** The address characters RFC 5322 calls `atext` (markup characters are not among them), letters of any script. */
const GAME_EMAIL = /^[\p{L}\p{N}.!#$%&'*+/=?^_`{|}~-]+@[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?(?:\.[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?)+$/u;

/**
 * The address a game's play takes, normalised (trimmed, lower-cased), or null when it is not an
 * address. ONE function for the page, the app and the API: the first two refuse a bad address before
 * it leaves the device, the API refuses the same ones when the form is skipped. An address with markup
 * in it (`<script>…@x.com`) is not an address.
 */
export function normalizeGameEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length === 0 || email.length > GAME_EMAIL_MAX) return null;
  if (!GAME_EMAIL.test(email)) return null;
  const at = email.lastIndexOf('@');
  if (at < 1 || at > GAME_EMAIL_LOCAL_MAX) return null;
  if (email.includes('..') || email.startsWith('.') || email.slice(0, at).endsWith('.')) return null;
  return email;
}

// ===========================================
// THE LOOK: ONE READER OF THE GAME STYLE KEYS
// ===========================================

export const GAME_FONT_FAMILIES = ['inherit', 'sans', 'serif', 'rounded', 'mono'] as const;
export type GameFontFamily = (typeof GAME_FONT_FAMILIES)[number];
/** The CSS stack each `fontFamily` keyword stands for (web). `inherit` is the page's own face, the look before the key existed. */
export const GAME_FONT_STACKS: Readonly<Record<Exclude<GameFontFamily, 'inherit'>, string>> = {
  sans: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  serif: "ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif",
  rounded: "ui-rounded, 'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Quicksand, Nunito, system-ui, sans-serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
};
export const GAME_ANIMATIONS = ['none', 'fade', 'scale', 'slide'] as const;
export type GameAnimation = (typeof GAME_ANIMATIONS)[number];
export const GAME_LAYOUTS = ['stacked', 'side'] as const;
export type GameLayout = (typeof GAME_LAYOUTS)[number];
export const GAME_COVER_PATTERNS = ['grid', 'foil', 'dots', 'plain'] as const;
export type GameCoverPattern = (typeof GAME_COVER_PATTERNS)[number];
export const GAME_BRUSH_SIZES = ['small', 'medium', 'large'] as const;
export type GameBrushSize = (typeof GAME_BRUSH_SIZES)[number];
export const GAME_RIBBONS = ['auto', 'gold', 'white', 'dark'] as const;
export type GameRibbon = (typeof GAME_RIBBONS)[number];
export const GAME_OPEN_STYLES = ['lift', 'pop', 'burst'] as const;
export type GameOpenStyle = (typeof GAME_OPEN_STYLES)[number];
export const GAME_BOX_SIZES = ['small', 'medium', 'large'] as const;
export type GameBoxSize = (typeof GAME_BOX_SIZES)[number];
export const GAME_SLICE_TEXT_MODES = ['auto', 'light', 'dark'] as const;
export type GameSliceTextMode = (typeof GAME_SLICE_TEXT_MODES)[number];
export const GAME_POINTER_POSITIONS = ['top', 'right'] as const;
export type GamePointerPosition = (typeof GAME_POINTER_POSITIONS)[number];

/** The pixel size of a gift box per `boxSize` (the width; the height follows 170/160). */
export const GAME_BOX_PIXELS: Readonly<Record<GameBoxSize, number>> = { small: 128, medium: 160, large: 200 };
/** The cells a brush clears around the point it is on, as a radius in px (the scratch card's grid). */
export const GAME_BRUSH_PIXELS: Readonly<Record<GameBrushSize, number>> = { small: 8, medium: 14, large: 22 };

/** What a game draws, read from its `stylesJson` with every default the catalogue (`./game-styles`) states. */
export interface GameLook {
  fontFamily: GameFontFamily;
  layout: GameLayout;
  animation: GameAnimation;
  /** px; null follows the brand's corner (`--selwise-radius-sm`). */
  buttonRadius: number | null;
  wheel: {
    size: number;
    borderWidth: number;
    /** A colour string as stored (hex or `var(--token, hex)`); the button colour when none is set. */
    borderColor: string;
    pegs: boolean;
    hubColor: string;
    pointerColor: string;
    pointerPosition: GamePointerPosition;
    sliceText: GameSliceTextMode;
    /** px in the wheel's own 224-unit box scale at 280px (so it grows with the wheel); null: sized from the label. */
    sliceFontSize: number | null;
    spinMs: number;
    turns: number;
  };
  card: {
    coverColor: string;
    coverPattern: GameCoverPattern;
    brush: GameBrushSize;
    /** 0.3..0.8: the share rubbed away at which the rest goes. */
    revealShare: number;
    prizeBackground: string;
    prizeTextColor: string;
    prizeFontSize: number;
    height: number;
  };
  box: {
    color: string;
    ribbon: GameRibbon;
    openStyle: GameOpenStyle;
    badgeColor: string;
    badgeTextColor: string;
    size: GameBoxSize;
  };
}

function pickOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

/** `'280px'`, `'280'` or 280 as a number inside [min, max]; the fallback for anything else. */
function pixelsOf(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number.parseFloat(value) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/** `'4.2s'`, `'4200ms'` or 4200 as milliseconds. */
function millisecondsOf(value: unknown, fallback: number): number {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.min(12000, Math.max(1500, value)) : fallback;
  if (typeof value !== 'string') return fallback;
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n)) return fallback;
  const ms = /ms\s*$/i.test(value) ? n : n < 100 ? n * 1000 : n;
  return Math.min(12000, Math.max(1500, ms));
}

function colorOf(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}

function flagOf(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

/**
 * The look of a game, with the colours that "follow" another resolved: an empty ring, pointer, cover
 * or box colour is the BUTTON colour (the accent the three games were always painted with), an empty
 * prize background is the window's, an empty prize text is the window's text. The widget and the app
 * both read this, so a default means the same thing on both and a value the catalogue does not offer
 * is the default, never a broken surface.
 */
export function resolveGameLook(styles: unknown): GameLook {
  const bag = isRecord(styles) ? styles : {};
  const accent = colorOf(bag.buttonColor, '#111827');
  const surface = colorOf(bag.backgroundColor, '#ffffff');
  const text = colorOf(bag.textColor, '#111827');
  const radius = bag.buttonRadius;
  return {
    fontFamily: pickOf(bag.typeface, GAME_FONT_FAMILIES, 'inherit'),
    layout: pickOf(bag.contentLayout, GAME_LAYOUTS, 'stacked'),
    animation: pickOf(bag.animation, GAME_ANIMATIONS, 'scale'),
    buttonRadius: radius === undefined || radius === 'theme' || radius === '' ? null : pixelsOf(radius, 8, 0, 999),
    wheel: {
      size: pixelsOf(bag.wheelSize, 280, 180, 340),
      borderWidth: pixelsOf(bag.wheelBorderWidth, 0, 0, 16),
      borderColor: colorOf(bag.wheelBorderColor, accent),
      pegs: flagOf(bag.wheelPegs, false),
      hubColor: colorOf(bag.wheelHubColor, '#ffffff'),
      pointerColor: colorOf(bag.pointerColor, accent),
      pointerPosition: pickOf(bag.pointerPosition, GAME_POINTER_POSITIONS, 'top'),
      sliceText: pickOf(bag.sliceTextMode, GAME_SLICE_TEXT_MODES, 'auto'),
      sliceFontSize: bag.sliceFontSize === 'auto' || bag.sliceFontSize === undefined || bag.sliceFontSize === '' ? null : pixelsOf(bag.sliceFontSize, 12, 8, 24),
      spinMs: millisecondsOf(bag.spinDuration, 4200),
      turns: Math.round(pixelsOf(bag.spinTurns, 5, 2, 12)),
    },
    card: {
      coverColor: colorOf(bag.coverColor, accent),
      coverPattern: pickOf(bag.coverPattern, GAME_COVER_PATTERNS, 'grid'),
      brush: pickOf(bag.brushSize, GAME_BRUSH_SIZES, 'medium'),
      revealShare: pixelsOf(bag.revealThreshold, 50, 30, 80) / 100,
      prizeBackground: colorOf(bag.prizeBackgroundColor, surface),
      prizeTextColor: colorOf(bag.prizeTextColor, text),
      prizeFontSize: pixelsOf(bag.prizeFontSize, 24, 14, 44),
      height: pixelsOf(bag.cardHeight, 140, 100, 260),
    },
    box: {
      color: colorOf(bag.boxColor, accent),
      ribbon: pickOf(bag.boxRibbon, GAME_RIBBONS, 'auto'),
      openStyle: pickOf(bag.openAnimation, GAME_OPEN_STYLES, 'lift'),
      badgeColor: colorOf(bag.prizeBadgeColor, '#ffffff'),
      badgeTextColor: colorOf(bag.prizeBadgeTextColor, '#111827'),
      size: pickOf(bag.boxSize, GAME_BOX_SIZES, 'medium'),
    },
  };
}

/** The ribbon's colour for a box whose body is `accent`: `auto` is gold on a dark box and dark on a light one. */
export function gameRibbonColor(ribbon: GameRibbon, accent: string): string {
  if (ribbon === 'gold') return '#f59e0b';
  if (ribbon === 'white') return '#ffffff';
  if (ribbon === 'dark') return '#111827';
  return readableOn(accent) === '#ffffff' ? '#f59e0b' : '#111827';
}

/** What a slice's label is painted with: its mode's colour, or whichever reads on the slice. */
export function gameSliceTextColor(mode: GameSliceTextMode, background: string): string {
  if (mode === 'light') return '#ffffff';
  if (mode === 'dark') return '#111827';
  return readableOn(background);
}

/**
 * Whether a wheel label starts at the rim and reads inwards, so it stands upright with the wheel at rest.
 * `middleDegrees` is the slice's middle, clockwise from the top. A label runs along the slice's radius:
 * "from the hub outwards" reads left to right on the right half and upside down on the left half
 * (180–360°). The widget's SVG wheel and the app's native wheel both ask this one question.
 */
export function wheelLabelFlipped(middleDegrees: number): boolean {
  return (((middleDegrees % 360) + 360) % 360) > 180;
}

/**
 * A wheel label cut into at most `maxLines` lines of about `perLine` characters, at word breaks where it
 * can (a long single word is cut). The old wheel kept 13 characters and an ellipsis, so a 40-character
 * prize name read "Ücretsiz kargo (…"; this keeps all of it, on up to three lines.
 */
export function wrapGameLabel(label: string, perLine: number, maxLines: number): string[] {
  const words = label.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  const push = () => {
    if (current) lines.push(current);
    current = '';
  };
  for (const word of words) {
    let rest = word;
    while (rest.length > perLine) {
      if (current) push();
      lines.push(rest.slice(0, perLine - 1) + '-');
      rest = rest.slice(perLine - 1);
    }
    if (!current) current = rest;
    else if (current.length + 1 + rest.length <= perLine) current += ` ${rest}`;
    else {
      push();
      current = rest;
    }
  }
  push();
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  const last = kept[maxLines - 1] as string;
  kept[maxLines - 1] = `${last.slice(0, Math.max(1, perLine - 1))}…`;
  return kept;
}

/**
 * The cells a brush stroke from (x0, y0) to (x1, y1) clears, row-major indices into a `columns` × `rows`
 * grid over a `width` × `height` box: the points along the segment at a step finer than a cell, each
 * widened by `radius` (its four neighbours at that distance). A stroke so fast that the pointer jumped
 * several cells between two events used to leave stripes; the line between the two events is cleared now.
 * Shared by the page and the app, like `gridCellAt`.
 */
export function gridCellsAlong(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  width: number,
  height: number,
  columns: number,
  rows: number,
  radius: number,
): number[] {
  if (width <= 0 || height <= 0) return [];
  const step = Math.max(1, Math.min(width / columns, height / rows) / 2);
  const distance = Math.hypot(x1 - x0, y1 - y0);
  const count = Math.max(1, Math.ceil(distance / step));
  const found = new Set<number>();
  for (let i = 0; i <= count; i += 1) {
    const t = i / count;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    for (const [dx, dy] of [[0, 0], [radius, 0], [-radius, 0], [0, radius], [0, -radius]] as const) {
      const cell = gridCellAt(x + dx, y + dy, width, height, columns, rows);
      if (cell >= 0) found.add(cell);
    }
  }
  return [...found];
}
