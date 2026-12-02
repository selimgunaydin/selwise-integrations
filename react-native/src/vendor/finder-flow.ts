// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/finder-flow.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * THE FINDER'S FLOW — what the storefront widget and the app SDK both do with
 * the wire format (`finder-session.ts`), written once.
 *
 * The step endpoint answers; two clients draw the answer (a lazy chunk of the
 * widget, a native component of the SDK). Everything that is a DECISION rather
 * than a drawing lives here, so the two cannot disagree about it:
 *
 * - **What a tap sends** (`answerRequest`, `budgetRequest`, `removeRequest`, …) and how a
 *   multiple choice is built up before it is sent (`toggleChoice`).
 * - **What a budget ceiling typed by hand means** (`parseBudgetCeiling`).
 * - **How a reason line is worded** (`reasonLine`): the engine sends structure and a
 *   language-specific value, the client says it in the shopper's language. The words
 *   themselves are `@selwise/locale-contract/finder-strings`; this file names only
 *   which phrase a reason needs.
 * - **Which events a step raises** (`finderEventsOf`) and what each carries
 *   (`FINDER_EVENTS`): the funnel the finder's report reads (`finder-report.ts` is where
 *   its metadata is defined), and the touches the ledger credits. `finder_*` are consent
 *   `marketing`. `finder_answered` names the question and whether it was answered or skipped,
 *   never the value; the choices appear only in a `finder_no_match`'s and a `finder_results`' `path`, the
 *   two places the report needs them (which combinations leave a shopper with nothing, and which
 *   combinations ended in an order).
 *
 * Imports only the wire format; it is vendored into the published app SDK
 * (`scripts/sync-vendored-page-targeting.js`) and read by a lazy chunk, so it
 * stays small and dependency-free.
 */

import { finderPathOf } from './finder-report.js';
import {
  FINDER_STEP_LIMITS,
  type FinderBudgetAnswer,
  type FinderBudgetRangeView,
  type FinderPhase,
  type FinderQuestionView,
  type FinderReason,
  type FinderRelaxationView,
  type FinderResultCard,
  type FinderSelectionView,
  type FinderStepRequest,
  type FinderStepResponse,
} from './finder-session.js';

/** `tracking_events.entity_type` of every event a finder writes; `entity_id` is the finder's id. */
export const FINDER_ENTITY_TYPE = 'finder';

/** The canonical event names a finder writes (`CONSENT_EVENT_CATEGORIES`: the `finder_*` four are `marketing`). */
export const FINDER_EVENTS = {
  /** A session began (the shopper opened or started the finder). */
  started: 'finder_started',
  /** A question was answered or skipped. */
  answered: 'finder_answered',
  /** The session reached its results. */
  results: 'finder_results',
  /** The session ended with nothing left to show. */
  noMatch: 'finder_no_match',
  /** The finder was SHOWN (viewability rule); the ledger's "shown". */
  impression: 'impression',
  /** A result card was opened. Credited like a recommendation click. */
  productClick: 'product_click',
  /** A result card put a product in the basket. */
  addToCart: 'add_to_cart',
} as const;

/** What one event carries, built in one place so the web and the app write the same rows. */
export interface FinderEventDraft {
  name: (typeof FINDER_EVENTS)[keyof typeof FINDER_EVENTS];
  metadata: Record<string, string | number | boolean>;
}

// --- requests ----------------------------------------------------------------------

/** A new session; `pageProduct` is the product the shopper is on, when the page is one (the finder may open its branch). */
export function startRequest(pageProduct?: string | null): FinderStepRequest {
  return pageProduct ? { action: 'start', pageProduct } : { action: 'start' };
}

export function openRequest(openingId: string): FinderStepRequest {
  return { action: 'open', openingId };
}

/** A choice question's answer: the facet values the shopper picked (as the options carry them). */
export function answerRequest(question: Pick<FinderQuestionView, 'id'>, values: readonly string[]): FinderStepRequest {
  return { action: 'answer', question: question.id, values: values.slice(0, FINDER_STEP_LIMITS.valuesPerAnswer) };
}

/** A budget question's answer: a range the engine offered, or a ceiling the shopper typed. */
export function budgetRequest(question: Pick<FinderQuestionView, 'id'>, budget: FinderBudgetAnswer): FinderStepRequest {
  return { action: 'answer', question: question.id, budget };
}

/** "Does not matter". */
export function skipRequest(question: Pick<FinderQuestionView, 'id'>): FinderStepRequest {
  return { action: 'skip', question: question.id };
}

/** A chip taken off: the whole answer, which asks the question again. */
export function removeRequest(selection: Pick<FinderSelectionView, 'question'>): FinderStepRequest {
  return { action: 'remove', question: selection.question };
}

/** "Show results" / back / start over / re-read the screen: the actions that name nothing. */
export function plainRequest(action: 'show' | 'back' | 'reset' | 'view' | 'more'): FinderStepRequest {
  return { action };
}

/** Accept one of the offered relaxations of a zero result. */
export function relaxRequest(relaxation: Pick<FinderRelaxationView, 'question' | 'action'>): FinderStepRequest {
  return { action: 'relax', question: relaxation.question, relax: relaxation.action };
}

/** "Do not show this" and "Show similar", by the card's `unit`. */
export function unitRequest(action: 'exclude' | 'similar', card: Pick<FinderResultCard, 'unit'>): FinderStepRequest {
  return { action, unit: card.unit };
}

// --- answering ---------------------------------------------------------------------

/** The values a question currently has selected (what the server last said, or the shopper's draft). */
export function selectedValuesOf(question: Pick<FinderQuestionView, 'options'>): string[] {
  return question.options.filter((option) => option.selected).map((option) => option.value);
}

/**
 * The shopper tapped `value` while building an answer. A single choice is that
 * one value; a multiple choice toggles it, up to what one answer may hold.
 */
export function toggleChoice(question: Pick<FinderQuestionView, 'multiple'>, current: readonly string[], value: string): string[] {
  if (!question.multiple) return [value];
  if (current.includes(value)) return current.filter((item) => item !== value);
  if (current.length >= FINDER_STEP_LIMITS.valuesPerAnswer) return [...current];
  return [...current, value];
}

/** Whether tapping an option answers at once (a single choice) or only selects it (a multiple choice). */
export function answersOnTap(question: Pick<FinderQuestionView, 'multiple' | 'type'>): boolean {
  return !question.multiple && question.type !== 'budget';
}

/**
 * A ceiling typed by hand: "1500", "1.500", "1.500,50", "1 500", "1,500.50".
 * The last separator is the decimal one unless a lone separator is followed by
 * exactly three digits (a thousands separator). Anything that is not a positive
 * finite number is `null`, never a guess.
 */
export function parseBudgetCeiling(text: string): number | null {
  // A currency sign or a word around the number is fine ("500 zł", "₺500"); a sign, or letters inside it, are not.
  if (/^\s*[-+]/.test(text)) return null;
  const compact = text.replace(/\s/g, '').replace(/^[^\d]+|[^\d]+$/g, '');
  if (!/^\d[\d.,]*$/.test(compact)) return null;
  const lastDot = compact.lastIndexOf('.');
  const lastComma = compact.lastIndexOf(',');
  let normalized: string;
  if (lastDot >= 0 && lastComma >= 0) {
    const decimal = lastDot > lastComma ? '.' : ',';
    const thousands = decimal === '.' ? ',' : '.';
    normalized = compact.split(thousands).join('').replace(decimal, '.');
  } else if (lastDot >= 0 || lastComma >= 0) {
    const separator = lastDot >= 0 ? '.' : ',';
    const parts = compact.split(separator);
    const lone = parts.length === 2;
    const groups = !lone || (parts[1]?.length === 3 && (parts[0]?.length ?? 0) <= 3 && parts[0] !== '0');
    normalized = groups ? parts.join('') : `${parts[0]}.${parts[1]}`;
  } else {
    normalized = compact;
  }
  const value = Number(normalized);
  return Number.isFinite(value) && value > 0 && value <= 1e9 ? Math.round(value * 100) / 100 : null;
}

/** Whether a facet value reads as "yes" (a flag question's one option). */
export function isAffirmativeValue(value: string): boolean {
  return /^(true|yes|1|evet|var|tak|ja|oui|si)$/i.test(value.trim());
}

// --- words -------------------------------------------------------------------------

/** The phrases the flow itself needs (all are in `finder-strings`; its spec checks it). */
export type FinderFlowWord =
  | 'budgetUpTo'
  | 'budgetBetween'
  | 'budgetFrom'
  | 'budgetAny'
  | 'reasonSize'
  | 'reasonSizeUnknown'
  | 'reasonBudgetMax'
  | 'reasonBudgetRange'
  | 'reasonBudgetMin'
  | 'reasonFacet'
  | 'reasonInferred'
  | 'reasonUnknown'
  | 'reasonMiss'
  | 'reasonCategory';

/** `(key, params) => text` in the shopper's language. */
export type FinderSay = (key: FinderFlowWord, params: Record<string, string | number>) => string;

const MARKS = { match: '✓', inferred: '≈', unknown: '–', miss: '✗' } as const;

/** A `LocalizedText` that came over the wire is already one language (`?lang=`); anything else reads as empty. */
export function wireText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export interface FinderReasonLine {
  kind: FinderReason['kind'];
  /** ✓ a verified match · ≈ read from the product's information · – no information · ✗ not met. */
  mark: '✓' | '≈' | '–' | '✗';
  text: string;
}

/**
 * One reason as a line to draw. `say` words it, `money` writes an amount in the
 * channel's currency; a card shows at most the first few (the setup's `maxReasons`
 * already cut the list).
 */
export function reasonLine(reason: FinderReason, say: FinderSay, money: (amount: number) => string): FinderReasonLine {
  const label = wireText(reason.label);
  const value = reason.valueLabel ?? reason.value ?? '';
  const mark = MARKS[reason.kind];
  let text: string;
  if (reason.type === 'size') {
    text = reason.kind === 'unknown' || reason.kind === 'miss'
      ? say(reason.kind === 'miss' ? 'reasonMiss' : 'reasonSizeUnknown', { label: value || label })
      : say('reasonSize', { size: value });
  } else if (reason.type === 'budget') {
    const { min, max } = reason.budget ?? {};
    text =
      typeof min === 'number' && min > 0 && typeof max === 'number'
        ? say('reasonBudgetRange', { min: money(min), max: money(max), price: money(reason.price ?? 0) })
        : typeof max === 'number'
          ? say('reasonBudgetMax', { max: money(max), price: money(reason.price ?? 0) })
          : say('reasonBudgetMin', { min: money(min ?? 0), price: money(reason.price ?? 0) });
  } else if (reason.type === 'category') {
    text = say('reasonCategory', { label: value || label });
  } else if (reason.kind === 'unknown') {
    text = say('reasonUnknown', { label: value || label });
  } else if (reason.kind === 'miss') {
    text = say('reasonMiss', { label: value || label });
  } else {
    text = say(reason.kind === 'inferred' ? 'reasonInferred' : 'reasonFacet', { label, value: value || label });
  }
  return { kind: reason.kind, mark, text };
}

/**
 * A budget in words: "up to 450", "300 – 450", "from 300". The same phrases name a range
 * the engine offers and the chip a shopper's answer leaves behind.
 */
export function budgetLabel(budget: FinderBudgetAnswer | Pick<FinderBudgetRangeView, 'min' | 'max'>, say: FinderSay, money: (amount: number) => string): string {
  const hasMin = typeof budget.min === 'number' && budget.min > 0;
  const hasMax = typeof budget.max === 'number';
  if (hasMin && hasMax) return say('budgetBetween', { min: money(budget.min as number), max: money(budget.max as number) });
  if (hasMax) return say('budgetUpTo', { max: money(budget.max as number) });
  if (hasMin) return say('budgetFrom', { min: money(budget.min as number) });
  return say('budgetAny', {});
}

// --- events ------------------------------------------------------------------------

/**
 * The events one answered step raises, given what the shopper did and what the
 * screen was before and after. Pure, so the web and the app write the same funnel.
 *
 * - `start` → `finder_started`.
 * - `answer` / `skip` → `finder_answered` (`question` and `kind: 'answer' | 'skip'`, the report's
 *   fields, plus the facet and the candidates left — never the value chosen).
 * - Entering the results → `finder_results` ONCE per arrival (hiding or finding similar products
 *   re-draws the results; that is not another arrival); entering "nothing left" → `finder_no_match`.
 */
export function finderEventsOf(
  request: Pick<FinderStepRequest, 'action' | 'question'>,
  before: Pick<FinderStepResponse, 'phase'> | null,
  after: FinderStepResponse,
): FinderEventDraft[] {
  const out: FinderEventDraft[] = [];
  const base = { version: after.version, step: after.step };
  if (request.action === 'start') out.push({ name: FINDER_EVENTS.started, metadata: base });
  if ((request.action === 'answer' || request.action === 'skip') && request.question) {
    const question = after.selections.find((selection) => selection.question === request.question);
    out.push({
      name: FINDER_EVENTS.answered,
      metadata: {
        ...base,
        question: request.question,
        ...(question ? { facet: question.facet } : {}),
        kind: request.action === 'skip' ? 'skip' : 'answer',
        candidates: after.candidates,
      },
    });
  }
  const arrived = (phase: FinderPhase) => after.phase === phase && before?.phase !== phase;
  if (arrived('results')) {
    // The answers that led here (`question=value|…`, `finderPathOf`): the report's "which path became an order"
    // finds the order's visit by this event, so the path is written where the shopper arrived, not at the end.
    const path = finderPathOf(after.selections);
    out.push({
      name: FINDER_EVENTS.results,
      metadata: {
        ...base,
        candidates: after.candidates,
        shown: after.products?.length ?? 0,
        answered: after.progress.answered,
        asked: request.action === 'show',
        ...(path ? { path } : {}),
      },
    });
  }
  if (arrived('no_match')) {
    // What the shopper had chosen, `question=value|…` (`finderPathOf`): the report's dead ends.
    const path = finderPathOf(after.selections);
    out.push({ name: FINDER_EVENTS.noMatch, metadata: { ...base, answered: after.progress.answered, ...(path ? { path } : {}) } });
  }
  return out;
}

/** What a result card's click or add carries. `productItemCode` is how the ledger finds the product's order lines. */
export function cardEventMetadata(
  card: FinderResultCard,
  position: number,
  extra: Record<string, string | number | boolean> = {},
): Record<string, string | number | boolean> {
  const code = String((card.product as { itemCode?: unknown }).itemCode ?? (card.product as { id?: unknown }).id ?? '');
  return {
    ...(code ? { productItemCode: code } : {}),
    position,
    ...(card.size ? { size: card.size.value } : {}),
    ...extra,
  };
}

/** The shape of the visible screen the clients switch on. */
export function screenOf(response: Pick<FinderStepResponse, 'phase' | 'question' | 'opening'>): 'opening' | 'question' | 'results' | 'no_match' {
  if (response.phase === 'question' && response.question) return 'question';
  if (response.phase === 'opening' && response.opening?.length) return 'opening';
  if (response.phase === 'results') return 'results';
  return 'no_match';
}

// --- who owns a place on the page --------------------------------------------------------

/** The part of a placement the ownership rule reads (`FinderPlacement` satisfies it). */
export interface PlacementSpotInput {
  id: string;
  kind: 'inline' | 'button' | 'floating';
  selector?: string;
  position?: string;
  pageTypes?: string[];
  includeUrls?: string[];
  excludeUrls?: string[];
}

/**
 * The place a placement takes. A page has ONE floating launcher, whatever its corner: two launchers in
 * different corners are still two pop-in buttons competing for a phone's screen, and two in one corner sat on the
 * very same pixels (Ardisa, 2026-11-26: both drawn, the lower one unreachable, while the publish dialog said only one
 * of them could be seen). An inline starter or a store's own button is a spot of its own per element and way.
 */
export function placementSpot(placement: PlacementSpotInput): string {
  if (placement.kind === 'floating') return 'floating';
  return `${placement.kind}|${placement.selector ?? ''}|${placement.kind === 'inline' ? (placement.position ?? 'inside') : ''}`;
}

/** Whether a placement is offered on a kind of page (an empty or absent list is every page). */
export function placementOffered(placement: Pick<PlacementSpotInput, 'pageTypes'>, pageType: string | undefined): boolean {
  const types = Array.isArray(placement.pageTypes) ? placement.pageTypes : [];
  return types.length === 0 || (pageType !== undefined && types.includes(pageType));
}

/** Whether two placements can be offered on the same page: either lists every page, or they share a kind. */
export function placementsShareAPage(a: Pick<PlacementSpotInput, 'pageTypes'>, b: Pick<PlacementSpotInput, 'pageTypes'>): boolean {
  const x = a.pageTypes ?? [];
  const y = b.pageTypes ?? [];
  return x.length === 0 || y.length === 0 || x.some((type) => y.includes(type));
}

/**
 * Which finder draws each spot on THIS page. `entries` come in PRIORITY order — the channel's live finders, the one
 * published most recently first (`readConfigFinders`): a merchant who has just published a finder expects to see it,
 * and the rule is one they can state ("the last one published wins the spot"). The first placement offered here to claim
 * a spot owns it; a later one is `superseded`, and the widget reports it (`Selwise.explain()`) instead of drawing it on
 * top of the owner. The finder stays reachable through its other placements and `Selwise.openFinder(id)`.
 */
export function resolvePlacementOwners<Entry extends { id: string; placements?: readonly PlacementSpotInput[] }>(
  entries: readonly Entry[],
  pageType: string | undefined,
  /** Whether a placement is offered on this page: the page KIND by default; the storefront passes the address-aware rule (`placementOfferedAt`). */
  offered: (placement: PlacementSpotInput) => boolean = (placement) => placementOffered(placement, pageType),
): { superseded: Map<string, string> } {
  const owner = new Map<string, string>();
  const superseded = new Map<string, string>();
  for (const entry of entries) {
    for (const placement of entry.placements ?? []) {
      if (!offered(placement)) continue;
      const spot = placementSpot(placement);
      const holder = owner.get(spot);
      if (holder === undefined) owner.set(spot, entry.id);
      else if (holder !== entry.id) superseded.set(`${entry.id}:${placement.id}`, holder);
    }
  }
  return { superseded };
}
