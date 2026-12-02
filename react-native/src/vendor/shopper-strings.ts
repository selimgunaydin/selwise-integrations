// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/locale-contract/src/shopper-strings.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/locale-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * What the widget says by ITSELF, in English and Turkish: the product's reader.
 *
 * The words, the key list and the reader are `./shopper-strings-core`; this file adds the Turkish table
 * and is what every caller imports. The app preview's frame is built with the Turkish table replaced by
 * nothing (`webpack.config.js`, `-strings-tr`, like the finder's and the size advisor's) and is HANDED the
 * language it shows (`registerShopperWords`, the payload's `shopperWords`).
 */

import { EN, createShopperStrings } from './shopper-strings-core.js';
import { TR_WORDS } from './shopper-strings-tr.js';

export type { ShopperStringKey, ShopperDictionary } from './shopper-strings-core.js';

const strings = createShopperStrings({ en: EN, tr: TR_WORDS });

/** The languages this dictionary is complete in. */
export const SHOPPER_STRING_LOCALES = strings.locales;
export const shopperString = strings.shopperString;
/** The phrases of `locale`, or null for a language with no table (English is read). */
export const shopperWordsOf = strings.wordsOf;
/** Hand a language's phrases over (the app preview's frame carries English only). */
export const registerShopperWords = strings.register;
