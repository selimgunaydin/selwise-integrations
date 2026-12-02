// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/coupons.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * Coupon pools: the vocabulary the API, the dashboard and the widget share.
 *
 * What a pool is, in one paragraph: the
 * merchant produces codes on their OWN platform (Selwise never writes to it) and
 * uploads them; Selwise hands each code to one shopper, remembers whom, and when
 * the code turns up on an order counts the use. A `generic` pool is the one code
 * everybody gets ("HOSGELDIN10"); a `unique` pool is a stock of single-use codes.
 *
 * Deliberately dependency-free and its own subpath
 * (`@selwise/widget-contract/coupons`): the dashboard's forms and the API read
 * it, and the widget needs only the normalizer's twin in `dynamic-content`.
 */

/** `unique` = a stock of single-use codes; `generic` = one code for everybody. */
export const COUPON_POOL_KINDS = ['unique', 'generic'] as const;
export type CouponPoolKind = (typeof COUPON_POOL_KINDS)[number];

export function isCouponPoolKind(value: unknown): value is CouponPoolKind {
  return typeof value === 'string' && (COUPON_POOL_KINDS as readonly string[]).includes(value);
}

/**
 * Where a code stands. `available` has never been handed out; `assigned` has,
 * and nothing has used it yet; `redeemed` came back on an order; `expired` is
 * past the pool's window without being used; `void` was withdrawn by hand.
 * A `generic` pool's single code stays `available` for good — it is never
 * consumed, only handed out again.
 */
export const COUPON_CODE_STATUSES = ['available', 'assigned', 'redeemed', 'expired', 'void'] as const;
export type CouponCodeStatus = (typeof COUPON_CODE_STATUSES)[number];

/**
 * What asked for the code. `campaign` and `scenario_delivery` are the two
 * surfaces that exist today; `game` is reserved for the gamification campaign
 * types, which call the same claim service; `message` is a send (email, SMS,
 * WhatsApp) that put the code into its text.
 */
export const COUPON_SOURCE_KINDS = ['campaign', 'scenario_delivery', 'message', 'game', 'manual'] as const;
export type CouponSourceKind = (typeof COUPON_SOURCE_KINDS)[number];

export const COUPON_CODE_MAX_LENGTH = 64;
export const COUPON_POOL_NAME_MAX_LENGTH = 150;
export const COUPON_POOL_NOTE_MAX_LENGTH = 500;
export const COUPON_POOL_TEXT_MAX_LENGTH = 300;
/** One upload's ceiling. A merchant with more splits the file: the request is bounded, not the pool. */
export const COUPON_UPLOAD_MAX_CODES = 100_000;
/** A pool running below this many unclaimed codes warns the merchant, unless the pool sets its own. */
export const COUPON_POOL_LOW_THRESHOLD_DEFAULT = 20;

/**
 * Characters a code may hold: letters, digits and the punctuation platforms
 * generate. No whitespace (normalization removes it), and never `{`, `}`, `<`,
 * `>`, quotes or backslash — a code is printed into a campaign's words and an
 * e-mail, and it must not be able to say anything but itself.
 */
const COUPON_CODE_PATTERN = /^[\p{L}\p{N}_\-./:+=#@!*$%&~]+$/u;

/** Whitespace of every kind, and the zero-width characters a spreadsheet leaves behind. */
const COUPON_CODE_STRIP = /[\s​-‍﻿]+/g;

/**
 * The form a code is MATCHED in: upper case, no whitespace. The one definition
 * — the SQL that backfills `orders.coupon_code` restates it
 * (`regexp_replace(upper(...), '[\s​-‍﻿]+', '', 'g')`), and
 * `coupons.spec.ts` holds the two together on the cases that matter.
 *
 * `null` for anything that is not a code: not a string, empty after cleaning,
 * longer than a column holds or carrying a character a code may not.
 */
export function normalizeCouponCode(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const cleaned = String(value).replace(COUPON_CODE_STRIP, '').toUpperCase();
  if (!cleaned || cleaned.length > COUPON_CODE_MAX_LENGTH) return null;
  return COUPON_CODE_PATTERN.test(cleaned) ? cleaned : null;
}

/**
 * The code an order's metadata names, normalized: `couponCode` first, then
 * `coupon` — the two keys every order writer knows, and the pair the segment
 * condition `couponOrders` read before `orders.coupon_code` existed. The first
 * one that IS a code wins, so a store that sends `coupon: ""` beside a real
 * `couponCode` (or the reverse) still has its code.
 */
export function couponCodeOfOrderMetadata(metadata: unknown): string | null {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) return null;
  const bag = metadata as Record<string, unknown>;
  return normalizeCouponCode(bag.couponCode) ?? normalizeCouponCode(bag.coupon);
}

/** Why an uploaded line is not a code, for the upload's report. */
export type CouponCodeProblem = 'empty' | 'too_long' | 'invalid_characters';

export function couponCodeProblem(value: unknown): CouponCodeProblem | null {
  const cleaned = (typeof value === 'string' || typeof value === 'number' ? String(value) : '')
    .replace(COUPON_CODE_STRIP, '');
  if (!cleaned) return 'empty';
  if (cleaned.length > COUPON_CODE_MAX_LENGTH) return 'too_long';
  return COUPON_CODE_PATTERN.test(cleaned.toUpperCase()) ? null : 'invalid_characters';
}

/**
 * The code as a merchant reads it in a list: all but the last four characters
 * hidden. A pool listing is the account's and the codes are the merchant's own,
 * but an assignment list is shown beside who received it, so the code is masked
 * there like the recipient is.
 */
export function maskCouponCode(code: string): string {
  if (code.length <= 4) return '•'.repeat(code.length);
  return `${'•'.repeat(code.length - 4)}${code.slice(-4)}`;
}

/** The content key a campaign names its pool under (`contentJson.couponPoolId`). */
export const CAMPAIGN_COUPON_POOL_KEY = 'couponPoolId';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The pool a campaign's content names, or null — the one reader. */
export function campaignCouponPoolId(content: unknown): string | null {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return null;
  const value = (content as Record<string, unknown>)[CAMPAIGN_COUPON_POOL_KEY];
  return typeof value === 'string' && UUID.test(value) ? value : null;
}

/**
 * What a claim answers, as the widget and the app SDK read it.
 *
 * - `claimed` — `code` is the shopper's. `repeat` is true when this is the code
 *   they already had. `remaining` is how many codes a UNIQUE pool still holds, sent only
 *   to a campaign whose words say `{coupon.remaining}` (a generic pool has no stock to count).
 * - `exhausted` — the pool has nothing left to give. `exhaustedText` is what the
 *   merchant wrote for that moment, in the shopper's language, or null.
 * - `unavailable` — the pool is outside its window, switched off, or not this
 *   surface's. Nothing is said to the shopper.
 */
export const COUPON_CLAIM_STATUSES = ['claimed', 'exhausted', 'unavailable'] as const;
export type CouponClaimStatus = (typeof COUPON_CLAIM_STATUSES)[number];

// ===========================================
// SHOW THE CODE ONCE
// ===========================================

/** The content key of "show the code to a visitor at most once" (`contentJson.couponShowOnce`). */
export const CAMPAIGN_COUPON_SHOW_ONCE_KEY = 'couponShowOnce';

/**
 * Is a visitor shown this campaign's code at most ONCE? ON unless the merchant switched it off:
 * the ledger holds no person, so "once per visitor" cannot be a server rule, and the DEVICE counts
 * instead — the same frequency cap every surface has (`selwise_frequency_caps`: a count per campaign,
 * no id of anyone, which is why it may be kept without analytics consent).
 */
export function campaignCouponShowOnce(content: unknown): boolean {
  if (!content || typeof content !== 'object' || Array.isArray(content)) return true;
  return (content as Record<string, unknown>)[CAMPAIGN_COUPON_SHOW_ONCE_KEY] !== false;
}

/**
 * The campaign's frequency cap with "show the code once" folded in: a lifetime total of ONE, never
 * more than the merchant's own total. Applied where the campaign leaves the API (`presentPublicEntity`),
 * so the storefront widget, the app SDK and a scenario's delivery all enforce the same count; a
 * campaign that says no coupon, or whose merchant switched the setting off, is returned untouched.
 */
export function frequencyCapWithCouponOnce<T extends object>(
  cap: T | null | undefined,
  content: unknown,
  saysCoupon: boolean,
): T | { total: number } | null | undefined {
  if (!saysCoupon || !campaignCouponShowOnce(content)) return cap;
  const own = (cap as { total?: unknown } | null | undefined)?.total;
  const total = typeof own === 'number' && Number.isFinite(own) ? Math.min(own, 1) : 1;
  return { ...(cap ?? {}), total } as T & { total: number };
}

// ===========================================
// THE CODE'S BOX
// ===========================================

/** The content key of the code box's settings (`contentJson.couponBox`), one object for every campaign type. */
export const CAMPAIGN_COUPON_BOX_KEY = 'couponBox';

export const COUPON_BOX_FRAMES = ['dashed', 'solid', 'filled', 'none'] as const;
export type CouponBoxFrame = (typeof COUPON_BOX_FRAMES)[number];
export const COUPON_BOX_SIZES = ['small', 'medium', 'large'] as const;
export type CouponBoxSize = (typeof COUPON_BOX_SIZES)[number];
export const COUPON_BOX_FONTS = ['mono', 'inherit'] as const;
export type CouponBoxFont = (typeof COUPON_BOX_FONTS)[number];

export const COUPON_BOX_LABEL_MAX_LENGTH = 40;
export const COUPON_BOX_RADIUS_MAX = 32;
export const COUPON_BOX_LETTER_SPACING_MAX = 8;

/**
 * What a campaign's code looks like and offers. ONE object for every campaign type (a popup, a bar,
 * a card, a game's result…): the code in `{coupon.code}` is framed, a "Copy" button sits beside it
 * and, where the platform can, an "Apply to cart" button under it. The widget draws it
 * (`modules/renderer/utils/coupon-box.ts`), the app SDK draws the same settings natively, and the
 * dashboard edits it in the campaign's content tab; this table is the only list.
 *
 * An empty colour or label means "follow the channel's brand" / "the widget's own word in the
 * shopper's language" (`coupon.*` in `shopper-strings`), never a literal. `radius: null` follows
 * the brand's corner.
 */
export interface CouponBoxSettings {
  /** Frame the code. Off: the code stays plain text (and the buttons, if on, still sit beside it). */
  enabled: boolean;
  frame: CouponBoxFrame;
  size: CouponBoxSize;
  font: CouponBoxFont;
  /** px, 0..32; `null` follows the brand's corner (`--selwise-radius-sm`). */
  radius: number | null;
  /** px, 0..8. */
  letterSpacing: number;
  textColor: string;
  backgroundColor: string;
  borderColor: string;
  copy: boolean;
  apply: boolean;
  buttonColor: string;
  buttonTextColor: string;
  copyLabel: string;
  copiedLabel: string;
  applyLabel: string;
  appliedLabel: string;
  handedOverLabel: string;
  rejectedLabel: string;
}

export const COUPON_BOX_DEFAULTS: Readonly<CouponBoxSettings> = Object.freeze({
  enabled: true,
  frame: 'dashed',
  size: 'medium',
  font: 'mono',
  radius: null,
  letterSpacing: 1,
  textColor: '',
  backgroundColor: '',
  borderColor: '',
  copy: true,
  apply: false,
  buttonColor: '',
  buttonTextColor: '',
  copyLabel: '',
  copiedLabel: '',
  applyLabel: '',
  appliedLabel: '',
  handedOverLabel: '',
  rejectedLabel: '',
});

/** The label fields, with the `shopper-strings` key each falls back to. */
export const COUPON_BOX_LABEL_FIELDS = [
  ['copyLabel', 'coupon.copy'],
  ['copiedLabel', 'coupon.copied'],
  ['applyLabel', 'coupon.apply'],
  ['appliedLabel', 'coupon.applied'],
  ['handedOverLabel', 'coupon.handedOver'],
  ['rejectedLabel', 'coupon.rejected'],
] as const;

export const COUPON_BOX_COLOR_FIELDS = ['textColor', 'backgroundColor', 'borderColor', 'buttonColor', 'buttonTextColor'] as const;

/** A hex colour, or the brand-token form the dashboard's colour control writes while a field follows the brand. */
const COLOR_PATTERN = /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|var\(--selwise-[a-z0-9-]+, ?#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\))$/i;

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/**
 * The box settings of a campaign's content, tolerant of anything: an unknown key is dropped, a bad
 * value takes its default, a colour is a hex colour, a brand-token `var(--selwise-x, #hex)` or empty
 * (nothing a stylesheet could be made to say — it is written into the surface's own CSS). Pass the content OR the `couponBox` object.
 */
export function normalizeCouponBox(value: unknown): CouponBoxSettings {
  let raw: unknown = value;
  if (raw && typeof raw === 'object' && !Array.isArray(raw) && CAMPAIGN_COUPON_BOX_KEY in (raw as object)) {
    raw = (raw as Record<string, unknown>)[CAMPAIGN_COUPON_BOX_KEY];
  }
  const record = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const color = (key: string): string => {
    const v = typeof record[key] === 'string' ? (record[key] as string).trim() : '';
    return COLOR_PATTERN.test(v) ? v : '';
  };
  const label = (key: string): string =>
    typeof record[key] === 'string' ? (record[key] as string).trim().slice(0, COUPON_BOX_LABEL_MAX_LENGTH) : '';
  const bool = (key: keyof CouponBoxSettings, fallback: boolean): boolean =>
    typeof record[key] === 'boolean' ? (record[key] as boolean) : fallback;
  const radius = record.radius === null || record.radius === undefined || record.radius === '' ? null : clampNumber(record.radius, 0, COUPON_BOX_RADIUS_MAX, 0);
  return {
    enabled: bool('enabled', COUPON_BOX_DEFAULTS.enabled),
    frame: pick(record.frame, COUPON_BOX_FRAMES, COUPON_BOX_DEFAULTS.frame),
    size: pick(record.size, COUPON_BOX_SIZES, COUPON_BOX_DEFAULTS.size),
    font: pick(record.font, COUPON_BOX_FONTS, COUPON_BOX_DEFAULTS.font),
    radius,
    letterSpacing: clampNumber(record.letterSpacing, 0, COUPON_BOX_LETTER_SPACING_MAX, COUPON_BOX_DEFAULTS.letterSpacing),
    textColor: color('textColor'),
    backgroundColor: color('backgroundColor'),
    borderColor: color('borderColor'),
    copy: bool('copy', COUPON_BOX_DEFAULTS.copy),
    apply: bool('apply', COUPON_BOX_DEFAULTS.apply),
    buttonColor: color('buttonColor'),
    buttonTextColor: color('buttonTextColor'),
    copyLabel: label('copyLabel'),
    copiedLabel: label('copiedLabel'),
    applyLabel: label('applyLabel'),
    appliedLabel: label('appliedLabel'),
    handedOverLabel: label('handedOverLabel'),
    rejectedLabel: label('rejectedLabel'),
  };
}

/**
 * Is the stored `couponBox` something to keep? Used on SAVE: an object whose every field equals the
 * default is not stored at all, so a campaign that never touched the box stays byte-identical.
 */
export function couponBoxIsDefault(value: unknown): boolean {
  const normalized = normalizeCouponBox(value);
  return (Object.keys(COUPON_BOX_DEFAULTS) as Array<keyof CouponBoxSettings>).every(
    (key) => normalized[key] === COUPON_BOX_DEFAULTS[key],
  );
}

// ===========================================
// A CODE NOT YET CLAIMED
// ===========================================

/**
 * What stands in for the code between "the surface is drawn" and "the surface is SHOWN".
 *
 * A code is claimed when its surface is shown, not when the page loads (an exit popup nobody
 * triggers must not spend a code), but the surface's words need a code to be said and are filled
 * before the draw. So the draw says these two strings, and the renderer swaps them for the real
 * code and its end date when the claim lands (`core/coupon-claim.ts`, `renderer/utils/coupon-box.ts`).
 * Plain ASCII letters and digits on purpose: they survive an HTML sanitizer, a URL and a CSS
 * `text-transform` unchanged, and no real code a pool accepts is likely to be them.
 */
export const COUPON_SENTINEL_CODE = 'SWCOUPONCODE7F3A9C';
/** A fixed instant: formatted by the same `Intl` call as the real end date, so the stand-in is found in the text exactly. */
export const COUPON_SENTINEL_EXPIRES_AT = '2099-12-31T12:00:00.000Z';
/**
 * The stand-in for `{coupon.remaining}`: formatted by the same `Intl` call as the real count, so it is
 * found in the words exactly as the resolver printed it. Seven digits, so no real stock can read as it.
 */
export const COUPON_SENTINEL_REMAINING = 7777777;

/** The count of codes left as a shopper reads it, in the shopper's number format. */
export function couponRemainingText(remaining: number, locale: string | null | undefined): string {
  try {
    return new Intl.NumberFormat(locale || undefined).format(remaining);
  } catch {
    // error-surface: a locale Intl refuses still prints a plain number
    return String(remaining);
  }
}
