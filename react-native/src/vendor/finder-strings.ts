// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/locale-contract/src/finder-strings.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/locale-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The product finder's words — what its window, its questions, its chips and its
 * result cards say, in the shopper's language. ONE dictionary for the storefront
 * widget and the app SDK (the SDK carries a generated copy,
 * `scripts/sync-vendored-page-targeting.js`): a sentence the app said differently
 * from the web would be two products.
 *
 * The finder's API sends structure (`FinderReason`, a question's type, counts) and
 * the merchant's own text (question labels, opening buttons — `LocalizedText`,
 * resolved by `?lang=`); the words AROUND them are these. A reason line is built
 * from a phrase and the values it names (`reasonLine` in
 * `@selwise/widget-contract/guided-selling/finder-flow`), so "42 is in stock" is one
 * sentence per language, not a string the server concatenated.
 *
 * Its own subpath, not part of `shopper-strings`: that table is read by the
 * widget's entry, and these ~70 phrases are needed only by the finder's lazy chunk
 * and the app's finder component. Turkish and English are complete; Polish overrides
 * the shopper-facing core and falls back to English for the rest; any other language
 * reads English, as `shopperString` does. Imports nothing.
 */
import { PL_PATCH } from './finder-strings-pl.js';
import { TR_WORDS } from './finder-strings-tr.js';

type Words = {
  // The window.
  title: string;
  close: string;
  loading: string;
  start: string;
  startOver: string;
  back: string;
  skip: string;
  noPreference: string;
  yes: string;
  continue: string;
  // The screen around a question.
  progress: string;
  matching: string;
  matchingOne: string;
  matchingNone: string;
  showResults: string;
  showResultsCount: string;
  chips: string;
  removeChip: string;
  selectedOption: string;
  optionCount: string;
  // Budgets.
  budgetUpTo: string;
  budgetBetween: string;
  budgetFrom: string;
  budgetAny: string;
  budgetCeiling: string;
  budgetCeilingHint: string;
  budgetApply: string;
  budgetInvalid: string;
  // Results.
  resultsTitle: string;
  resultsCount: string;
  seeAll: string;
  hide: string;
  hidden: string;
  similar: string;
  addToCart: string;
  addSize: string;
  adding: string;
  added: string;
  addFailed: string;
  viewProduct: string;
  sizeChosen: string;
  reasons: string;
  // Reasons (the engine's structure, worded).
  reasonSize: string;
  reasonSizeUnknown: string;
  reasonBudgetMax: string;
  reasonBudgetRange: string;
  reasonBudgetMin: string;
  reasonFacet: string;
  reasonInferred: string;
  reasonUnknown: string;
  reasonMiss: string;
  reasonCategory: string;
  // Nothing left.
  noMatchTitle: string;
  noMatchBody: string;
  relaxIntro: string;
  relaxRemove: string;
  relaxWiden: string;
  // Failures.
  errorTitle: string;
  errorBody: string;
  retry: string;
  expired: string;
  categoryLink: string;
  // The launchers.
  launcher: string;
  inlineIntro: string;
  // More cards, and a question that only ranks.
  showMore: string;
  rankingHint: string;
  // The kinds of size a grid may be split into (`size-systems`).
  sizeGroupLetter: string;
  sizeGroupNumber: string;
  sizeGroupShoe: string;
  sizeGroupAge: string;
  sizeGroupHeight: string;
  sizeGroupDimensions: string;
  sizeGroupBed: string;
  sizeGroupCup: string;
  sizeGroupOther: string;
  // The opening screen's question, above the start buttons.
  openingPrompt: string;
};

const EN: Words = {
  title: 'Product finder',
  close: 'Close',
  loading: 'Loading…',
  start: 'Start',
  startOver: 'Start over',
  back: 'Back',
  skip: 'Skip',
  noPreference: 'Doesn’t matter',
  yes: 'Yes',
  continue: 'Continue',
  progress: 'Question {answered} of {limit}',
  matching: '{count} matching products',
  matchingOne: '1 matching product',
  matchingNone: 'No matching products',
  showResults: 'Show results',
  showResultsCount: 'Show results ({count})',
  chips: 'Your choices',
  removeChip: 'Remove {choice}',
  selectedOption: 'selected',
  optionCount: '{count} products',
  budgetUpTo: 'Up to {max}',
  budgetBetween: '{min} – {max}',
  budgetFrom: '{min} and up',
  budgetAny: 'Any price',
  budgetCeiling: 'Your own maximum ({currency})',
  budgetCeilingHint: 'e.g. 500',
  budgetApply: 'Apply',
  budgetInvalid: 'Enter a number, like 500.',
  resultsTitle: 'Picked for you',
  resultsCount: 'Showing {shown} of {total} products',
  seeAll: 'See all in the store',
  hide: 'Don’t show this',
  hidden: 'Hidden for now.',
  similar: 'Show similar',
  addToCart: 'Add to cart',
  addSize: 'Add size {size} to cart',
  adding: 'Adding…',
  added: 'Added to cart',
  addFailed: 'Couldn’t add it. Please open the product page.',
  viewProduct: 'View product',
  sizeChosen: 'Size {size}',
  reasons: 'Why this product',
  reasonSize: 'Size {size} is in stock',
  reasonSizeUnknown: 'No size information',
  reasonBudgetMax: 'Under {max}',
  reasonBudgetRange: 'Within {min} – {max}',
  reasonBudgetMin: '{min} and up',
  reasonFacet: '{value}',
  reasonInferred: '{value} (from the product information)',
  reasonUnknown: '{label}: no information',
  reasonMiss: 'Doesn’t match: {label}',
  reasonCategory: '{label}',
  noMatchTitle: 'We couldn’t find a product for these choices',
  noMatchBody: 'Take one of your choices off to see products again.',
  relaxIntro: 'Try this instead',
  relaxRemove: 'Remove “{choice}” — {count} products',
  relaxWiden: 'Widen the budget a little — {count} products',
  errorTitle: 'We couldn’t load the products right now',
  errorBody: 'Please try again in a moment.',
  retry: 'Try again',
  expired: 'This session ended, so we started again.',
  categoryLink: 'Browse the store',
  launcher: 'Find the right product',
  inlineIntro: 'Answer a few questions and we’ll pick products for you.',
  showMore: 'Show more',
  rankingHint: 'This only changes the order of the products, not how many there are.',
  sizeGroupLetter: 'Clothing sizes',
  sizeGroupNumber: 'Numeric sizes',
  sizeGroupShoe: 'Shoe sizes',
  sizeGroupAge: 'Age',
  sizeGroupHeight: 'Height',
  sizeGroupDimensions: 'Dimensions',
  sizeGroupBed: 'Bed sizes',
  sizeGroupCup: 'Bra sizes',
  sizeGroupOther: 'Other',
  openingPrompt: 'What are you looking for?',
};

const TR: Words = TR_WORDS;

const PL: Words = { ...EN, ...PL_PATCH };

const DICTIONARIES: Record<string, Words> = { en: EN, tr: TR, pl: PL };

/**
 * Hand a language's phrases to this dictionary (a patch over English). The app preview's frame carries English and Turkish
 * only and is told the one other language it needs, so a table is not downloaded for a language nobody previews.
 */
export function registerFinderWords(locale: string, patch: Partial<Record<FinderWord, string>>): void {
  DICTIONARIES[locale.toLowerCase().split('-')[0] ?? ''] = { ...EN, ...patch };
}

/** The phrases `locale` reads (its primary subtag), or null for a language with no table (English is read). */
export function finderWordsFor(locale: string): Readonly<Record<FinderWord, string>> | null {
  return (DICTIONARIES[locale.toLowerCase().split('-')[0] ?? ''] ?? null) as Readonly<Record<FinderWord, string>> | null;
}

export type FinderWord = keyof Words;

/** One phrase in `locale` (primary subtag, English otherwise); `{name}` placeholders are filled from `params`. */
export function finderString(
  key: FinderWord,
  locale: string | null | undefined,
  params?: Record<string, string | number>,
): string {
  const tag = String(locale ?? '').toLowerCase();
  const words = DICTIONARIES[tag] ?? DICTIONARIES[tag.split('-')[0] ?? ''] ?? EN;
  const text = words[key] ?? EN[key];
  return params ? text.replace(/\{(\w+)\}/g, (m, name: string) => (params[name] === undefined ? m : String(params[name]))) : text;
}

// One heading per kind of size in a size grid, by the group's name (`SIZE_GROUPS` in widget-contract's
// `guided-selling/size-systems.ts`; `size-systems.spec.ts` holds the two lists together). The web finder and the
// app's draw the same heading from here.
const SIZE_GROUP_WORDS: Readonly<Record<string, FinderWord>> = {
  letter: 'sizeGroupLetter',
  cup: 'sizeGroupCup',
  number: 'sizeGroupNumber',
  shoe: 'sizeGroupShoe',
  age: 'sizeGroupAge',
  height: 'sizeGroupHeight',
  dimensions: 'sizeGroupDimensions',
  bed: 'sizeGroupBed',
  other: 'sizeGroupOther',
};

/** The heading over a size group (`FinderSizeGroup`); a group this table does not know is "Other". */
export function sizeGroupWord(group: string): FinderWord {
  return Object.prototype.hasOwnProperty.call(SIZE_GROUP_WORDS, group) ? SIZE_GROUP_WORDS[group]! : 'sizeGroupOther';
}

/** Every key, for the specs that hold the dictionaries (and the flow's phrases) together. */
export const FINDER_WORD_KEYS: readonly FinderWord[] = Object.keys(EN) as FinderWord[];

/** For the specs: the table of a complete language. */
export function finderWordsOf(locale: 'en' | 'tr'): Readonly<Record<FinderWord, string>> {
  return DICTIONARIES[locale] as Readonly<Record<FinderWord, string>>;
}
