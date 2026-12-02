// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/size-advice.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * SIZE ADVICE — the one function that turns a shopper's measurements into a size.
 *
 * Pure, synchronous, no dependency beyond the size normalizer and the chart's
 * shape. The storefront widget, the dashboard's chart tester and the app SDK
 * (vendored) all call THIS, so the same measurements give the same size on a
 * product page, in the editor's preview and on a phone (a roadmap acceptance
 * criterion). The measurements never leave the device: the API hands over the
 * chart, this runs where the shopper is.
 *
 * ## The rule, in order
 *
 * 1. **A size per measure.** For each measure the shopper gave and the chart
 *    asks (`askedMeasures`), find the row whose range holds the value. Charts
 *    overlap at their edges (a 175 cm that closes M and opens L), so when two
 *    rows hold it the LARGER wins — between sizes a garment that is a touch
 *    large is returned less often than one that is a touch small. A value in a
 *    gap goes to the nearest row, a tie to the larger.
 * 2. **The largest measure decides.** Height says M, weight says L: L. A tall
 *    light shopper is not made smaller by being light.
 * 3. **At most one size of shift** (`fitShift`). The product's cut (`slim`
 *    runs small, `oversize` runs large) and the shopper's preference (`snug`,
 *    `loose`) each move the answer by one and are added, then clamped to ±1:
 *    a slim shirt for someone who likes room is one size up, not two. At the
 *    ends of the chart nothing moves (`edge_blocked`).
 * 4. **Out of range is said, not hidden.** A value a little past the chart gets
 *    its end size with low confidence; one far past it (`OUT_OF_RANGE_STEPS`
 *    tolerances) gets no size at all — a toddler's height on an adult chart is
 *    a wrong chart, not a size.
 *
 * ## What it returns
 *
 * A LABEL plus structured `reasons` and a `confidence`; never prose. The words
 * the shopper reads are the renderer's (the widget's and the SDK's shopper
 * strings), in the shopper's language.
 *
 * ## Meeting the feed
 *
 * `resolveSizeAvailability` places the feed's own spellings ("4 - M", "SM/MD",
 * "42,5") on the chart through the normalizer, answers whether the advised size
 * is offered and in stock, and — when it is not — names the closest size that
 * IS in stock, ties to the larger.
 *
 * `productFitOf` reads the feed's fit text ("Slim Fit", "Dar kalıp",
 * "oversize") into `slim | regular | oversize`; which feed column carries it is
 * `standardFacetOfField(key) === 'fit'` in `field-aliases`.
 */

import {
  askedMeasures,
  sortSizeChartRows,
  SIZE_CHART_MEASURE_BOUNDS,
  SIZE_CHART_REQUIRED_MEASURES,
  type SizeChartMeasure,
  type SizeChartProductFit,
  type SizeChartRow,
} from './size-chart.js';
import { normalizeSize, type SizeSystem } from './size-systems.js';

export type FitPreference = 'snug' | 'regular' | 'loose';

export const FIT_PREFERENCES: readonly FitPreference[] = ['snug', 'regular', 'loose'];

export type SizeAdviceMeasures = Partial<Record<SizeChartMeasure, number>>;

/** How far a measure can lie past the chart's last row before the answer is "no size", per measure. */
const OUT_OF_RANGE_TOLERANCE: Readonly<Record<SizeChartMeasure, number>> = {
  heightCm: 5,
  weightKg: 5,
  chestCm: 4,
  waistCm: 4,
  hipCm: 4,
  footCm: 0.5,
};

/** Multiples of the tolerance beyond the chart at which the advice gives up. */
export const OUT_OF_RANGE_STEPS = 3;

export type SizeAdviceReason =
  | 'between_sizes'
  | 'below_chart'
  | 'above_chart'
  | 'product_runs_small'
  | 'product_runs_large'
  | 'preference_snug'
  | 'preference_loose'
  | 'edge_blocked';

export type SizeAdviceConfidence = 'high' | 'medium' | 'low';

export interface SizeAdviceInput {
  chart: { system: SizeSystem; rows: readonly SizeChartRow[] };
  measures: SizeAdviceMeasures;
  productFit?: SizeChartProductFit | null;
  preference?: FitPreference | null;
}

export type SizeAdvice =
  | {
      status: 'ok';
      /** The advised row's label, as the chart spells it. */
      label: string;
      /** Its position in the chart's wearing order (0 = smallest). */
      index: number;
      /** The size the measurements alone gave, before the cut and the preference moved it. */
      baseLabel: string;
      /** Rows the cut and the preference moved the answer: -1, 0 or +1. */
      shift: -1 | 0 | 1;
      confidence: SizeAdviceConfidence;
      reasons: SizeAdviceReason[];
    }
  | { status: 'insufficient'; missing: SizeChartMeasure[] }
  | { status: 'out_of_range'; side: 'below' | 'above'; measure: SizeChartMeasure };

/** Whether `value` is a plausible reading of `measure`; anything else is treated as not given. */
export function isPlausibleMeasure(measure: SizeChartMeasure, value: unknown): value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  const [low, high] = SIZE_CHART_MEASURE_BOUNDS[measure];
  return value >= low && value <= high;
}

/**
 * The measures a shopper must still give for this chart: the required ones the
 * chart asks (height, weight, foot) that are missing — or, for a chart that
 * asks none of those, its first asked measure.
 */
export function missingMeasures(
  rows: readonly SizeChartRow[],
  measures: SizeAdviceMeasures,
): SizeChartMeasure[] {
  const asked = askedMeasures(rows);
  const required = asked.filter((m) => SIZE_CHART_REQUIRED_MEASURES.includes(m));
  const must = required.length ? required : asked.slice(0, 1);
  return must.filter((m) => !isPlausibleMeasure(m, measures[m]));
}

/** The shift the product's cut and the shopper's preference ask for, in rows, within ±1. */
export function fitShift(
  productFit: SizeChartProductFit | null | undefined,
  preference: FitPreference | null | undefined,
): { shift: -1 | 0 | 1; reasons: SizeAdviceReason[] } {
  const reasons: SizeAdviceReason[] = [];
  let raw = 0;
  if (productFit === 'slim') {
    raw += 1;
    reasons.push('product_runs_small');
  } else if (productFit === 'oversize') {
    raw -= 1;
    reasons.push('product_runs_large');
  }
  if (preference === 'loose') {
    raw += 1;
    reasons.push('preference_loose');
  } else if (preference === 'snug') {
    raw -= 1;
    reasons.push('preference_snug');
  }
  const shift = Math.max(-1, Math.min(1, raw)) as -1 | 0 | 1;
  return { shift, reasons };
}

interface MeasureHit {
  index: number;
  /** More than one row holds the value, or none does (a gap): the shopper is between sizes. */
  between: boolean;
  /** Past the chart's smallest or largest row. */
  edge: 'below' | 'above' | null;
  /** How far past the edge, in the measure's own unit. */
  beyond: number;
}

function locate(rows: readonly SizeChartRow[], measure: SizeChartMeasure, value: number): MeasureHit {
  let holding = -1;
  let holders = 0;
  let nearest = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  let lowest = Number.POSITIVE_INFINITY;
  let highest = Number.NEGATIVE_INFINITY;
  rows.forEach((row, index) => {
    const range = row[measure];
    if (!range) return;
    lowest = Math.min(lowest, range[0]);
    highest = Math.max(highest, range[1]);
    const distance = Math.max(0, range[0] - value, value - range[1]);
    if (distance === 0) {
      holders += 1;
      holding = index; // rows are in wearing order: the last holder is the larger
    }
    // `<=`: on a tie the later (larger) row wins.
    if (distance <= nearestDistance) {
      nearestDistance = distance;
      nearest = index;
    }
  });
  if (holders > 0) return { index: holding, between: holders > 1, edge: null, beyond: 0 };
  if (value < lowest) return { index: 0, between: false, edge: 'below', beyond: lowest - value };
  if (value > highest) return { index: rows.length - 1, between: false, edge: 'above', beyond: value - highest };
  return { index: nearest, between: true, edge: null, beyond: 0 };
}

export function adviseSize(input: SizeAdviceInput): SizeAdvice {
  const rows = sortSizeChartRows(input.chart.rows, input.chart.system);
  if (rows.length === 0) return { status: 'insufficient', missing: [] };

  const missing = missingMeasures(rows, input.measures);
  if (missing.length) return { status: 'insufficient', missing };

  const hits: { measure: SizeChartMeasure; hit: MeasureHit }[] = [];
  for (const measure of askedMeasures(rows)) {
    const value = input.measures[measure];
    if (!isPlausibleMeasure(measure, value)) continue; // an optional measure left blank
    hits.push({ measure, hit: locate(rows, measure, value) });
  }
  if (hits.length === 0) return { status: 'insufficient', missing: askedMeasures(rows).slice(0, 1) };

  for (const { measure, hit } of hits) {
    if (hit.edge && hit.beyond > OUT_OF_RANGE_TOLERANCE[measure] * OUT_OF_RANGE_STEPS) {
      return { status: 'out_of_range', side: hit.edge, measure };
    }
  }

  const base = Math.max(...hits.map(({ hit }) => hit.index));
  const disagree = hits.some(({ hit }) => hit.index !== base);
  const between = disagree || hits.some(({ hit }) => hit.between);
  const edge = hits.find(({ hit }) => hit.edge);

  const reasons: SizeAdviceReason[] = [];
  if (between) reasons.push('between_sizes');
  if (edge) reasons.push(edge.hit.edge === 'below' ? 'below_chart' : 'above_chart');

  const wanted = fitShift(input.productFit, input.preference);
  const target = Math.max(0, Math.min(rows.length - 1, base + wanted.shift));
  const shift = (target - base) as -1 | 0 | 1;
  reasons.push(...wanted.reasons);
  if (wanted.shift !== 0 && shift === 0) reasons.push('edge_blocked');

  const confidence: SizeAdviceConfidence = edge ? 'low' : between ? 'medium' : 'high';
  return {
    status: 'ok',
    label: rows[target]!.label,
    index: target,
    baseLabel: rows[base]!.label,
    shift,
    confidence,
    reasons,
  };
}

// --- meeting the feed ---------------------------------------------------------

/** What a product offers: the feed's own size spelling and whether that row can be bought. */
export interface SizeOption {
  size: string;
  inStock: boolean;
}

export interface SizeAvailability<T extends SizeOption> {
  /** The option that IS the advised size; `null` when the product does not carry it. */
  match: T | null;
  /** `match` exists and is in stock. */
  inStock: boolean;
  /**
   * When the advised size cannot be bought (not offered, or out of stock): the
   * closest size that can, by position on the chart, ties to the larger.
   * `null` when nothing placeable is in stock.
   */
  alternative: T | null;
  alternativeDirection: 'smaller' | 'larger' | null;
}

function keyOf(text: string, system: SizeSystem): string | null {
  return normalizeSize(text, { system })?.key ?? null;
}

/** Meet the advice with what the product offers. Options the chart cannot place are never proposed as the alternative. */
export function resolveSizeAvailability<T extends SizeOption>(
  chart: { system: SizeSystem; rows: readonly SizeChartRow[] },
  advisedLabel: string,
  options: readonly T[],
): SizeAvailability<T> {
  const rows = sortSizeChartRows(chart.rows, chart.system);
  const positionOfKey = new Map<string, number>();
  rows.forEach((row, index) => {
    const key = keyOf(row.label, chart.system);
    if (key !== null && !positionOfKey.has(key)) positionOfKey.set(key, index);
  });
  const advisedKey = keyOf(advisedLabel, chart.system);
  const advisedPosition = advisedKey === null ? undefined : positionOfKey.get(advisedKey);

  const placed = options
    .map((option) => {
      const key = keyOf(option.size, chart.system);
      return { option, key, position: key === null ? undefined : positionOfKey.get(key) };
    });

  const match = advisedKey === null ? null : (placed.find((entry) => entry.key === advisedKey)?.option ?? null);
  if (match?.inStock) {
    return { match, inStock: true, alternative: null, alternativeDirection: null };
  }

  let best: { option: T; position: number; distance: number } | null = null;
  if (advisedPosition !== undefined) {
    for (const entry of placed) {
      if (!entry.option.inStock || entry.position === undefined) continue;
      const distance = Math.abs(entry.position - advisedPosition);
      // Closer wins; on a tie the larger.
      if (!best || distance < best.distance || (distance === best.distance && entry.position > best.position)) {
        best = { option: entry.option, position: entry.position, distance };
      }
    }
  }
  return {
    match,
    inStock: false,
    alternative: best ? best.option : null,
    alternativeDirection: best && advisedPosition !== undefined ? (best.position < advisedPosition ? 'smaller' : 'larger') : null,
  };
}

// --- the product's cut --------------------------------------------------------

/** Lower-case, no diacritics, Turkish dotted/dotless i folded. */
function foldWords(text: string): string {
  return text
    .replace(/İ/g, 'i')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l');
}

const FIT_WORDS: ReadonlyArray<{ fit: SizeChartProductFit; words: readonly string[] }> = [
  {
    fit: 'slim',
    words: [
      'slim', 'skinny', 'fitted', 'tight', 'body fit', 'bodyfit', 'muscle', 'super slim', 'extra slim',
      'dar', 'dar kalip', 'daracik', 'vucuda oturan', 'ince kesim',
      'dopasowany', 'obcisly', 'przylegajacy',
    ],
  },
  {
    fit: 'oversize',
    words: [
      'oversize', 'oversized', 'over size', 'loose', 'relaxed', 'baggy', 'wide', 'boxy', 'roomy',
      'bol', 'bol kalip', 'genis', 'rahat kalip', 'salas',
      'luzny', 'szeroki', 'szeroka',
    ],
  },
  {
    fit: 'regular',
    words: [
      'regular', 'standard', 'classic', 'normal', 'straight', 'comfort', 'medium fit',
      'standart', 'klasik', 'standart kalip', 'normal kalip',
      'regularny', 'klasyczny', 'standardowy',
    ],
  },
];

/**
 * Read a feed's fit text. Whole-word match, so "slimline" is not "slim" and
 * "wide leg" in a trouser title is read only when it is in the fit column the
 * caller chose. Slim is checked before oversize before regular, so "slim fit,
 * regular length" is slim. `null` when the text names no cut.
 */
export function productFitOf(text: unknown): SizeChartProductFit | null {
  if (typeof text !== 'string') return null;
  const folded = ` ${foldWords(text).replace(/[^a-z0-9]+/g, ' ').trim()} `;
  if (folded.trim() === '') return null;
  for (const { fit, words } of FIT_WORDS) {
    if (words.some((word) => folded.includes(` ${word} `))) return fit;
  }
  return null;
}

/** The unit a typed measurement may carry, per measure: a length is cm (or m), a weight kg. */
const MEASURE_UNITS: Readonly<Record<SizeChartMeasure, readonly string[]>> = {
  heightCm: ['cm', 'm'],
  weightKg: ['kg'],
  chestCm: ['cm', 'm'],
  waistCm: ['cm', 'm'],
  hipCm: ['cm', 'm'],
  footCm: ['cm'],
};

/**
 * One typed measurement, read the way the window and the app's screen both read it: a comma is a
 * decimal point, a unit the measure owns may follow it ("170 cm", "70kg", "1,70 m"), blank or anything that
 * is not a finite number is "not typed" (`undefined`). With `measure` given, a unit that is not that
 * measure's is not a number either ("70 kg" in the height field), and a bare height written in metres
 * ("1.70") is read as centimetres — the bounds (`isPlausibleMeasure`) judge the rest.
 */
export function parseMeasureText(value: string, measure?: SizeChartMeasure): number | undefined {
  const match = /^(-?\d+(?:[.,]\d+)?)\s*(cm|m|kg)?\.?$/i.exec(value.trim());
  if (!match) return undefined;
  const number = Number(match[1]!.replace(',', '.'));
  if (!Number.isFinite(number)) return undefined;
  const unit = match[2]?.toLowerCase();
  if (!measure) return unit === 'm' ? Math.round(number * 1000) / 10 : number;
  if (unit && !MEASURE_UNITS[measure].includes(unit)) return undefined;
  if (unit === 'm' || (!unit && measure === 'heightCm' && number > 0.4 && number < 2.5)) {
    return Math.round(number * 1000) / 10;
  }
  return number;
}

export type MeasureProblem = 'empty' | 'not_a_number' | 'out_of_range';
export interface MeasureIssue {
  measure: SizeChartMeasure;
  problem: MeasureProblem;
}

/**
 * What a shopper typed, read once for every surface: the measures that read and are plausible, and one
 * issue for each field that did not — `empty` (a required one left blank), `not_a_number` (text that is
 * no measurement) or `out_of_range` (a number past `SIZE_CHART_MEASURE_BOUNDS`). The old "please enter:
 * height, weight" answered all three the same way, so a typed 250 was told it was missing.
 */
export function readTypedMeasures(
  rows: readonly SizeChartRow[],
  typed: Partial<Record<SizeChartMeasure, string>>,
): { measures: SizeAdviceMeasures; issues: MeasureIssue[] } {
  const measures: SizeAdviceMeasures = {};
  const issues: MeasureIssue[] = [];
  const asked = askedMeasures(rows);
  const required = asked.filter((m) => SIZE_CHART_REQUIRED_MEASURES.includes(m));
  const must = new Set(required.length ? required : asked.slice(0, 1));
  for (const measure of asked) {
    const text = (typed[measure] ?? '').trim();
    if (!text) {
      if (must.has(measure)) issues.push({ measure, problem: 'empty' });
      continue;
    }
    const value = parseMeasureText(text, measure);
    if (value === undefined) issues.push({ measure, problem: 'not_a_number' });
    else if (!isPlausibleMeasure(measure, value)) issues.push({ measure, problem: 'out_of_range' });
    else measures[measure] = value;
  }
  return { measures, issues };
}

/**
 * What a surface says about an advice, as DECISIONS and word keys — never prose. The storefront's
 * window and the app's screen both call this, so the same measurements give the same sentences and
 * the same "add this size" target on the web and in an app; each only draws it.
 *
 *  - `none`: the measurements were not enough (the caller asks for the missing ones first).
 *  - `out_of_range`: the shopper is past the chart on `side`; no size is suggested.
 *  - `advice`: the size, how sure, why (the reasons a sentence is worth — the three that restate
 *    the size are left out), whether it can be bought, and what to put in the basket: the advised
 *    size when it is in stock, else the closest size that is, else nothing (`target: null`).
 */
export type SizeAdviceView<T extends SizeOption> =
  | { kind: 'none' }
  | { kind: 'out_of_range'; side: 'below' | 'above' }
  | {
      kind: 'advice';
      label: string;
      confidence: SizeAdviceConfidence;
      /** Word keys of `size-advisor-strings`. */
      reasons: string[];
      stock: 'in_stock' | 'sold_out' | 'not_offered';
      alternative: { option: T; direction: 'smaller' | 'larger' } | null;
      target: T | null;
    };

export function describeSizeAdvice<T extends SizeOption>(
  chart: { system: SizeSystem; rows: readonly SizeChartRow[] },
  advice: SizeAdvice,
  options: readonly T[],
): SizeAdviceView<T> {
  if (advice.status === 'insufficient') return { kind: 'none' };
  if (advice.status === 'out_of_range') return { kind: 'out_of_range', side: advice.side };
  const availability = resolveSizeAvailability(chart, advice.label, options);
  const stock = availability.inStock ? 'in_stock' : availability.match ? 'sold_out' : 'not_offered';
  const alternative =
    !availability.inStock && availability.alternative
      ? { option: availability.alternative, direction: availability.alternativeDirection ?? 'larger' }
      : null;
  return {
    kind: 'advice',
    label: advice.label,
    confidence: advice.confidence,
    reasons: advice.reasons.filter((r) => r !== 'between_sizes' && r !== 'below_chart' && r !== 'above_chart'),
    stock,
    alternative,
    target: availability.inStock ? availability.match : (availability.alternative ?? null),
  };
}
