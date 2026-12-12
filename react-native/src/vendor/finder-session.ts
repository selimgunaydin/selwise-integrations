// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/finder-session.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * THE FINDER'S WIRE FORMAT — what the widget (and later the app SDK) sends to
 * `POST /public/sites/:siteKey/finders/:finderId/step` and what comes back; the
 * dashboard's simulator speaks the same format.
 *
 * ## One endpoint, a small set of actions
 *
 * The shopper never holds the engine's state: the server keeps it (Redis, 30
 * minutes, under a random session id that names no visitor) and every request
 * is `{ sessionId, action, … }`. The simulator has no session — it hands the
 * `state` back and forth instead, so nothing is stored and nothing is tracked.
 *
 * ## What the response promises (the acceptance criteria)
 *
 * - **No option leads to zero.** Options are only values some remaining
 *   candidate carries. For a HARD facet `count` is the number of candidates
 *   left after choosing it; for a SOFT facet (choosing it removes nobody) it is
 *   the number of candidates that carry the value.
 * - **Same answers, same cards, same order.** Nothing random, nothing read
 *   from the clock; ties break on the product's item code.
 * - **A shown card satisfies every hard condition at render time.** Cards are
 *   read from the live catalogue after the candidate set is decided.
 * - **No model call, ever.** The engine reads an index built beforehand.
 *
 * Shopper-visible text is `LocalizedText`, resolved on the way out of the
 * public API (`?lang=`); a reason line is structured and the widget words it.
 */

type LocalizedText = string | { $i18n: Record<string, string> };
import type { FinderQuestionType } from './finder-question-types.js';
import type { SizeGroup } from './size-systems.js';

/** The kinds of size a grid is split into (`size-systems`): the wire names them, the client words them. */
/** The size systems' own list (`SIZE_GROUPS`): a group added there is a group here. */
export type FinderSizeGroup = SizeGroup;

export const FINDER_STEP_ACTIONS = [
  /** Begin a session. With one opening button, it is opened at once. */
  'start',
  /** Pick the opening button (a branch of the catalogue). */
  'open',
  /** Answer the question asked: `values`, or `budget` for a budget question. */
  'answer',
  /** "Does not matter" / skip the question asked. */
  'skip',
  /** Undo the last answer or skip. */
  'back',
  /** "Show results" now, whatever the thresholds say. */
  'show',
  /** Throw the session's answers away and ask again from the opening. */
  'reset',
  /** Take a chip off: a whole answer, or one value of a multiple choice. */
  'remove',
  /** "Do not show this" — the product's unit leaves the candidates. */
  'exclude',
  /** "Show similar" — the results lean towards one product's look. */
  'similar',
  /** Zero results: accept one of the offered relaxations. */
  'relax',
  /** Re-read the current screen; changes nothing. */
  'view',
  /** Results: show another page of cards (one `result.count` more, up to `FINDER_LIMITS.resultCountMax`). */
  'more',
] as const;
export type FinderStepAction = (typeof FINDER_STEP_ACTIONS)[number];

/** Server limits the public endpoint enforces (the contract so a client can size its input). */
export const FINDER_STEP_LIMITS = {
  /** Steps one session may take. */
  stepsPerSession: 50,
  /** Values one multiple-choice answer may hold. */
  valuesPerAnswer: 12,
  /** One value's text. */
  valueLength: 160,
  /** Minutes a session lives after its last step. */
  sessionMinutes: 30,
  /** Products "do not show this" may remove in one session. */
  excluded: 24,
} as const;

export interface FinderBudgetAnswer {
  min?: number;
  max?: number;
}

export interface FinderStepRequest {
  /** Absent only with `start`. */
  sessionId?: string;
  action: FinderStepAction;
  /** `open`: the opening button's id. */
  openingId?: string;
  /**
   * `start`: the code of the product the shopper is looking at, when the page is one. A finder with branches that name
   * categories opens the branch holding it (a shirt's page asks the shirt questions) instead of the opening screen.
   */
  pageProduct?: string;
  /** `answer` / `skip` / `remove` / `relax`: the question's id. */
  question?: string;
  /** `answer` (single / multi / size / colour / flag) and `remove`: facet values. */
  values?: string[];
  /** `answer` on a budget question. */
  budget?: FinderBudgetAnswer;
  /** `exclude` / `similar`: the card's `unit`. */
  unit?: string;
  /** `relax`: drop the condition, or widen it by one step. */
  relax?: 'remove' | 'widen';
}

// --- what comes back ---------------------------------------------------------

export const FINDER_PHASES = ['opening', 'question', 'results', 'no_match'] as const;
export type FinderPhase = (typeof FINDER_PHASES)[number];

export interface FinderOpeningView {
  id: string;
  label: LocalizedText;
}

export interface FinderOptionView {
  /** The facet value as indexed (a size key, a main colour, a word). What `values` carries back. */
  value: string;
  /** What to draw: the value, except a size (its language-specific form). */
  label: string;
  /** Hard facet: candidates left after choosing it. Soft facet: candidates carrying it. */
  count: number;
  selected: boolean;
  /** A main colour's swatch (colour questions). */
  swatch?: string;
  /** The merchant's picture for this option (`FinderOptionContent.image`); drawn instead of the swatch when both exist. */
  image?: string;
  /**
   * Size questions only, and only when the options span more than one KIND of size (garment letters and
   * shoe numbers and a one-size row): the kind this option belongs to, so the client draws one labelled
   * group per kind instead of one grid that mixes them. Absent on every other question.
   */
  group?: FinderSizeGroup;
}

export interface FinderBudgetRangeView {
  /** Send `{ min, max }` back as the answer. */
  min?: number;
  max?: number;
  count: number;
  selected: boolean;
}

export interface FinderQuestionView {
  id: string;
  facet: string;
  type: FinderQuestionType;
  label: LocalizedText;
  skippable: boolean;
  /** The merchant's line under the question (why it is asked, where to find the answer). */
  help?: LocalizedText;
  /** The question's facet only RANKS (a soft facet): choosing leaves the product count where it is. */
  ranksOnly?: boolean;
  /** Choice questions. */
  options: FinderOptionView[];
  /** Budget questions: ranges from what is left, and the floor / ceiling of the prices. */
  budget?: { currency: string | null; ranges: FinderBudgetRangeView[]; min: number; max: number };
  /** Multiple choice (more than one value may be sent). */
  multiple: boolean;
}

/** A chip: what the shopper chose so far, one tap from being removed. */
export interface FinderSelectionView {
  question: string;
  facet: string;
  label: LocalizedText;
  /** Facet values (or the budget bounds) the chip holds. */
  values: string[];
  budget?: FinderBudgetAnswer;
}

export const FINDER_REASON_KINDS = [
  /** ✓ a verified match. */
  'match',
  /** ≈ a match the model or a rule read ("per product information"). */
  'inferred',
  /** – the product carries no value for this. */
  'unknown',
  /** ✗ a preference the product does not meet. */
  'miss',
] as const;
export type FinderReasonKind = (typeof FINDER_REASON_KINDS)[number];

export interface FinderReason {
  kind: FinderReasonKind;
  /** `size` = "this size is in stock", `budget` = within the budget, `category` = the branch. */
  type: 'facet' | 'size' | 'budget' | 'category';
  question: string;
  facet: string;
  label: LocalizedText;
  /**
   * The facet value (a size key, a colour, a word) the line is about: for a match, the product's own; for a miss
   * or an unknown, the one the shopper ASKED for (so "Doesn't match: Beige" names the colour, not the question).
   */
  value?: string;
  /** What to draw for `value` (a size's language form, a colour's name). */
  valueLabel?: string;
  /** `budget`: the price and the shopper's ceiling. */
  price?: number;
  budget?: FinderBudgetAnswer;
}

export interface FinderSizeView {
  /** The size key the shopper picked. */
  value: string;
  label: string;
  /** The code THIS size's row adds to the basket (`variantCode`), null when the row has no code of its own. */
  variantCode: string | null;
}

export interface FinderResultCard {
  /** Opaque and stable: what `exclude` and `similar` send back. */
  unit: string;
  /** The card's product, in the shape of a recommendation strip's (`PublicProduct`). */
  product: Record<string, unknown>;
  reasons: FinderReason[];
  /** The shopper's size, when they picked one: the stocked row the card adds. */
  size?: FinderSizeView;
}

export type FinderAutoSkipReason = 'coverage' | 'dominant' | 'single_option' | 'no_values';

export interface FinderAutoSkipView {
  question: string;
  reason: FinderAutoSkipReason;
}

export interface FinderRelaxationView {
  question: string;
  action: 'remove' | 'widen';
  label: LocalizedText;
  /** Candidates there would be after it. */
  count: number;
}

export interface FinderStepResponse {
  sessionId: string;
  finderId: string;
  /** The published version the session is bound to. */
  version: number;
  /** Steps taken so far. */
  step: number;
  phase: FinderPhase;
  /** Products still in play. */
  candidates: number;
  /** `opening`: the buttons to pick from. */
  opening?: FinderOpeningView[];
  /** `question`: what to ask now. */
  question?: FinderQuestionView;
  /**
   * The opening the shopper took ("Kadın", "Koşu"), drawn before the chips as where they started: the branch decides
   * every question after it, and a shopper three answers in could no longer see it. Absent on the opening screen and
   * when the finder has a single opening (there was no choice to remind of). Not removable: "Back" leaves it.
   */
  start?: FinderOpeningView;
  /** What the shopper chose so far. */
  selections: FinderSelectionView[];
  progress: { answered: number; limit: number };
  /** Questions the engine skipped on its own, and why. */
  autoSkipped: FinderAutoSkipView[];
  /** `results`: the cards, in order; `total` is how many candidates there were. */
  products?: FinderResultCard[];
  total?: number;
  /**
   * `results`: the channel's default product card, as a strip's `productCard` carries it (null: the
   * channel has none, the client draws the shared minimal card). Cards are the account's library; a
   * result card is drawn with it exactly as a recommendation strip's is.
   */
  productCard?: Record<string, unknown> | null;
  /** `no_match` (or a thin result): what to take off to get products back, with the counts. */
  relaxations?: FinderRelaxationView[];
  /** Whether "Show results" does anything useful (there is at least one candidate). */
  canShowResults: boolean;
  /** Whether "Back" does anything. */
  canGoBack: boolean;
  /** `results`: more products than the cards shown, and room for another page (`action: 'more'`). */
  canShowMore?: boolean;
  /** The catalogue's currency, for budget words. */
  currency: string | null;
  /** The products' storefront list page, when the channel gave one (`Show all in the store`). */
  listUrl?: string | null;
  error?: string;
}

// --- the simulator -----------------------------------------------------------

export type FinderSimulatorSource = { source: 'draft' } | { source: 'version'; version: number };

/** Why the engine did what it did at this step — the simulator's second column. */
export interface FinderStepExplanation {
  /** Candidates before and after the action. */
  candidatesBefore: number;
  candidatesAfter: number;
  /** The branch in force. */
  branch: string | null;
  /** How the next question was picked. */
  selection?: {
    mode: 'fixed' | 'discriminating';
    chosen: string;
    /** Every question that was a candidate, with its entropy (discriminating) or its place in the list. */
    considered: Array<{ question: string; entropy: number | null; coverage: number; skipped: FinderAutoSkipReason | null }>;
  };
  /** Why results were shown instead of another question. */
  stop?: 'threshold' | 'question_limit' | 'no_questions' | 'asked_for';
  /** The thresholds the stop was judged against. */
  thresholds: { resultThreshold: number; questionLimit: number };
}

export interface FinderSimulatorRequest extends Omit<FinderStepRequest, 'sessionId'> {
  source: 'draft' | 'version';
  version?: number;
  /** The `state` the previous response returned; absent with `start`. */
  state?: unknown;
  lang?: string;
}

export interface FinderSimulatorResponse {
  response: FinderStepResponse;
  /** Send this back as `state` on the next request. Opaque. */
  state: unknown;
  explain: FinderStepExplanation;
}
