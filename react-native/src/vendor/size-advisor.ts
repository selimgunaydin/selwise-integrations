// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/size-advisor.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * SIZE ADVISOR — the channel's switch, where its button sits, how it looks and what it says.
 *
 * Two files: THIS one is what every client reads (the storefront widget, the app SDK — vendored —
 * and the dashboard): the vocabulary, the look's field table, the readers of the `/config` block, the
 * cart decision and the cut rules. `size-advisor-settings.ts` is what writes and judges the STORED
 * settings (the API and the dashboard), which hold the words in every language and the cut rules.
 *
 * The CHARTS are the account's library (`size-chart.ts`); this is the channel's
 * decision to use them, and the one fact the widget needs before it downloads
 * anything: is the button on, and next to what.
 *
 * ## Placement
 *
 * The button sits beside the store's OWN size picker, found by a CSS selector the
 * merchant points at in the visual editor (`selector`, with the ladder's
 * `fallbackSelectors` for a theme that renders the picker differently on a
 * phone). A selector is required: the advisor guesses nothing about someone
 * else's markup, and a button drawn in the wrong place is worse than none. An
 * app has no selector — the SDK draws it where the host mounted
 * `<SelwiseSizeAdvisor>`, beside its own size picker — so the fields below are hidden on an app channel
 * (`channel-fields`).
 *
 * ## Look
 *
 * What the button and the window look like is `SIZE_ADVISOR_FIELDS` — ONE list, read by the
 * dashboard (what to draw, in which group), by the widget (`sizeAdvisorCssVars`, every field is
 * painted by the stylesheet through its custom property or data attribute; the spec holds it), by
 * `channel-fields` (what an app does with each) and by the app SDK. A colour is a literal, or a
 * brand token (`brand`, `brand-text`, `surface`, `text`), so a store whose brand changes follows
 * it. `devices.mobile` is a partial layer over the same fields (a phone is a viewport below
 * `MOBILE_MAX_WIDTH`; the widget writes the layer under `MOBILE_MEDIA_QUERY`). The words are
 * `texts`: a missing one is the dictionary's phrase (`size-advisor-strings`).
 *
 * ## The cart
 *
 * "Add this size" is drawn only when the store's basket can really take it
 * (`sizeAdvisorCartMode`): a platform with a handler, or `custom` with the channel's own cart script
 * (`cartScript`, the same kind of script a recommendation strip carries) or an adapter the page
 * registered (`Selwise.cart.register`). Otherwise the window offers to mark the size on the page.
 *
 * ## The cut of a product the feed does not state
 *
 * `fit` (server side only, never in `/config`): a default, rules by category and by product code
 * for a feed with no fit column. The product's own feed value wins over a category rule; a
 * product code the merchant listed wins over the feed (`resolveProductFit`).
 *
 * ## What `/config` carries
 *
 * `ConfigSizeAdvisor`: whether the advisor is ON (module held, switch on, at
 * least one chart exists), where, and how it looks. Nothing about a chart, a product or a
 * shopper — those are one request away, made only when this says `enabled`
 * (performance rule 6: decide, then download).
 *
 * ## The shopper's profile
 *
 * `SIZE_ADVISOR_PROFILE_KEY` is the one device key the advisor owns. It holds the
 * measurements a shopper typed, so it is an IDENTITY key (`storage:keys:check`):
 * written only after analytics consent, never sent anywhere. The events carry
 * the advised size and the chart's id, never a measurement
 * (`SIZE_ADVICE_EVENTS`).
 */

import type { SizeChartProductFit } from './size-chart.js';

export const SIZE_ADVISOR_POSITIONS = ['after', 'before', 'append', 'prepend'] as const;
export type SizeAdvisorPosition = (typeof SIZE_ADVISOR_POSITIONS)[number];

/** `Element.insertAdjacentElement`'s word for a position. */
export const SIZE_ADVISOR_ADJACENT: Readonly<Record<SizeAdvisorPosition, 'beforebegin' | 'afterend' | 'beforeend' | 'afterbegin'>> = {
  before: 'beforebegin',
  after: 'afterend',
  append: 'beforeend',
  prepend: 'afterbegin',
};

/** Every column that stores a selector is `VarChar(255)`; the same bound the other placements keep. */
export const SIZE_ADVISOR_SELECTOR_MAX_LENGTH = 255;
export const SIZE_ADVISOR_FALLBACK_MAX = 4;
export const SIZE_ADVISOR_CART_SCRIPT_MAX_LENGTH = 2000;
export const SIZE_ADVISOR_FIT_CATEGORY_MAX = 30;
export const SIZE_ADVISOR_FIT_PRODUCT_MAX = 200;
export const SIZE_ADVISOR_TEXT_MAX_LENGTH = 160;

// --- the look -------------------------------------------------------------------

export const SIZE_ADVISOR_BUTTON_KINDS = ['outline', 'solid', 'link'] as const;
export const SIZE_ADVISOR_ICONS = ['none', 'ruler'] as const;
export const SIZE_ADVISOR_SHADOWS = ['none', 'sm', 'md', 'lg'] as const;
export const SIZE_ADVISOR_WIDTHS = ['sm', 'md', 'lg'] as const;
export const SIZE_ADVISOR_ANIMATIONS = ['none', 'fade', 'scale', 'slide'] as const;
export const SIZE_ADVISOR_PRESENTATIONS = ['center', 'sheet'] as const;
export const SIZE_ADVISOR_WEIGHTS = ['normal', 'medium', 'semibold', 'bold'] as const;
export const SIZE_ADVISOR_FITS: readonly SizeChartProductFit[] = ['slim', 'regular', 'oversize'];

const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const FUNCTIONAL_COLOR = /^(?:rgb|rgba|hsl|hsla)\(\s*[-0-9.%\s,/a-z]{3,60}\)$/i;
/**
 * A brand token with its literal behind it — what the dashboard's one colour control writes while a field
 * follows the store's brand (`var(--selwise-brand, #111111)`): the storefront paints the published brand, a
 * store with none paints the literal, and an app resolves it against the same theme.
 */
const BRAND_COLOR = /^var\(\s*--selwise-[a-z][a-z0-9-]{0,40}\s*,\s*(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|[a-z]{3,20})\s*\)$/i;

/** A colour a stylesheet may carry: hex, rgb()/hsl(), `transparent`, or a brand token with its literal. Never anything that could close a declaration. */
export function isSafeSizeAdvisorColor(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const text = value.trim();
  if (!text || text.length > 64) return false;
  return text === 'transparent' || HEX_COLOR.test(text) || FUNCTIONAL_COLOR.test(text) || BRAND_COLOR.test(text);
}

export type SizeAdvisorFieldGroup = 'button' | 'dialog';
export type SizeAdvisorFieldControl =
  | { kind: 'color' }
  | { kind: 'number'; min: number; max: number; unit: 'px' | '%' }
  | { kind: 'enum'; options: readonly string[] }
  | { kind: 'boolean' };

/** What an app does with a field, in `channel-fields`' words. */
export type SizeAdvisorAppDecision = 'drawn' | 'adapted' | 'hidden';

export interface SizeAdvisorField {
  group: SizeAdvisorFieldGroup;
  key: string;
  control: SizeAdvisorFieldControl;
  /**
   * How the web widget paints it: `var` a custom property on the root (`--sa-…`), `attr` a `data-sa-<key>`
   * attribute the stylesheet selects on. The spec proves the stylesheet reads every name.
   */
  paint: { via: 'var'; name: string } | { via: 'attr'; name: string };
  /** The stored default's meaning when the field is unset (the stylesheet carries the literal). */
  app: SizeAdvisorAppDecision;
  /** `adapted` / `hidden`: the English sentence for `channel-fields`. */
  appNote?: string;
  /** May the phone layer override it. */
  phone: boolean;
}

const color = (group: SizeAdvisorFieldGroup, key: string, name: string): SizeAdvisorField => ({
  group, key, control: { kind: 'color' }, paint: { via: 'var', name }, app: 'drawn', phone: true,
});
const num = (group: SizeAdvisorFieldGroup, key: string, name: string, min: number, max: number, unit: 'px' | '%' = 'px'): SizeAdvisorField => ({
  group, key, control: { kind: 'number', min, max, unit }, paint: { via: 'var', name }, app: 'drawn', phone: true,
});
const choice = (group: SizeAdvisorFieldGroup, key: string, options: readonly string[], overrides: Partial<SizeAdvisorField> = {}): SizeAdvisorField => ({
  group, key, control: { kind: 'enum', options }, paint: { via: 'attr', name: `data-sa-${key}` }, app: 'drawn', phone: true, ...overrides,
});

/**
 * THE list of the look's controls. Order is the order the dashboard draws them in; `button.*` then `dialog.*`.
 * `overlayColor` + `overlayOpacity` together make the one `--sa-overlay` property (`sizeAdvisorCssVars`).
 */
export const SIZE_ADVISOR_FIELDS: readonly SizeAdvisorField[] = [
  choice('button', 'kind', SIZE_ADVISOR_BUTTON_KINDS, { paint: { via: 'attr', name: 'data-sa-kind' } }),
  { group: 'button', key: 'fullWidth', control: { kind: 'boolean' }, paint: { via: 'attr', name: 'data-sa-full' }, app: 'drawn', phone: true },
  choice('button', 'icon', SIZE_ADVISOR_ICONS, { paint: { via: 'attr', name: 'data-sa-icon' }, app: 'adapted', appNote: 'The app draws a ruler glyph before the text; there is no stylesheet to mask a drawing with.' }),
  color('button', 'textColor', '--sa-btn-color'),
  color('button', 'backgroundColor', '--sa-btn-bg'),
  color('button', 'borderColor', '--sa-btn-border'),
  num('button', 'borderWidth', '--sa-btn-bw', 0, 6),
  num('button', 'radius', '--sa-btn-radius', 0, 40),
  num('button', 'fontSize', '--sa-btn-fs', 10, 24),
  choice('button', 'fontWeight', SIZE_ADVISOR_WEIGHTS, { paint: { via: 'var', name: '--sa-btn-fw' } }),
  num('button', 'paddingY', '--sa-btn-py', 0, 24),
  num('button', 'paddingX', '--sa-btn-px', 0, 48),
  color('dialog', 'backgroundColor', '--sa-bg'),
  color('dialog', 'textColor', '--sa-fg'),
  color('dialog', 'accentColor', '--sa-accent'),
  color('dialog', 'accentTextColor', '--sa-accent-fg'),
  num('dialog', 'radius', '--sa-radius', 0, 32),
  choice('dialog', 'shadow', SIZE_ADVISOR_SHADOWS, { paint: { via: 'attr', name: 'data-sa-shadow' } }),
  color('dialog', 'overlayColor', '--sa-overlay'),
  num('dialog', 'overlayOpacity', '--sa-overlay', 0, 90, '%'),
  choice('dialog', 'width', SIZE_ADVISOR_WIDTHS, { paint: { via: 'attr', name: 'data-sa-width' }, app: 'hidden', appNote: 'An app screen is as wide as the phone: there is no window width to choose.' }),
  choice('dialog', 'animation', SIZE_ADVISOR_ANIMATIONS, { paint: { via: 'attr', name: 'data-sa-anim' }, app: 'adapted', appNote: 'The app uses the platform modal\'s own transition: none and fade play as a fade-less / fading modal, scale and slide as a slide.' }),
  choice('dialog', 'mobilePresentation', SIZE_ADVISOR_PRESENTATIONS, { paint: { via: 'attr', name: 'data-sa-mobile' }, app: 'drawn', phone: false }),
];

export function sizeAdvisorFieldId(field: Pick<SizeAdvisorField, 'group' | 'key'>): string {
  return `${field.group}.${field.key}`;
}

/** A selector as stored or sent: trimmed, within the column's bound; anything else is none. */
export function readSizeAdvisorSelector(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text && text.length <= SIZE_ADVISOR_SELECTOR_MAX_LENGTH ? text : null;
}

/** A stored look: `{ button: { kind: 'solid', radius: 8 }, dialog: { … } }`; an absent key is the default. */
export type SizeAdvisorLook = {
  button: Record<string, string | number | boolean>;
  dialog: Record<string, string | number | boolean>;
};
export const EMPTY_SIZE_ADVISOR_LOOK = (): SizeAdvisorLook => ({ button: {}, dialog: {} });

/** The words an operator may replace; a missing one is the dictionary's. */
export const SIZE_ADVISOR_TEXT_KEYS = ['button', 'title', 'intro', 'submit', 'add'] as const;
export type SizeAdvisorTextKey = (typeof SIZE_ADVISOR_TEXT_KEYS)[number];
/** The words as a shopper reads them: one string per key, resolved to the shopper's language (`/config`). */
export type SizeAdvisorTexts = Partial<Record<SizeAdvisorTextKey, string>>;

export interface SizeAdvisorFitRules {
  /** The cut of a product whose feed says nothing and no rule names. */
  default: SizeChartProductFit | null;
  /** Category paths as the catalogue writes them; a node takes its subtree. */
  categories: { category: string; fit: SizeChartProductFit }[];
  /** A product's own code (item code, SKU or cart code) and its cut. */
  products: { code: string; fit: SizeChartProductFit }[];
}

export const EMPTY_SIZE_ADVISOR_FIT_RULES = (): SizeAdvisorFitRules => ({ default: null, categories: [], products: [] });

/** One stored value held to its field's control; `undefined` when the control refuses it. */
export function readSizeAdvisorFieldValue(field: SizeAdvisorField, raw: unknown): string | number | boolean | undefined {
  const control = field.control;
  if (control.kind === 'color') return isSafeSizeAdvisorColor(raw) ? raw.trim() : undefined;
  if (control.kind === 'number') {
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return undefined;
    return raw >= control.min && raw <= control.max ? Math.round(raw * 10) / 10 : undefined;
  }
  if (control.kind === 'boolean') return typeof raw === 'boolean' ? raw : undefined;
  return typeof raw === 'string' && control.options.includes(raw) ? raw : undefined;
}

/** Read one layer of a look (the base, or the phone's): known keys only, each held to its control. `phoneOnly` keeps the fields a phone may override. */
export function readSizeAdvisorLook(raw: unknown, phoneOnly = false): SizeAdvisorLook {
  const look = EMPTY_SIZE_ADVISOR_LOOK();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return look;
  const record = raw as Record<string, unknown>;
  for (const field of SIZE_ADVISOR_FIELDS) {
    if (phoneOnly && !field.phone) continue;
    const group = record[field.group];
    if (!group || typeof group !== 'object' || Array.isArray(group)) continue;
    const value = readSizeAdvisorFieldValue(field, (group as Record<string, unknown>)[field.key]);
    if (value !== undefined) look[field.group][field.key] = value;
  }
  return look;
}

export function isSizeAdvisorFit(value: unknown): value is SizeChartProductFit {
  return typeof value === 'string' && (SIZE_ADVISOR_FITS as readonly string[]).includes(value);
}

export function readSizeAdvisorFitRules(raw: unknown): SizeAdvisorFitRules {
  const rules = EMPTY_SIZE_ADVISOR_FIT_RULES();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return rules;
  const record = raw as Record<string, unknown>;
  rules.default = isSizeAdvisorFit(record.default) ? record.default : null;
  const seenCategories = new Set<string>();
  if (Array.isArray(record.categories)) {
    for (const entry of record.categories) {
      if (!entry || typeof entry !== 'object') continue;
      const category = typeof (entry as any).category === 'string' ? (entry as any).category.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
      const key = category.toLowerCase();
      if (!category || seenCategories.has(key) || !isSizeAdvisorFit((entry as any).fit)) continue;
      seenCategories.add(key);
      rules.categories.push({ category, fit: (entry as any).fit });
      if (rules.categories.length >= SIZE_ADVISOR_FIT_CATEGORY_MAX) break;
    }
  }
  const seenCodes = new Set<string>();
  if (Array.isArray(record.products)) {
    for (const entry of record.products) {
      if (!entry || typeof entry !== 'object') continue;
      const code = typeof (entry as any).code === 'string' ? (entry as any).code.trim().slice(0, 100) : '';
      if (!code || seenCodes.has(code) || !isSizeAdvisorFit((entry as any).fit)) continue;
      seenCodes.add(code);
      rules.products.push({ code, fit: (entry as any).fit });
      if (rules.products.length >= SIZE_ADVISOR_FIT_PRODUCT_MAX) break;
    }
  }
  return rules;
}

/** The phone's layer over the base: a key the layer carries wins. */
export function mergeSizeAdvisorLook(base: SizeAdvisorLook, layer: SizeAdvisorLook | null | undefined): SizeAdvisorLook {
  if (!layer) return { button: { ...base.button }, dialog: { ...base.dialog } };
  return { button: { ...base.button, ...layer.button }, dialog: { ...base.dialog, ...layer.dialog } };
}

/** The look for a device: the base, with the phone's layer over it on a phone. */
export function resolveSizeAdvisorLook(
  settings: Pick<ConfigSizeAdvisor, 'look' | 'devices'>,
  device: 'desktop' | 'mobile',
): SizeAdvisorLook {
  return mergeSizeAdvisorLook(settings.look, device === 'mobile' ? settings.devices.mobile : null);
}

function hexToRgb(hex: string): [number, number, number] | null {
  const text = hex.replace('#', '');
  const full = text.length === 3 || text.length === 4 ? text.split('').map((c) => c + c).join('') : text;
  if (full.length !== 6 && full.length !== 8) return null;
  const n = Number.parseInt(full.slice(0, 6), 16);
  return Number.isNaN(n) ? null : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const WEIGHT_NUMBER: Record<string, string> = { normal: '400', medium: '500', semibold: '600', bold: '700' };

/**
 * The custom properties and data attributes a look paints: `{ vars, attrs }`, absent keys omitted (the
 * stylesheet's literal is the default). The overlay is one property: its colour and its opacity.
 */
export function sizeAdvisorPaint(look: SizeAdvisorLook): { vars: Record<string, string>; attrs: Record<string, string> } {
  const vars: Record<string, string> = {};
  const attrs: Record<string, string> = {};
  for (const field of SIZE_ADVISOR_FIELDS) {
    const value = look[field.group][field.key];
    if (value === undefined) continue;
    if (field.key === 'overlayColor' || field.key === 'overlayOpacity') continue;
    if (field.paint.via === 'attr') {
      if (field.control.kind === 'boolean') {
        if (value === true) attrs[field.paint.name] = '1';
      } else attrs[field.paint.name] = String(value);
      continue;
    }
    if (field.control.kind === 'color') vars[field.paint.name] = String(value);
    else if (field.control.kind === 'number') vars[field.paint.name] = `${value}${field.control.unit}`;
    else vars[field.paint.name] = field.key === 'fontWeight' ? (WEIGHT_NUMBER[String(value)] ?? '500') : String(value);
  }
  const overlayColor = look.dialog.overlayColor;
  const overlayOpacity = look.dialog.overlayOpacity;
  if (overlayColor !== undefined || overlayOpacity !== undefined) {
    const literal = typeof overlayColor === 'string' && HEX_COLOR.test(overlayColor) ? hexToRgb(overlayColor) : null;
    const alpha = typeof overlayOpacity === 'number' ? overlayOpacity / 100 : 0.45;
    vars['--sa-overlay'] = `rgba(${(literal ?? [0, 0, 0]).join(',')},${alpha})`;
  }
  return { vars, attrs };
}

/** The data attributes for a device's resolved look. */
export function sizeAdvisorAttrs(look: SizeAdvisorLook): Record<string, string> {
  return sizeAdvisorPaint(look).attrs;
}

// --- the cart ---------------------------------------------------------------------

/**
 * How "add this size" reaches the store's basket, decided ONCE:
 *  - `handler`  the channel's platform has a cart handler of its own (Akinon, Shopify, …);
 *  - `script`   `custom` with the channel's own script;
 *  - `adapter`  `custom` with an adapter the page registered (`Selwise.cart.register`);
 *  - `none`     nothing can put a line in this store's basket: the button is NOT drawn.
 * `handlerPlatform` is whether the channel's platform has a handler (`effectiveCartPlatform` resolved to
 * something other than `custom`); the caller states it because this file does not know the platform list.
 */
export type SizeAdvisorCartMode = 'handler' | 'script' | 'adapter' | 'none';

export function sizeAdvisorCartMode(input: { handlerPlatform: boolean; cartScript: string | null | undefined; adapterRegistered: boolean }): SizeAdvisorCartMode {
  if (input.handlerPlatform) return 'handler';
  if (input.cartScript && input.cartScript.trim()) return 'script';
  return input.adapterRegistered ? 'adapter' : 'none';
}

// --- the product's cut ------------------------------------------------------------

/**
 * The cut the advice uses: the merchant's code rule, else what the feed states, else a category rule (the
 * deepest category path that holds the product), else the default. `categories` are the product's paths.
 */
export function resolveProductFit(
  rules: SizeAdvisorFitRules,
  product: { codes: readonly string[]; categories: readonly string[]; feedFit: SizeChartProductFit | null },
): SizeChartProductFit | null {
  const byCode = rules.products.find((entry) => product.codes.includes(entry.code));
  if (byCode) return byCode.fit;
  if (product.feedFit) return product.feedFit;
  let best: { depth: number; fit: SizeChartProductFit } | null = null;
  for (const rule of rules.categories) {
    const wanted = rule.category.split('>').map((part) => part.trim().toLowerCase()).filter(Boolean);
    if (wanted.length === 0) continue;
    for (const path of product.categories) {
      const have = path.split('>').map((part) => part.trim().toLowerCase()).filter(Boolean);
      if (wanted.length <= have.length && wanted.every((part, index) => have[index] === part)) {
        if (!best || wanted.length > best.depth) best = { depth: wanted.length, fit: rule.fit };
      }
    }
  }
  return best?.fit ?? rules.default;
}

/** The `/config` block: the decision, the placement, the look and the words — nothing about a chart, a product or a shopper. */
export interface ConfigSizeAdvisor {
  enabled: boolean;
  selector: string | null;
  fallbackSelectors: string[];
  position: SizeAdvisorPosition;
  look: SizeAdvisorLook;
  devices: { mobile: SizeAdvisorLook };
  /** Resolved to the shopper's language on the way out of `/config`. */
  texts: SizeAdvisorTexts;
  cartScript: string | null;
}

export const EMPTY_CONFIG_SIZE_ADVISOR = (): ConfigSizeAdvisor => ({
  enabled: false,
  selector: null,
  fallbackSelectors: [],
  position: 'after',
  look: EMPTY_SIZE_ADVISOR_LOOK(),
  devices: { mobile: EMPTY_SIZE_ADVISOR_LOOK() },
  texts: {},
  cartScript: null,
});


function isRec(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Read `/config`'s `sizeAdvisor` block into its canonical shape: what the widget and the app SDK hold.
 * Never throws; anything that is not the block is the empty (switched off) one. Every value goes through
 * the same control that wrote it, so a hand-edited or stale block cannot paint what no field allows.
 */
export function readConfigSizeAdvisor(raw: unknown): ConfigSizeAdvisor {
  const block = EMPTY_CONFIG_SIZE_ADVISOR();
  if (!isRec(raw)) return block;
  block.enabled = raw.enabled === true;
  block.selector = readSizeAdvisorSelector(raw.selector);
  if (Array.isArray(raw.fallbackSelectors)) {
    for (const entry of raw.fallbackSelectors) {
      const text = readSizeAdvisorSelector(entry);
      if (text && !block.fallbackSelectors.includes(text)) block.fallbackSelectors.push(text);
      if (block.fallbackSelectors.length >= SIZE_ADVISOR_FALLBACK_MAX) break;
    }
  }
  block.position = (SIZE_ADVISOR_POSITIONS as readonly unknown[]).includes(raw.position) ? (raw.position as SizeAdvisorPosition) : 'after';
  block.look = readSizeAdvisorLook(raw.look);
  block.devices = { mobile: readSizeAdvisorLook(isRec(raw.devices) ? raw.devices.mobile : undefined, true) };
  if (isRec(raw.texts)) {
    for (const key of SIZE_ADVISOR_TEXT_KEYS) {
      const value = raw.texts[key];
      if (typeof value === 'string' && value.trim() && value.trim().length <= SIZE_ADVISOR_TEXT_MAX_LENGTH) block.texts[key] = value.trim();
    }
  }
  const script = typeof raw.cartScript === 'string' ? raw.cartScript.trim() : '';
  block.cartScript = script && script.length <= SIZE_ADVISOR_CART_SCRIPT_MAX_LENGTH ? script : null;
  return block;
}

/** The one device key the advisor owns: the measurements a shopper typed. An identity key. */
export const SIZE_ADVISOR_PROFILE_KEY = 'selwise_fit_profile';

/** The events the advisor reports. Their properties are named here so no measurement can slip into one. */
export const SIZE_ADVICE_EVENTS = {
  /** The shopper pressed the button and the window opened: the denominator of "how many were advised". */
  opened: 'size_advice_opened',
  /**
   * An advice was SHOWN: once per DISTINCT answer (size and stock state) in one window — the same size seen again is not
   * a second advice, another size after a changed measurement is. It counts advices, not window openings (`opened`); the
   * report's "advice given" and its explanation say so, and the app SDK reports the same unit.
   */
  shown: 'size_advice_shown',
  added: 'size_advice_added',
  /** The advised size was pressed on the store's own picker (the basket was out of reach): not an add to cart. */
  selected: 'size_advice_selected',
} as const;

/** What `size_advice_shown` / `size_advice_added` carry: the advised size and the chart, nothing about the body. */
export interface SizeAdviceEventProperties {
  chartId: string;
  /** The label the advice named. */
  size: string;
  /** `high` | `medium` | `low`. */
  confidence: string;
  /** Whether that size could be bought; for `added`, the size actually added when it differs. */
  inStock: boolean;
  /** Set on `added` only: the size that went into the basket. */
  addedSize?: string;
}

/** The measurements the shopper typed, as the device remembers them. */
export interface SizeAdvisorProfile {
  heightCm?: number;
  weightKg?: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  footCm?: number;
  preference?: 'snug' | 'regular' | 'loose';
}
