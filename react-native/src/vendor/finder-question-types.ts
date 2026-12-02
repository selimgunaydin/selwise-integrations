// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/finder-question-types.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The kinds of question a finder asks, in a file of their own.
 *
 * The setup document (`finder-setup.ts`, which carries the validators and
 * imports half of the guided-selling vocabulary) and the wire format
 * (`finder-session.ts`, which the app SDK vendors) both name them. A wire file
 * that had to import the setup file would drag the validators into the SDK, so
 * the list lives here and both import it.
 */

export const FINDER_QUESTION_TYPES = [
  /** One chip of the facet's values, each with the number of products it keeps. */
  'single',
  /** Several chips. */
  'multi',
  /** The stocked sizes, in natural order. */
  'size_grid',
  /** Main-colour swatches. */
  'color_swatch',
  /** Price ranges derived from what is left, with an optional ceiling field. */
  'budget',
  /** A yes / does not matter flag. */
  'flag',
] as const;
export type FinderQuestionType = (typeof FINDER_QUESTION_TYPES)[number];
