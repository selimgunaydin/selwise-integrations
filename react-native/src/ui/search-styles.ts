import { SEARCH_DEFAULT_LIST_IMAGE_SIZE, SEARCH_INPUT_DEFAULTS, searchTextSizes, type SearchTextSizes, type SearchAppearance, type SearchGridColumns, type SearchImageAspect, type SearchInputVariant } from '../vendor/search-settings.js';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { resolveVar } from './styles.js';

/** A style of the search screen: a view's, a text's or an image's. */
export type SearchStyle = ViewStyle & TextStyle & ImageStyle;

/**
 * `s(style)` is the style, or nothing in an `unstyled` screen: the structure
 * stays and the app styles every part itself.
 */
export const styler =
  (unstyled: boolean) =>
  (style: SearchStyle): SearchStyle | undefined =>
    unstyled ? undefined : style;

/**
 * The part of `settings.appearance` a native screen can draw, as React Native
 * values: colours resolved against the brand, radii, the density's spacing, the
 * grid. What an app does not draw — the overlay, panel and drawer sizes, the
 * floating button, custom CSS — is a storefront's, and is not read here.
 *
 * A colour the merchant left empty follows the channel's brand
 * (`var(--selwise-*)`), exactly as the storefront's search does; the fallbacks
 * inside the `var()` are the storefront's too, so an unthemed channel looks the
 * same in both. The brand tokens must be set (`useBrandTheme`) before this runs.
 */

export interface SearchTheme {
  colors: {
    accent: string;
    accentText: string;
    background: string;
    surfaceAlt: string;
    text: string;
    muted: string;
    border: string;
    highlight: string;
    sale: string;
    saleText: string;
    /** The price a row and a suggested product print. */
    price: string;
  };
  /** Category and suggestion chips. */
  chips: { background: string; text: string; border: string; activeBackground: string; activeText: string };
  /** "View all results": empty follows the accent, as the screen always drew it. */
  viewAll: { background: string; text: string };
  /** A list row's image, scaled from the storefront's 56px to the screen's 64 (`rowImage`). */
  rowImage: number;
  /** Cards, images and the buttons' corners. */
  radius: number;
  chipRadius: number;
  /** The screen's horizontal padding and the gap between rows and cards. */
  pad: number;
  gap: number;
  /**
   * The text field: its box, its colours and its focused border. A colour the
   * merchant left empty follows the search's own; `outlined` and `filled` keep
   * the screen's tinted field, `underlined` is one line with no fill.
   */
  input: {
    height: number;
    radius: number;
    icon: boolean;
    variant: SearchInputVariant;
    background: string;
    text: string;
    placeholder: string;
    border: string;
    borderWidth: number;
    focus: string;
    fontSize: number;
    iconColor: string;
  };
  /** Text sizes: the storefront's own scale (`searchTextSizes`) over the merchant's text size. */
  text: SearchTextSizes;
  /** Columns of a grid. */
  columns: number;
  /** Width over height of a grid card's image. */
  imageRatio: number;
  /** The merchant's own font stack, when they set one; else the brand's. */
  fontStack: string | undefined;
}

const read = (value: string, fallback: string): string => {
  const text = value.trim();
  const resolved = String(resolveVar(text || fallback)).trim();
  return resolved || fallback;
};

/** `auto` is two columns: what a phone draws when nobody chose (`PHONE_DEFAULT_MAX_COLUMNS`). */
export function gridColumnCount(columns: SearchGridColumns): number {
  return columns === 'auto' ? 2 : Number(columns);
}

export function imageRatio(aspect: SearchImageAspect): number {
  if (aspect === '3/4') return 3 / 4;
  if (aspect === '4/3') return 4 / 3;
  return 1;
}

type ThemeColors = SearchTheme['colors'];

/**
 * The field's colours, each the merchant's own or the search's. The tinted
 * field (`surfaceAlt`) is the screen's default for `outlined` as it always
 * was (the storefront's is the surface itself); what an empty colour means per
 * variant is `SEARCH_INPUT_DEFAULTS`, the storefront's rule too.
 */
function searchInputTheme(appearance: SearchAppearance, base: ThemeColors): SearchTheme['input'] {
  const i = appearance.input;
  const rule = SEARCH_INPUT_DEFAULTS[i.variant];
  return {
    height: i.height,
    radius: i.radius,
    icon: i.icon,
    variant: i.variant,
    // The one place an app differs: its `surface` field is tinted, on the screen's own background (it always was).
    background: read(i.background, rule.background === 'transparent' ? 'transparent' : base.surfaceAlt),
    text: read(i.text, base.text),
    placeholder: read(i.placeholder, base.muted),
    border: read(i.border, rule.border === 'none' ? 'transparent' : base.border),
    borderWidth: i.borderWidth,
    focus: read(i.focus, base.accent),
    fontSize: i.fontSize,
    iconColor: read(i.iconColor, base.muted),
  };
}

/** The chips' colours: the merchant's own, else the search's (the storefront's `--sws-chip-*`). */
function searchChipTheme(appearance: SearchAppearance, base: ThemeColors): SearchTheme['chips'] {
  const c = appearance.chips;
  return {
    background: read(c.background, base.background),
    text: read(c.text, base.text),
    border: read(c.border, base.border),
    activeBackground: read(c.activeBackground, base.accent),
    activeText: read(c.activeText, base.accentText),
  };
}

/** An app's list rows were always 64px (the storefront's default is `SEARCH_DEFAULT_LIST_IMAGE_SIZE`). */
const APP_ROW_IMAGE = 64;

export function searchTheme(appearance: SearchAppearance): SearchTheme {
  const c = appearance.colors;
  const accent = read(c.accent, 'var(--selwise-brand, #111827)');
  const text = read(c.text, 'var(--selwise-text, #111827)');
  const colors: ThemeColors = {
    accent,
    accentText: read('', 'var(--selwise-brand-text, #ffffff)'),
    background: read(c.background, 'var(--selwise-surface, #ffffff)'),
    surfaceAlt: read('', 'var(--selwise-surface-alt, #f5f5f6)'),
    text,
    muted: read(c.muted, 'var(--selwise-text-muted, #6b7280)'),
    border: read(c.border, 'var(--selwise-border, #e5e7eb)'),
    highlight: c.highlight.trim() ? read(c.highlight, accent) : accent,
    sale: read(c.sale, 'var(--selwise-sale, #dc2626)'),
    saleText: read('', 'var(--selwise-sale-text, #ffffff)'),
    price: read(c.price, text),
  };
  const compact = appearance.density === 'compact';
  return {
    colors,
    chips: searchChipTheme(appearance, colors),
    viewAll: {
      background: read(appearance.viewAll.background, accent),
      text: read(appearance.viewAll.color, colors.accentText),
    },
    // Scaled, not copied: the storefront's 56 is the app's 64 at the default.
    rowImage: Math.round((appearance.list.imageSize * APP_ROW_IMAGE) / SEARCH_DEFAULT_LIST_IMAGE_SIZE),
    radius: appearance.radius,
    chipRadius: appearance.chipRadius,
    pad: compact ? 12 : 16,
    gap: compact ? 8 : 12,
    input: searchInputTheme(appearance, colors),
    text: searchTextSizes(appearance.textSize),
    columns: gridColumnCount(appearance.grid.columns),
    imageRatio: imageRatio(appearance.grid.imageAspect),
    fontStack: appearance.font.trim() || undefined,
  };
}
