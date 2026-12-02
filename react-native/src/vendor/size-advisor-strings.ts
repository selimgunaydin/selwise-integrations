// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/locale-contract/src/size-advisor-strings.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/locale-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The size advisor's words — what the "Find my size" button and its window say, in the
 * shopper's language. ONE dictionary for the storefront widget and the app SDK (the SDK
 * carries a generated copy, `scripts/sync-vendored-page-targeting.js`): a sentence the app
 * said differently from the web would be two products.
 *
 * Its own subpath, not part of `shopper-strings`: that table is read by the widget's entry,
 * and these ~45 phrases are needed only by the advisor's lazy chunk and the app's product
 * screen. Turkish and English are complete; Polish overrides the shopper-facing core and
 * falls back to English for the rest; any other language reads English, as `shopperString`
 * does. Imports nothing.
 */
import { PL_PATCH } from './size-advisor-strings-pl.js';
import { TR_WORDS } from './size-advisor-strings-tr.js';

type Words = {
  button: string;
  title: string;
  close: string;
  intro: string;
  heightCm: string;
  weightKg: string;
  chestCm: string;
  waistCm: string;
  hipCm: string;
  footCm: string;
  optional: string;
  preference: string;
  snug: string;
  regular: string;
  loose: string;
  submit: string;
  missing: string;
  suggest: string;
  /** The headline when the size that fits is not on sale: it names the FIT, never a size the shopper cannot buy. */
  fitsBest: string;
  outBelow: string;
  outAbove: string;
  confidence_high: string;
  confidence_medium: string;
  confidence_low: string;
  between_sizes: string;
  below_chart: string;
  above_chart: string;
  product_runs_small: string;
  product_runs_large: string;
  preference_snug: string;
  preference_loose: string;
  edge_blocked: string;
  inStock: string;
  soldOut: string;
  notOffered: string;
  nearestSmaller: string;
  nearestLarger: string;
  nothingInStock: string;
  add: string;
  adding: string;
  added: string;
  addFailed: string;
  /** The basket was handed the add and cannot say how it went (a store's own script): neither "added" nor "could not add". */
  handedOver: string;
  privacy: string;
  invalidNumber: string;
  outOfBounds: string;
  forget: string;
  remembered: string;
  selectOnPage: string;
  selectedOnPage: string;
  selectFailed: string;
  addFailedSelected: string;
};

const EN: Words = {
  button: 'Find my size',
  title: 'Find my size',
  close: 'Close',
  intro: 'Enter your measurements. They stay on this device.',
  heightCm: 'Height (cm)',
  weightKg: 'Weight (kg)',
  chestCm: 'Chest (cm)',
  waistCm: 'Waist (cm)',
  hipCm: 'Hip (cm)',
  footCm: 'Foot length (cm)',
  optional: 'optional',
  preference: 'How do you like it to fit?',
  snug: 'Snug',
  regular: 'Regular',
  loose: 'Loose',
  submit: 'Suggest a size',
  missing: 'Still missing: {fields}',
  suggest: 'We suggest size {size}',
  fitsBest: 'Size {size} fits you best',
  outBelow: 'Your measurements are below this chart, so we cannot suggest a size.',
  outAbove: 'Your measurements are above this chart, so we cannot suggest a size.',
  confidence_high: 'Your measurements fit this size well.',
  confidence_medium: 'You are between sizes, so we went with the larger one.',
  confidence_low: 'Your measurements are at the edge of the chart, so this is our closest match.',
  between_sizes: 'Your measurements sit between two sizes.',
  below_chart: 'You are below the smallest size on the chart.',
  above_chart: 'You are above the largest size on the chart.',
  product_runs_small: 'This product runs small, so we went one size up.',
  product_runs_large: 'This product runs large, so we went one size down.',
  preference_snug: 'You prefer a snug fit, so we looked one size down.',
  preference_loose: 'You prefer a loose fit, so we looked one size up.',
  edge_blocked: 'You are at the end of the size range, so we could not go further.',
  inStock: 'Size {size} is in stock.',
  soldOut: 'Size {size} is sold out.',
  notOffered: 'This product is not sold in size {size}.',
  nearestSmaller: 'The closest size in stock is {other}, one that runs smaller.',
  nearestLarger: 'The closest size in stock is {other}, one that runs larger.',
  nothingInStock: 'No other size is in stock.',
  add: 'Add size {size} to cart',
  adding: 'Adding…',
  added: 'Added to cart',
  addFailed: 'Could not add. Please pick the size on the page.',
  handedOver: 'Sent to the store. Please check your basket.',
  privacy: 'We do not send your measurements anywhere.',
  invalidNumber: '{field}: please type a number (for example {example}).',
  outOfBounds: '{field} must be between {min} and {max}.',
  forget: 'Forget my saved measurements',
  remembered: 'We remembered your last measurements on this device.',
  selectOnPage: 'Select size {size} on the page',
  selectedOnPage: 'We selected size {size} on the page.',
  selectFailed: 'Please pick size {size} on the page.',
  addFailedSelected: 'We could not add it to the basket, but we selected size {size} on the page. Use the store\'s own add button.',
};

const TR: Words = TR_WORDS;

const PL: Words = { ...EN, ...PL_PATCH };

const DICTIONARIES: Record<string, Words> = { en: EN, tr: TR, pl: PL };

/**
 * Hand a language's phrases to this dictionary (a patch over English). The app preview's frame carries English and Turkish
 * only and is told the one other language it needs, so a table is not downloaded for a language nobody previews.
 */
export function registerAdvisorWords(locale: string, patch: Partial<Record<SizeAdvisorWord, string>>): void {
  DICTIONARIES[locale.toLowerCase().split('-')[0] ?? ''] = { ...EN, ...patch };
}

/** The phrases `locale` reads (its primary subtag), or null for a language with no table (English is read). */
export function advisorWordsFor(locale: string): Readonly<Record<SizeAdvisorWord, string>> | null {
  return (DICTIONARIES[locale.toLowerCase().split('-')[0] ?? ''] ?? null) as Readonly<Record<SizeAdvisorWord, string>> | null;
}

export type SizeAdvisorWord = keyof Words;

/** One phrase in `locale` (primary subtag, English otherwise); `{name}` placeholders are filled from `params`. */
export function advisorString(
  key: SizeAdvisorWord,
  locale: string | null | undefined,
  params?: Record<string, string | number>,
): string {
  const tag = String(locale ?? '').toLowerCase();
  const words = DICTIONARIES[tag] ?? DICTIONARIES[tag.split('-')[0] ?? ''] ?? EN;
  const text = words[key] ?? EN[key];
  return params ? text.replace(/\{(\w+)\}/g, (m, name: string) => (params[name] === undefined ? m : String(params[name]))) : text;
}

/** What a refused field is told to type: an example in the field's own unit. */
const EXAMPLES: Readonly<Record<string, string>> = { heightCm: '170', weightKg: '65', chestCm: '92', waistCm: '78', hipCm: '98', footCm: '26' };

/**
 * One sentence per refused measurement, in the shopper's language — the ONE wording the storefront's
 * window and the app's screen both print, so a typed 250 is told "Height must be between 40 and 230" in
 * both and never "please enter: height". `empty` fields are one sentence together ("Still missing: …");
 * text that is no number and a number past `bounds` are one sentence each. `bounds` is the measure's
 * plausible range (`SIZE_CHART_MEASURE_BOUNDS`), which this file cannot import.
 */
export function measureIssueLines(
  issues: ReadonlyArray<{ measure: string; problem: 'empty' | 'not_a_number' | 'out_of_range' }>,
  locale: string | null | undefined,
  bounds: (measure: string) => readonly [number, number],
): string[] {
  const name = (measure: string) => advisorString(measure as SizeAdvisorWord, locale).replace(/\s*\(.*\)$/, '');
  const lines: string[] = [];
  const empty = issues.filter((issue) => issue.problem === 'empty');
  if (empty.length) lines.push(advisorString('missing', locale, { fields: empty.map((issue) => name(issue.measure)).join(', ') }));
  for (const issue of issues) {
    if (issue.problem === 'not_a_number') {
      lines.push(advisorString('invalidNumber', locale, { field: name(issue.measure), example: EXAMPLES[issue.measure] ?? '170' }));
    } else if (issue.problem === 'out_of_range') {
      const [min, max] = bounds(issue.measure);
      lines.push(advisorString('outOfBounds', locale, { field: name(issue.measure), min, max }));
    }
  }
  return lines;
}
