// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/guided-selling/size-chart.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * SIZE CHART — the shape of a merchant's chart, and what makes one valid.
 *
 * A chart is the ACCOUNT's (`size_charts`, organization-owned like the five
 * libraries) and answers one question: given a shopper's measurements, which
 * LABEL of one size system fits. It does not know about a product's stock or
 * the feed's size spellings — `size-advice.ts` meets the two.
 *
 * No dependency, no DOM: the dashboard editor, the API validator, the widget
 * and the app SDK (vendored) read the same file.
 *
 * ## Shape
 *
 * `rows` is a list of `{ label, <measure>: [min, max] … }`. A row names the size
 * (`label`, spelled in the chart's `system`; the normalizer decides what "M" and
 * "4 - M" mean) and, for every measure it carries, the INCLUSIVE range of the
 * body that size is made for. Ranges of neighbouring rows may overlap or leave
 * a gap — real charts do both; the advice function resolves it, the editor
 * only warns.
 *
 * ## Which measures a chart asks
 *
 * The measures present in EVERY row (`askedMeasures`): a chart whose rows all
 * carry height and weight asks for those two; one that also carries chest on
 * every row asks it as well. A measure on only some rows is not asked — a
 * question the chart cannot judge for every size is not a question. Height,
 * weight and foot length are required of the shopper; chest, waist and hip are
 * optional refinements.
 *
 * ## Scope
 *
 * Which products a chart serves: brands, category NODES (matched as a subtree
 * from the root, `matchesCategoryPaths(…, 'subtree')`) and genders
 * (`product_traits.gender`). A scope must NAME at least one dimension — an
 * empty scope would be a chart that claims every product, including a garden
 * hose — and every dimension it names must hold. When several charts serve one
 * product the most specific wins (`sizeChartSpecificity`).
 */

import { compareNormalizedSizes, isSizeSystem, normalizeSize, type SizeSystem } from './size-systems.js';

export const SIZE_CHART_NAME_MAX_LENGTH = 150;
export const SIZE_CHART_MAX_ROWS = 60;
/** Entries per scope dimension; a chart naming more is a chart that names the catalogue. */
export const SIZE_CHART_SCOPE_MAX_ENTRIES = 50;
export const SIZE_CHART_SCOPE_ENTRY_MAX_LENGTH = 200;
export const SIZE_CHART_LABEL_MAX_LENGTH = 40;

export const SIZE_CHART_MEASURES = [
  'heightCm',
  'weightKg',
  'chestCm',
  'waistCm',
  'hipCm',
  'footCm',
] as const;

export type SizeChartMeasure = (typeof SIZE_CHART_MEASURES)[number];

/** The measures a shopper MUST answer when the chart asks them. */
export const SIZE_CHART_REQUIRED_MEASURES: readonly SizeChartMeasure[] = [
  'heightCm',
  'weightKg',
  'footCm',
];

/** Plausible bounds of one measure, in its unit: a value outside is a typo, not a body. */
export const SIZE_CHART_MEASURE_BOUNDS: Readonly<Record<SizeChartMeasure, readonly [number, number]>> = {
  heightCm: [40, 230],
  weightKg: [2, 250],
  chestCm: [30, 200],
  waistCm: [30, 200],
  hipCm: [30, 220],
  footCm: [8, 35],
};

export const SIZE_CHART_GENDERS = ['male', 'female', 'unisex', 'kids'] as const;
export type SizeChartGender = (typeof SIZE_CHART_GENDERS)[number];

export type MeasureRange = readonly [number, number];

export interface SizeChartRow {
  /** The size, spelled in the chart's system. */
  label: string;
  heightCm?: MeasureRange;
  weightKg?: MeasureRange;
  chestCm?: MeasureRange;
  waistCm?: MeasureRange;
  hipCm?: MeasureRange;
  footCm?: MeasureRange;
}

export interface SizeChartScope {
  brands: string[];
  /** Category paths as the catalogue writes them ("Giyim > Erkek > Tişört"); a node takes its subtree. */
  categories: string[];
  genders: SizeChartGender[];
}

export const EMPTY_SIZE_CHART_SCOPE: SizeChartScope = { brands: [], categories: [], genders: [] };

export type SizeChartIssueCode =
  | 'name_required'
  | 'name_too_long'
  | 'system_unknown'
  | 'rows_required'
  | 'rows_too_many'
  | 'label_required'
  | 'label_too_long'
  | 'label_invalid'
  | 'label_duplicate'
  | 'measure_missing'
  | 'range_invalid'
  | 'range_out_of_bounds'
  | 'scope_empty'
  | 'scope_too_large'
  | 'gender_unknown'
  | 'rows_unordered'
  | 'scope_gender_only'
  | 'range_overlap'
  | 'range_gap'
  | 'measure_partial';

export interface SizeChartIssue {
  code: SizeChartIssueCode;
  /** Index of the row, when the issue belongs to one. */
  row?: number;
  measure?: SizeChartMeasure;
  /** `error` blocks a save; `warning` is shown (gaps, overlaps, order) and saves. */
  severity: 'error' | 'warning';
}

function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readRange(value: unknown): MeasureRange | null {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [a, b] = value;
  if (!finite(a) || !finite(b)) return null;
  return [Math.round(a * 10) / 10, Math.round(b * 10) / 10];
}

/**
 * Read stored or submitted rows into the canonical shape, dropping what is not
 * a row. Never throws: a row that fails `validateSizeChart` is reported there;
 * this only makes the value safe to look at.
 */
export function readSizeChartRows(value: unknown): SizeChartRow[] {
  if (!Array.isArray(value)) return [];
  const rows: SizeChartRow[] = [];
  for (const raw of value.slice(0, SIZE_CHART_MAX_ROWS)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const record = raw as Record<string, unknown>;
    const label = typeof record.label === 'string' ? record.label.trim().slice(0, SIZE_CHART_LABEL_MAX_LENGTH) : '';
    const row: SizeChartRow = { label };
    for (const measure of SIZE_CHART_MEASURES) {
      const range = readRange(record[measure]);
      if (range) row[measure] = range;
    }
    rows.push(row);
  }
  return rows;
}

function cleanList(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== 'string') continue;
    const text = entry.replace(/\s+/g, ' ').trim().slice(0, SIZE_CHART_SCOPE_ENTRY_MAX_LENGTH);
    const key = text.toLowerCase();
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= max) break;
  }
  return out;
}

export function isSizeChartGender(value: unknown): value is SizeChartGender {
  return typeof value === 'string' && (SIZE_CHART_GENDERS as readonly string[]).includes(value);
}

/** Read a stored scope into its canonical shape; unknown genders are dropped here and reported by the validator. */
export function readSizeChartScope(value: unknown): SizeChartScope {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...EMPTY_SIZE_CHART_SCOPE, brands: [], categories: [], genders: [] };
  const record = value as Record<string, unknown>;
  const genders = Array.isArray(record.genders)
    ? Array.from(new Set(record.genders.filter(isSizeChartGender)))
    : [];
  return {
    brands: cleanList(record.brands, SIZE_CHART_SCOPE_MAX_ENTRIES),
    categories: cleanList(record.categories, SIZE_CHART_SCOPE_MAX_ENTRIES),
    genders,
  };
}

export function sizeChartScopeIsEmpty(scope: SizeChartScope): boolean {
  return scope.brands.length === 0 && scope.categories.length === 0 && scope.genders.length === 0;
}

/**
 * How many dimensions the scope names, with a deeper category worth more: the
 * tie-break between two charts that both serve a product ("Erkek > Tişört"
 * beats "Erkek"). Larger is more specific.
 */
export function sizeChartSpecificity(scope: SizeChartScope): number {
  let score = 0;
  if (scope.brands.length) score += 100;
  if (scope.genders.length) score += 100;
  if (scope.categories.length) {
    const deepest = Math.max(
      ...scope.categories.map((path) => path.split('>').filter((part) => part.trim()).length),
    );
    score += 100 + deepest;
  }
  return score;
}

/**
 * The measures a chart asks of the shopper: those on EVERY row, in the
 * canonical order. Empty only for an invalid chart.
 */
export function askedMeasures(rows: readonly SizeChartRow[]): SizeChartMeasure[] {
  if (rows.length === 0) return [];
  return SIZE_CHART_MEASURES.filter((measure) => rows.every((row) => row[measure] !== undefined));
}

/** Rows in the system's natural order (XS before S before M). Stable; does not mutate. */
export function sortSizeChartRows(rows: readonly SizeChartRow[], system: SizeSystem): SizeChartRow[] {
  const keyed = rows.map((row) => ({ row, size: normalizeSize(row.label, { system }) }));
  keyed.sort((a, b) =>
    a.size && b.size ? compareNormalizedSizes(a.size, b.size) : a.size ? -1 : b.size ? 1 : 0,
  );
  return keyed.map((entry) => entry.row);
}

/** The label a row is stored under: the normalizer's canonical spelling, else the text as written. */
export function canonicalSizeLabel(label: string, system: SizeSystem): string {
  const normalized = normalizeSize(label, { system });
  return normalized ? normalized.label : label.trim();
}

/**
 * Judge a chart. `errors` block a save; `warnings` (rows out of order, a range
 * that leaves a gap or overlaps the next) are reported and saved — a real chart
 * has both and the advice function resolves them.
 */
export function validateSizeChart(input: {
  name: unknown;
  system: unknown;
  rows: unknown;
  scope: unknown;
}): { issues: SizeChartIssue[]; ok: boolean } {
  const issues: SizeChartIssue[] = [];
  const error = (issue: Omit<SizeChartIssue, 'severity'>) => issues.push({ ...issue, severity: 'error' });
  const warn = (issue: Omit<SizeChartIssue, 'severity'>) => issues.push({ ...issue, severity: 'warning' });

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name) error({ code: 'name_required' });
  else if (name.length > SIZE_CHART_NAME_MAX_LENGTH) error({ code: 'name_too_long' });

  if (!isSizeSystem(input.system)) error({ code: 'system_unknown' });
  const system: SizeSystem = isSizeSystem(input.system) ? input.system : 'text';

  // Scope: read what the caller sent, then report what reading dropped.
  const scope = readSizeChartScope(input.scope);
  if (input.scope && typeof input.scope === 'object' && !Array.isArray(input.scope)) {
    const sent = (input.scope as Record<string, unknown>).genders;
    if (Array.isArray(sent) && sent.some((g) => !isSizeChartGender(g))) error({ code: 'gender_unknown' });
    for (const key of ['brands', 'categories'] as const) {
      const list = (input.scope as Record<string, unknown>)[key];
      if (Array.isArray(list) && list.filter((e) => typeof e === 'string' && e.trim()).length > SIZE_CHART_SCOPE_MAX_ENTRIES) {
        error({ code: 'scope_too_large' });
      }
    }
  }
  if (sizeChartScopeIsEmpty(scope)) error({ code: 'scope_empty' });

  if (!Array.isArray(input.rows) || input.rows.length === 0) {
    error({ code: 'rows_required' });
    return { issues, ok: false };
  }
  if (input.rows.length > SIZE_CHART_MAX_ROWS) error({ code: 'rows_too_many' });

  const rows = input.rows.slice(0, SIZE_CHART_MAX_ROWS) as unknown[];
  const seen = new Set<string>();
  const shaped: SizeChartRow[] = [];
  rows.forEach((raw, index) => {
    const record = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
    const label = typeof record.label === 'string' ? record.label.trim() : '';
    if (!label) error({ code: 'label_required', row: index });
    else if (label.length > SIZE_CHART_LABEL_MAX_LENGTH) error({ code: 'label_too_long', row: index });
    // A size is a short word or a number: markup in one is a paste gone wrong, and a label is drawn on a storefront.
    else if (/[<>\u0000-\u001f]/.test(label)) error({ code: 'label_invalid', row: index });
    else {
      const key = canonicalSizeLabel(label, system).toUpperCase();
      if (seen.has(key)) error({ code: 'label_duplicate', row: index });
      seen.add(key);
    }

    let measures = 0;
    const row: SizeChartRow = { label };
    for (const measure of SIZE_CHART_MEASURES) {
      if (record[measure] === undefined || record[measure] === null) continue;
      const range = readRange(record[measure]);
      if (!range || range[0] > range[1]) {
        error({ code: 'range_invalid', row: index, measure });
        continue;
      }
      const [low, high] = SIZE_CHART_MEASURE_BOUNDS[measure];
      if (range[0] < low || range[1] > high) {
        error({ code: 'range_out_of_bounds', row: index, measure });
        continue;
      }
      row[measure] = range;
      measures += 1;
    }
    if (measures === 0) error({ code: 'measure_missing', row: index });
    shaped.push(row);
  });

  if (!issues.some((issue) => issue.severity === 'error')) {
    // A scope that names only genders takes every product of that gender, a garden hose included: shoes and shirts need their own.
    if (scope.genders.length > 0 && scope.categories.length === 0 && scope.brands.length === 0) warn({ code: 'scope_gender_only' });
    const sorted = sortSizeChartRows(shaped, system);
    if (sorted.some((row, i) => row.label !== shaped[i]?.label)) warn({ code: 'rows_unordered' });
    for (const measure of SIZE_CHART_MEASURES) {
      const have = sorted.filter((row) => row[measure] !== undefined);
      // A measure some rows give and others leave out switches that question off for a shopper those rows would have fitted.
      if (have.length > 0 && have.length < sorted.length) {
        const missing = sorted.find((row) => row[measure] === undefined);
        warn({ code: 'measure_partial', measure, ...(missing && shaped.indexOf(missing) >= 0 ? { row: shaped.indexOf(missing) } : {}) });
      }
      for (let i = 1; i < have.length; i += 1) {
        const previous = have[i - 1];
        const current = have[i];
        const before = previous?.[measure];
        const after = current?.[measure];
        if (!current || !before || !after) continue;
        const row = shaped.indexOf(current);
        if (after[0] < before[1]) warn({ code: 'range_overlap', measure, ...(row >= 0 ? { row } : {}) });
        // Ranges written in whole centimetres meet one apart (160–169, 170–179); more than that leaves sizes nobody fits.
        else if (after[0] - before[1] > 1) warn({ code: 'range_gap', measure, ...(row >= 0 ? { row } : {}) });
      }
    }
  }

  return { issues, ok: !issues.some((issue) => issue.severity === 'error') };
}

/** What the public `size-chart` endpoint hands the widget and the SDK: a chart without ownership or provenance. */
export interface PublicSizeChart {
  id: string;
  name: string;
  system: SizeSystem;
  rows: SizeChartRow[];
}

/** One buyable size of the product the chart was asked for. */
export interface PublicSizeChartSize {
  /** The feed's own spelling. */
  size: string;
  /** The code the store's basket accepts for this size. */
  variantCode: string;
  inStock: boolean;
}

export type SizeChartProductFit = 'slim' | 'regular' | 'oversize';

/** Which product the answer is for, so the events a surface reports can name it (never a measurement). */
export interface PublicSizeChartProduct {
  /** The product's item code. */
  code: string;
  /** Its first category path as the catalogue writes it; `null` when it has none. */
  category: string | null;
}

export interface PublicSizeChartResponse {
  /** `null` when no chart serves the product: the widget draws nothing. */
  chart: PublicSizeChart | null;
  /** The product's cut: the merchant's rule for its code, else what the feed states, else a category rule or the default; `null` when nothing says. */
  fit: SizeChartProductFit | null;
  sizes: PublicSizeChartSize[];
  /** The product the answer is for; `null` with no chart. */
  product: PublicSizeChartProduct | null;
}

export const EMPTY_SIZE_CHART_RESPONSE: PublicSizeChartResponse = { chart: null, fit: null, sizes: [], product: null };
