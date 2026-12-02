/**
 * What the app's "Find my size" decides, with no view in it.
 *
 * The same three steps the storefront's window takes — read what was typed, ask for what is missing,
 * advise and meet the advice with the product's stock — through the SAME vendored functions
 * (`adviseSize`, `describeSizeAdvice`, `parseMeasureText`), so one set of measurements gives one size
 * and one set of sentences on the web and in the app. `SelwiseSizeAdvisor` only draws the answer.
 */
import {
  adviseSize,
  describeSizeAdvice,
  readTypedMeasures,
  type FitPreference,
  type MeasureIssue,
  type SizeAdviceView,
} from '../vendor/size-advice.js';
import { askedMeasures, type PublicSizeChartResponse, type PublicSizeChartSize, type SizeChartMeasure } from '../vendor/size-chart.js';

/** The order the fields are drawn in, as the window draws them. */
export const SIZE_FIELD_ORDER: readonly SizeChartMeasure[] = ['heightCm', 'weightKg', 'chestCm', 'waistCm', 'hipCm', 'footCm'];
/** Optional refinements: asked, never required. */
export const SIZE_OPTIONAL_FIELDS: readonly SizeChartMeasure[] = ['chestCm', 'waistCm', 'hipCm'];

/** The measures this chart asks, in drawing order. Empty when no chart serves the product. */
export function askedFields(answer: PublicSizeChartResponse | null): SizeChartMeasure[] {
  if (!answer?.chart) return [];
  const asked = askedMeasures(answer.chart.rows);
  return SIZE_FIELD_ORDER.filter((measure) => asked.includes(measure));
}

/** Whether the button is worth drawing: a chart serves the product and there are sizes to choose between. */
export function sizeAdvisorApplies(answer: PublicSizeChartResponse | null): answer is PublicSizeChartResponse {
  return !!answer?.chart && answer.sizes.length >= 2;
}

export interface SizeAdvisorEventProps {
  chartId: string;
  size: string;
  confidence: string;
  inStock: boolean;
  addedSize?: string;
  /** The product the advice was for (never a measurement). */
  productItemCode?: string;
  category?: string;
}

export type SizeAdvisorOutcome =
  | { status: 'issues'; issues: MeasureIssue[] }
  | { status: 'view'; view: SizeAdviceView<PublicSizeChartSize>; event: SizeAdvisorEventProps | null };

export function runSizeAdvisor(
  answer: PublicSizeChartResponse,
  typed: Partial<Record<SizeChartMeasure, string>>,
  preference: FitPreference,
): SizeAdvisorOutcome {
  const chart = answer.chart!;
  // One reading for every surface: a blank required field, text that is no number and a number past the
  // bounds are three different things to tell the shopper (the storefront's window reads the same).
  const read = readTypedMeasures(chart.rows, typed);
  if (read.issues.length > 0) return { status: 'issues', issues: read.issues };

  const advice = adviseSize({ chart, measures: read.measures, productFit: answer.fit, preference });
  const view = describeSizeAdvice(chart, advice, answer.sizes);
  const event =
    view.kind === 'advice'
      ? {
          chartId: chart.id,
          size: view.label,
          confidence: view.confidence,
          inStock: view.stock === 'in_stock',
          ...(answer.product?.code ? { productItemCode: answer.product.code } : {}),
          ...(answer.product?.category ? { category: answer.product.category } : {}),
        }
      : null;
  return { status: 'view', view, event };
}
