// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/finder-look.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * THE FINDER'S LOOK — everything a merchant may change about how the finder LOOKS and WORDS itself,
 * beyond the questions. One document (`FinderSetup.look`), one validator, read by the storefront
 * widget, the dashboard's preview (the same widget chunk), the app SDK and the API.
 *
 * ## The rule every field follows
 *
 * ABSENT means "what the finder always looked like": colours follow the channel's published brand
 * (`var(--selwise-*, literal)`), the panel is a centred window (the whole screen on a phone), the
 * launcher a pill in the bottom-right corner. A stored setup that has no `look` is unchanged on a
 * storefront, and a field the merchant clears goes back to the brand. Nothing is a placebo: every
 * key here is painted by `apps/client/src/modules/finder/look.ts` (the web) and by
 * `packages/react-native/src/ui/SelwiseFinder.ts` (the app, where a field the SDK cannot draw is
 * hidden by `channel-fields`), and labelled on the setup page's "Look" step.
 *
 * ## The phone's layer
 *
 * `devices.mobile` is a PARTIAL of the same shape laid over the desktop's (`resolveForDevice`,
 * validated by the same reader), so a phone can have its own colours, its own panel (a bottom sheet)
 * and a launcher that is an icon only. A phone is a viewport below `MOBILE_MAX_WIDTH`.
 *
 * ## What reaches the CSS
 *
 * Only numbers inside their bounds, members of the lists below, and `#rgb` / `#rrggbb` colours. A font
 * is a family list of letters, digits, spaces, commas, quotes and dots: the widget sets it with
 * `style.setProperty`, never by writing text into a stylesheet, so no value here can close a rule.
 *
 * Dependency-free apart from the type of a localized text: the widget's lazy chunk, the app SDK (vendored)
 * and the dashboard all import it.
 */

type LocalizedText = string | { $i18n: Record<string, string> };

/** The finder panel's shape: a centred window, a drawer from either side, a bottom sheet, or the whole screen. */
export const FINDER_PANEL_LAYOUTS = ['modal', 'drawer_right', 'drawer_left', 'sheet', 'fullscreen'] as const;
export type FinderPanelLayout = (typeof FINDER_PANEL_LAYOUTS)[number];

export const FINDER_ANIMATIONS = ['none', 'fade', 'slide', 'scale'] as const;
export type FinderAnimation = (typeof FINDER_ANIMATIONS)[number];

export const FINDER_SHADOWS = ['none', 'sm', 'md', 'lg'] as const;
export type FinderShadow = (typeof FINDER_SHADOWS)[number];

export const FINDER_LAUNCHER_SHAPES = ['pill', 'round', 'square'] as const;
export type FinderLauncherShape = (typeof FINDER_LAUNCHER_SHAPES)[number];

export const FINDER_LAUNCHER_SIZES = ['sm', 'md', 'lg'] as const;
export type FinderLauncherSize = (typeof FINDER_LAUNCHER_SIZES)[number];

/** The icons a launcher may carry (drawn as inline SVG by the widget, by name by the app). */
export const FINDER_ICONS = ['none', 'sparkle', 'search', 'hanger', 'gift', 'chat', 'tag'] as const;
export type FinderIcon = (typeof FINDER_ICONS)[number];

/** Where a floating launcher sits (the web's corner; the app's launcher over the screen). */
export const FINDER_CORNERS = ['bottom_right', 'bottom_left', 'bottom_center'] as const;
export type FinderCorner = (typeof FINDER_CORNERS)[number];

export const FINDER_OPTION_STYLES = ['chips', 'cards'] as const;
export type FinderOptionStyle = (typeof FINDER_OPTION_STYLES)[number];

/**
 * How large an option's own picture is drawn (`FinderQuestion.options[].image`). A picture beside a word is 32 px — a hint;
 * a picture that names the choice (an appliance group, a room) needs a tile: `large` is a picture over the word in a card.
 * Absent: `large` in the card style and `small` in chips, so a merchant who adds pictures sees them without a second setting.
 */
export const FINDER_OPTION_IMAGE_SIZES = ['small', 'medium', 'large'] as const;
export type FinderOptionImageSize = (typeof FINDER_OPTION_IMAGE_SIZES)[number];

/** The side of the square an option's picture is drawn in, per size; the widget's CSS states the same three numbers. */
export const FINDER_OPTION_IMAGE_PX: Readonly<Record<FinderOptionImageSize, number>> = { small: 32, medium: 64, large: 96 };

/** The size an option's picture is drawn at: the merchant's choice, else `large` over a card and `small` beside a chip's word. */
export function finderOptionImageSizeOf(options: { style?: FinderOptionStyle; imageSize?: FinderOptionImageSize } | undefined): FinderOptionImageSize {
  return options?.imageSize ?? (options?.style === 'cards' ? 'large' : 'small');
}

/** How far through the questions the shopper is told they are. */
export const FINDER_PROGRESS_STYLES = ['bar', 'text', 'none'] as const;
export type FinderProgressStyle = (typeof FINDER_PROGRESS_STYLES)[number];

export const FINDER_LOOK_LIMITS = {
  panelWidth: { min: 320, max: 1200 },
  radius: { min: 0, max: 40 },
  scrim: { min: 0, max: 90 },
  baseSize: { min: 12, max: 22 },
  offset: { min: 0, max: 240 },
  delaySeconds: { min: 0, max: 120 },
  fontLength: 100,
  textLength: 160,
} as const;

/** Result card columns on a wide screen; a phone's grid is its own (two). */
export const FINDER_RESULT_COLUMNS = [2, 3, 4] as const;
export type FinderResultColumns = (typeof FINDER_RESULT_COLUMNS)[number];

export const FINDER_OPTION_COLUMNS = [1, 2, 3] as const;
export type FinderOptionColumns = (typeof FINDER_OPTION_COLUMNS)[number];

/** The panel and what is drawn inside it. Every key optional; the phone's layer is a partial of exactly this. */
export interface FinderLookBase {
  panel?: {
    layout?: FinderPanelLayout;
    /** The window's or drawer's width in px (a phone is full width unless it is a sheet). */
    width?: number;
    radius?: number;
    shadow?: FinderShadow;
    /** The dimmed backdrop's opacity, 0–90 (%). */
    scrim?: number;
    animation?: FinderAnimation;
  };
  launcher?: {
    shape?: FinderLauncherShape;
    size?: FinderLauncherSize;
    /** The icon alone, no words — a launcher that would otherwise cover the page's corner. */
    iconOnly?: boolean;
    /** A slow pulse that ends after a few turns: the launcher asks to be noticed once. */
    pulse?: boolean;
  };
  /** `#rgb` / `#rrggbb`. Absent: the channel's published brand. */
  colors?: {
    brand?: string;
    brandText?: string;
    text?: string;
    surface?: string;
  };
  typography?: {
    /** A CSS family list: `Georgia, serif`. Absent: the store's own font. */
    fontFamily?: string;
    /** Body size in px; the headings scale with it. */
    baseSize?: number;
  };
  options?: {
    /** Chips (the default) or larger cards with the value over its count. */
    style?: FinderOptionStyle;
    radius?: number;
    /** Columns of `cards`; chips wrap. */
    columns?: FinderOptionColumns;
    /** The picture's size; see `FINDER_OPTION_IMAGE_SIZES`. */
    imageSize?: FinderOptionImageSize;
  };
  results?: {
    columns?: FinderResultColumns;
  };
  progress?: FinderProgressStyle;
}

export interface FinderLook extends FinderLookBase {
  devices?: { mobile?: FinderLookBase };
}

/** The phrases a merchant may reword: what the shopper presses and reads, not the questions (those are theirs already). */
export const FINDER_TEXT_KEYS = [
  // The question over the opening buttons ("What are you looking for?"), reworded like the buttons under it.
  'openingPrompt',
  'start',
  'continue',
  'skip',
  'back',
  'noPreference',
  'showResultsCount',
  'startOver',
  'resultsTitle',
  'seeAll',
  'hide',
  'similar',
  'addToCart',
  'noMatchTitle',
  'noMatchBody',
  'errorBody',
  'retry',
  'inlineIntro',
] as const;
export type FinderTextKey = (typeof FINDER_TEXT_KEYS)[number];

/** The placeholders a rewording may keep: `{count}` in the show-results button. */
export const FINDER_TEXT_PLACEHOLDERS: Readonly<Partial<Record<FinderTextKey, readonly string[]>>> = {
  showResultsCount: ['count'],
};

export type FinderTextOverrides = Partial<Record<FinderTextKey, LocalizedText>>;

// --- the cart ----------------------------------------------------------------------

/** What the shopper sees after "Add to cart": the store's own cart window, a Selwise message, or nothing. */
export const FINDER_AFTER_ADD = ['host', 'toast', 'quiet'] as const;
export type FinderAfterAdd = (typeof FINDER_AFTER_ADD)[number];

export const FINDER_CART_SCRIPT_MAX_LENGTH = 2000;

/**
 * How a result card's "Add to cart" reaches the store's basket. The platform's own handler is used when the
 * channel has one (Akinon, Shopify, …) and a registered adapter (`Selwise.cart.register`) is used first on a
 * `custom` channel; `script` is the merchant's own line for a `custom` channel with neither — the same kind of
 * script a recommendation strip carries (`productItemCode`, `product`, `quantity` in scope). An app has no
 * script: the host's `addToCart` is the cart.
 */
export interface FinderCart {
  script?: string;
  afterAdd?: FinderAfterAdd;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

// --- resolving ---------------------------------------------------------------------

/**
 * The look as `device` draws it: the desktop's, with the phone's layer laid over it on a phone. One level
 * of merge per group (a phone layer that names `panel.layout` keeps the desktop's `panel.width`).
 */
export function resolveFinderLook(look: FinderLook | null | undefined, device: 'desktop' | 'mobile'): FinderLookBase {
  if (!look) return {};
  const { devices, ...base } = look;
  if (device !== 'mobile' || !devices?.mobile) return base;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(devices.mobile)) {
    if (value === undefined) continue;
    const current = out[key];
    out[key] = isRecord(value) && isRecord(current) ? { ...current, ...value } : value;
  }
  return out as FinderLookBase;
}

/** The finder as it has always looked: whether a look names anything at all. */
export function isDefaultFinderLook(look: FinderLook | null | undefined): boolean {
  return !look || Object.keys(look).length === 0;
}
