// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/font-weight.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The font-weight names a style control offers, and the number each one means.
 *
 * `@selwise/widget-contract/font-weight` — dependency-free, a subpath of its own
 * so the storefront widget can read it without importing the barrel, and
 * vendored into the app SDK. `medium` and `semibold` are not CSS keywords:
 * written as they are the browser drops the declaration, so every renderer maps
 * the name to a number through this one table. `app-style` adds the app's wider
 * names (thin..black) on top of it.
 */

import { ownValue } from './own-value.js';

export const FONT_WEIGHT_VALUES: Readonly<Record<string, string>> = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

/** The names a style control offers for a weight, in order. */
export const FONT_WEIGHT_NAMES: readonly string[] = /*#__PURE__*/ Object.keys(FONT_WEIGHT_VALUES);

/**
 * A weight as CSS, or `undefined` when it is none: a name (any case, any
 * padding) becomes its number and a hundreds number (`600`) is kept.
 */
export function fontWeightOf(weight: unknown): string | undefined {
  if (typeof weight !== 'string' && typeof weight !== 'number') return undefined;
  const key = String(weight).trim().toLowerCase();
  return ownValue(FONT_WEIGHT_VALUES, key) ?? (/^[1-9]00$/.test(key) ? key : undefined);
}

/** {@link fontWeightOf}, or the `fallback` (a name; `normal` by default) when there is none. */
export function getFontWeight(weight?: unknown, fallback = 'normal'): string {
  return fontWeightOf(weight) ?? fontWeightOf(fallback) ?? '400';
}
