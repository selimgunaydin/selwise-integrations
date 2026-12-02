// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/tracking-contract/src/shared-cart.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/tracking-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * A shared basket — the short link `?sw_cart=<key>` a shopper sends to somebody
 * else, and what that link may carry.
 *
 * ## Why this is one file
 *
 * Four readers agree on it: the API that stores the lines (bounds, key shape),
 * the storefront widget that reads a basket and later puts it into another one,
 * the app SDK that does the same from a deep link, and the consent list that
 * names the events. A bound written in two places is a basket the API accepts
 * and the widget cannot read. Deliberately dependency-free and a subpath of its
 * own (`@selwise/tracking-contract/shared-cart`): the entry may not import this
 * package's barrel, and the app SDK vendors this file verbatim. Its WORDS are the widget's dictionary's
 * (`@selwise/locale-contract/shopper-strings`, `sharedCart.*`), like every phrase a shopper reads.
 *
 * ## What a line is — and is not
 *
 * `{ code, quantity }`. `code` is what THE STORE'S OWN BASKET accepts
 * for the line (Akinon's numeric variant pk, Shopify's variant id, IdeaSoft's
 * product id — the code `POST` to the basket takes, `basketCode` in the widget):
 * the link is opened on the same store, so the code that went in is the code
 * that goes in again, with no catalogue lookup between. NO text of the sender's
 * is stored or shown: a line the catalogue does not know is named by the
 * dictionary ("Product"), never by a string a stranger wrote into a link (it was
 * `title`, and it drew a sender's sentence in the store's own card). NOTHING about
 * the sender is stored — no visitor id, no session, no price (the recipient sees
 * the current price) and no coupon.
 */

/** The query parameter the link carries. */
export const SHARED_CART_PARAM = 'sw_cart';

/** What a key is made of: no `0 1 i l o`, so it survives being read aloud or retyped. */
export const SHARED_CART_KEY_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // gitleaks:allow (the key alphabet, not a credential)
export const SHARED_CART_KEY_LENGTH = 10;
/** The only shape a key may have — anything else names no basket and is not asked of the database. */
export const SHARED_CART_KEY_PATTERN = /^[a-hj-km-np-z2-9]{10}$/;

export const SHARED_CART_BOUNDS = {
  /** A basket's lines. A real one is a handful; the cap keeps a stored row small. */
  maxLines: 30,
  /** Units of one line. One request carries the whole quantity, so this is a sanity bound, not a loop count. */
  maxQuantity: 99,
  /** The code's own bound: the same as a product code anywhere else (`SITE_USER_ID_MAX_LENGTH` is the person's). */
  codeMax: 128,
  /** How long a link works unless the campaign says otherwise (`SHARE_CART_EXPIRY_DAYS`). */
  ttlDays: 30,
  /** How long an ended row is still kept so the link says "expired" rather than "unknown". */
  expiredKeepDays: 30,
} as const;

/**
 * The events a shared basket writes. They are the surface's own outcomes and are
 * never an order owner: an order that comes of a shared basket is written to
 * nobody's campaign (`OWN_OUTCOME_EVENTS`; analytics.md → "A contact campaign
 * owns no order" is the rule's twin). All three are `marketing` events
 * (`CONSENT_EVENT_CATEGORIES`): what a surface did and how a shopper answered.
 */
export const SHARED_CART_EVENTS = {
  /** The sender made a link. */
  shared: 'cart_shared',
  /** The link was opened (the recipient's page view of it). */
  opened: 'shared_cart_opened',
  /** The recipient's lines went into their basket; the metadata says how many. */
  added: 'shared_cart_added',
} as const;

export interface SharedCartLine {
  code: string;
  quantity: number;
}

/**
 * The lines of a basket, cleaned: codes trimmed and bounded, a quantity clamped
 * to `1..maxQuantity`, a line with no usable code dropped, the same code merged
 * into one line (any other field a caller sent is not read). Order is the
 * basket's. `null` when the input is not a list at all; an EMPTY list is a
 * basket with nothing to share.
 *
 * Never throws and never trusts its input: it reads what an API body, a stored
 * JSON column and an old widget's cart each hand it.
 */
export function normalizeSharedCartLines(input: unknown): SharedCartLine[] | null {
  if (!Array.isArray(input)) return null;
  const byCode = new Map<string, SharedCartLine>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const record = raw as Record<string, unknown>;
    const code =
      typeof record.code === 'string' || typeof record.code === 'number' ? String(record.code).trim() : '';
    if (!code || code.length > SHARED_CART_BOUNDS.codeMax) continue;
    const asked = typeof record.quantity === 'number' ? Math.floor(record.quantity) : Number.NaN;
    const quantity = Math.min(SHARED_CART_BOUNDS.maxQuantity, Math.max(1, Number.isFinite(asked) ? asked : 1));
    const known = byCode.get(code);
    if (known) known.quantity = Math.min(SHARED_CART_BOUNDS.maxQuantity, known.quantity + quantity);
    else byCode.set(code, { code, quantity });
  }
  return Array.from(byCode.values());
}

/**
 * Whether a basket fits a link, BEFORE it is cleaned: more lines than a link holds, or a line
 * above the quantity bound, is refused out loud ("your basket is too big to share") — cleaning
 * would silently hand the recipient a smaller basket than the one that was shared.
 */
export function sharedCartExceedsBounds(input: unknown): boolean {
  if (!Array.isArray(input)) return false;
  const units = new Map<string, number>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const record = raw as Record<string, unknown>;
    const code = typeof record.code === 'string' || typeof record.code === 'number' ? String(record.code).trim() : '';
    if (!code || code.length > SHARED_CART_BOUNDS.codeMax) continue;
    const quantity = typeof record.quantity === 'number' && Number.isFinite(record.quantity) ? Math.floor(record.quantity) : 1;
    units.set(code, (units.get(code) ?? 0) + Math.max(1, quantity));
  }
  if (units.size > SHARED_CART_BOUNDS.maxLines) return true;
  return Array.from(units.values()).some((quantity) => quantity > SHARED_CART_BOUNDS.maxQuantity);
}

/** A key as the link wrote it (lower-cased, trimmed), or null when it cannot be one. */
export function sharedCartKeyOf(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase();
  if (SHARED_CART_KEY_PATTERN.test(key)) return key;
  // A chat app, a sentence or a message ending "…?sw_cart=KEY." puts punctuation, an emoji or an invisible character right behind
  // the link, and the address bar hands it over with the parameter. The key has a fixed length, so what follows it is not part of
  // it — unless it is a letter or a digit, which makes the value a longer word that names no basket.
  const run = SHARED_CART_KEY_PATTERN.source.slice(1, -1);
  const lead = new RegExp(`^(${run})(?![a-z0-9])`).exec(key);
  return lead?.[1] ?? null;
}

/**
 * The address to hand over: the store's own origin, the home page, the one
 * parameter. The landing reader runs on every page the widget does, so the
 * link needs no knowledge of the store's routes.
 */
export function sharedCartLink(origin: string, key: string): string {
  return `${origin.replace(/\/+$/, '')}/?${SHARED_CART_PARAM}=${encodeURIComponent(key)}`;
}
