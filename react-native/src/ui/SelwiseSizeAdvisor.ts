import { createElement as h, useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { AccessibilityInfo, Modal, Pressable, ScrollView, StyleSheet, TextInput, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSelwise, useSelwiseHost } from '../react/context.js';
import { useLocale, useSelwiseReady, useThemeVersion } from '../react/use-selwise-state.js';
import { FIT_PREFERENCES, type FitPreference } from '../vendor/size-advice.js';
import { canonicalSizeLabel, SIZE_CHART_MEASURE_BOUNDS, type PublicSizeChartResponse, type PublicSizeChartSize, type SizeChartMeasure } from '../vendor/size-chart.js';
import { advisorString, measureIssueLines, type SizeAdvisorWord } from '../vendor/size-advisor-strings.js';
import { readConfigSizeAdvisor, type ConfigSizeAdvisor } from '../vendor/size-advisor.js';
import type { EntityType } from '../types.js';
import { SelwiseText as Text, sayOnce, useBrandTheme } from './host-hooks.js';
import { appSizeAdvisorLook, type AppSizeAdvisorLook } from './size-advisor-look.js';
import {
  SIZE_OPTIONAL_FIELDS,
  askedFields,
  runSizeAdvisor,
  sizeAdvisorApplies,
  type SizeAdvisorEventProps,
  type SizeAdvisorOutcome,
} from './size-advisor-model.js';

/**
 * "Find my size" on a product screen — the app's counterpart of the storefront's button and window.
 *
 * Mount it beside the product screen's own size picker:
 *
 * ```jsx
 * <SelwiseSizeAdvisor sku={product.sku} />
 * ```
 *
 * Nothing about it is configured in the app's code: the merchant switches it on for the channel in the dashboard
 * (Guided selling → Settings), keeps the size charts there and sets how it looks and what it says (the same
 * fields the storefront paints: button kind, colours, radius, the window's colours, shadow, overlay,
 * animation, bottom sheet, the words; `size-advisor-look.ts`); until the switch is on and a chart exists — or
 * when no chart serves this product, or the product has fewer than two sizes — it draws nothing, exactly as
 * the web's button does. The advice is computed HERE, on the device, by the very functions the storefront runs
 * (`vendor/size-advice`): the measurements never leave the phone, they are kept in memory only (a build
 * that wants them remembered can pass its own storage in a later release), and the two events it reports
 * (`size_advice_opened`, `size_advice_shown`, `size_advice_added`) carry the advised size, the chart's id and the product, never a measurement.
 *
 * "Add this size" appears only when the app handed over `host.addToCart`; it puts the size the advice
 * names — or the closest one in stock when that one is sold out — into the app's own basket with the
 * code the catalogue gives that size (`source: 'size_advisor'`).
 */
export interface SelwiseSizeAdvisorProps {
  /** The product's item code, as `<SelwiseSlot sku>` takes it. */
  sku: string;
  style?: StyleProp<ViewStyle>;
  /** Called once an advised size went into the basket. */
  onAdded?: (size: string) => void;
}

const SIZE_CHART_ENTITY = 'size_chart' as unknown as EntityType;

/** The channel's look and words (`/config` `sizeAdvisor`), or the defaults until they have been read. */
function useSizeAdvisorSettings(): ConfigSizeAdvisor {
  const client = useSelwise();
  const ready = useSelwiseReady();
  const [settings, setSettings] = useState<ConfigSizeAdvisor>(() => readConfigSizeAdvisor(null));
  useEffect(() => {
    if (!ready) return undefined;
    let live = true;
    void client.getSizeAdvisorSettings().then((value) => {
      if (live) setSettings(value);
    });
    return () => {
      live = false;
    };
  }, [client, ready]);
  return settings;
}

type Say = (key: SizeAdvisorWord, params?: Record<string, string | number>) => string;

/** The merchant's words, else the dictionary's, in the shopper's language. */
function wordsFor(settings: ConfigSizeAdvisor, locale: string | undefined): Say {
  return (key, params) => {
    const own = (settings.texts as Record<string, string | undefined>)[key];
    if (own && own.trim()) {
      return params ? own.replace(/\{(\w+)\}/g, (match, name: string) => (params[name] === undefined ? match : String(params[name]))) : own;
    }
    return advisorString(key, locale, params);
  };
}

/** The chart for `sku`, or null while it is being read or when none serves it. Asked again when the product changes. */
function useSizeChart(sku: string): PublicSizeChartResponse | null {
  const client = useSelwise();
  const ready = useSelwiseReady();
  const [answer, setAnswer] = useState<{ sku: string; value: PublicSizeChartResponse | null } | null>(null);
  useEffect(() => {
    if (!ready || !sku) return undefined;
    const controller = new AbortController();
    void client.getSizeChart(sku, controller.signal).then((value) => {
      if (!controller.signal.aborted) setAnswer({ sku, value });
    });
    return () => controller.abort();
  }, [client, ready, sku]);
  return answer?.sku === sku && sizeAdvisorApplies(answer.value) ? answer.value : null;
}

export function SelwiseSizeAdvisor(props: SelwiseSizeAdvisorProps): ReactElement | null {
  const answer = useSizeChart(props.sku);
  const client = useSelwise();
  const locale = useLocale();
  const settings = useSizeAdvisorSettings();
  useBrandTheme();
  const themeVersion = useThemeVersion();
  // The brand's tokens arrive with `/config`, after the first frame: the look is read again when they do.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const look = useMemo(() => appSizeAdvisorLook(settings), [settings, themeVersion]);
  const [open, setOpen] = useState(false);
  if (!answer) return null;
  const t = wordsFor(settings, locale);
  const button = look.button;
  return h(
    View,
    { style: props.style },
    h(
      Pressable,
      {
        onPress: () => {
          setOpen(true);
          // The press that opened the window (the base of "advised"); the product, never a measurement.
          client.track('size_advice_opened', {
            entityType: SIZE_CHART_ENTITY,
            entityId: answer.chart!.id,
            metadata: {
              ...(answer.product?.code ? { productItemCode: answer.product.code } : {}),
              ...(answer.product?.category ? { category: answer.product.category } : {}),
            },
          });
        },
        accessibilityRole: 'button',
        accessibilityLabel: t('button'),
        accessibilityHint: t('privacy'),
        style: [sheet.button, button.container],
      },
      h(Text, { style: [sheet.buttonText, button.text] }, `${button.icon ? '\u{1F4CF} ' : ''}${t('button')}`)
    ),
    open ? h(SizeAdvisorWindow, { answer, sku: props.sku, locale, settings, look, onClose: () => setOpen(false), onAdded: props.onAdded }) : null
  );
}

function SizeAdvisorWindow(props: {
  answer: PublicSizeChartResponse;
  sku: string;
  locale: string | undefined;
  settings: ConfigSizeAdvisor;
  look: AppSizeAdvisorLook;
  onClose: () => void;
  onAdded?: (size: string) => void;
}): ReactElement {
  const { answer, locale, look } = props;
  const dialog = look.dialog;
  const client = useSelwise();
  const host = useSelwiseHost();
  const t = useMemo(() => wordsFor(props.settings, locale), [props.settings, locale]);
  const fields = useMemo(() => askedFields(answer), [answer]);
  const [typed, setTyped] = useState<Partial<Record<SizeChartMeasure, string>>>({});
  const [preference, setPreference] = useState<FitPreference>('regular');
  const [outcome, setOutcome] = useState<SizeAdvisorOutcome | null>(null);
  const [adding, setAdding] = useState<'idle' | 'busy' | 'failed'>('idle');
  // One advice per DISTINCT answer in this window, as the storefront's.
  const reported = useRef(new Set<string>());

  const track = useCallback(
    (name: string, event: SizeAdvisorEventProps) =>
      client.track(name, {
        entityType: SIZE_CHART_ENTITY,
        entityId: event.chartId,
        metadata: {
          size: event.size,
          confidence: event.confidence,
          inStock: event.inStock,
          ...(event.addedSize ? { addedSize: event.addedSize } : {}),
          ...(event.productItemCode ? { productItemCode: event.productItemCode } : {}),
          ...(event.category ? { category: event.category } : {}),
        },
      }),
    [client]
  );

  const submit = () => {
    const next = runSizeAdvisor(answer, typed, preference);
    setOutcome(next);
    setAdding('idle');
    if (next.status === 'view' && next.event) {
      const key = `${next.event.size}|${next.event.inStock}`;
      if (!reported.current.has(key)) {
        reported.current.add(key);
        track('size_advice_shown', next.event);
      }
    }
  };

  const target: PublicSizeChartSize | null =
    outcome?.status === 'view' && outcome.view.kind === 'advice' ? outcome.view.target : null;

  const add = async () => {
    if (!target || outcome?.status !== 'view' || !outcome.event) return;
    if (!host.addToCart) {
      sayOnce('size-advisor-cart', 'SelwiseSizeAdvisor: pass `host.addToCart` to <SelwiseProvider> to let shoppers add the advised size.');
      return;
    }
    setAdding('busy');
    let ok = false;
    try {
      ok = (await host.addToCart({ code: target.variantCode, quantity: 1, source: 'size_advisor' })).success === true;
    } catch {
      ok = false;
    }
    if (!ok) {
      setAdding('failed');
      return;
    }
    track('size_advice_added', { ...outcome.event, addedSize: target.size });
    // The window closes on success, so the confirmation is SAID: a closed window with no word reads as "nothing happened".
    AccessibilityInfo.announceForAccessibility?.(t('added'));
    props.onAdded?.(target.size);
    props.onClose();
  };

  return h(
    Modal,
    { visible: true, transparent: true, animationType: dialog.animationType, onRequestClose: props.onClose },
    h(
      View,
      { style: [sheet.scrim, dialog.scrim] },
      h(
        View,
        { style: [sheet.card, dialog.sheet ? sheet.cardSheet : null, dialog.card], accessibilityViewIsModal: true },
        h(
          View,
          { style: sheet.header },
          h(Text, { style: [sheet.title, dialog.text], accessibilityRole: 'header' }, t('title')),
          h(
            Pressable,
            { onPress: props.onClose, accessibilityRole: 'button', accessibilityLabel: t('close'), hitSlop: 12 },
            h(Text, { style: [sheet.close, dialog.text] }, '×')
          )
        ),
        h(
          ScrollView,
          { keyboardShouldPersistTaps: 'handled' },
          h(Text, { style: [sheet.note, dialog.muted] }, `${t('intro')} ${t('privacy')}`),
          ...fields.map((measure) =>
            h(
              View,
              { key: measure, style: sheet.field },
              h(
                Text,
                { style: [sheet.label, dialog.text] },
                SIZE_OPTIONAL_FIELDS.includes(measure) ? `${t(measure)} (${t('optional')})` : t(measure)
              ),
              h(TextInput, {
                value: typed[measure] ?? '',
                onChangeText: (value: string) => setTyped((current) => ({ ...current, [measure]: value })),
                keyboardType: 'decimal-pad',
                autoCorrect: false,
                accessibilityLabel: t(measure),
                style: [sheet.input, dialog.input],
              })
            )
          ),
          h(Text, { style: [sheet.label, dialog.text] }, t('preference')),
          h(
            View,
            { style: sheet.chips, accessibilityRole: 'radiogroup' },
            ...FIT_PREFERENCES.map((value) =>
              h(
                Pressable,
                {
                  key: value,
                  onPress: () => setPreference(value),
                  accessibilityRole: 'radio',
                  accessibilityState: { selected: preference === value },
                  style: [sheet.chip, preference === value ? dialog.chipOn : null],
                },
                h(Text, { style: preference === value ? [sheet.chipTextOn, dialog.chipTextOn] : [sheet.chipText, dialog.text] }, t(value))
              )
            )
          ),
          h(
            Pressable,
            { onPress: submit, accessibilityRole: 'button', style: [sheet.primary, dialog.primary] },
            h(Text, { style: [sheet.primaryText, dialog.primaryText] }, t('submit'))
          ),
          outcome ? h(ResultView, { outcome, t, locale, look, target, targetName: target && answer.chart ? canonicalSizeLabel(target.size, answer.chart.system) : null, adding, onAdd: add, canAdd: typeof host.addToCart === 'function' }) : null
        )
      )
    )
  );
}

function ResultView(props: {
  outcome: SizeAdvisorOutcome;
  t: Say;
  locale: string | undefined;
  look: AppSizeAdvisorLook;
  target: PublicSizeChartSize | null;
  /** The target's size in the chart's spelling ("M" for the store's "MD"). */
  targetName: string | null;
  adding: 'idle' | 'busy' | 'failed';
  canAdd: boolean;
  onAdd: () => void;
}): ReactElement | null {
  const { outcome, t, look } = props;
  const ink = look.dialog.text;
  if (outcome.status === 'issues') {
    // The same sentences the storefront's window prints (`measureIssueLines`): blank, not a number, past the bounds.
    const lines = measureIssueLines(outcome.issues, props.locale, (measure) => SIZE_CHART_MEASURE_BOUNDS[measure as SizeChartMeasure]);
    return h(
      View,
      { accessibilityRole: 'alert' },
      ...lines.map((line) => h(Text, { key: line, style: [sheet.error, ink] }, line))
    );
  }
  const view = outcome.view;
  if (view.kind === 'none') return null;
  if (view.kind === 'out_of_range') {
    return h(Text, { style: [sheet.result, ink] }, view.side === 'below' ? t('outBelow') : t('outAbove'));
  }
  return h(
    View,
    { style: sheet.resultBox, accessibilityLiveRegion: 'polite' },
    h(Text, { style: [sheet.resultTitle, ink] }, t(view.stock === 'in_stock' ? 'suggest' : 'fitsBest', { size: view.label })),
    h(Text, { style: [sheet.result, ink] }, t(`confidence_${view.confidence}` as SizeAdvisorWord)),
    ...view.reasons.map((reason) => h(Text, { key: reason, style: [sheet.result, ink] }, `\u2022 ${t(reason as SizeAdvisorWord)}`)),
    view.stock === 'in_stock'
      ? h(Text, { style: [sheet.result, ink] }, t('inStock', { size: view.label }))
      : h(
          View,
          null,
          h(Text, { style: [sheet.result, ink] }, view.stock === 'sold_out' ? t('soldOut', { size: view.label }) : t('notOffered', { size: view.label })),
          h(
            Text,
            { style: [sheet.result, ink] },
            view.alternative
              ? t(view.alternative.direction === 'smaller' ? 'nearestSmaller' : 'nearestLarger', { other: view.alternative.option.size })
              : t('nothingInStock')
          )
        ),
    props.target && props.canAdd
      ? h(
          Pressable,
          {
            onPress: props.onAdd,
            disabled: props.adding === 'busy',
            accessibilityRole: 'button',
            accessibilityState: { busy: props.adding === 'busy' },
            style: [sheet.primary, look.dialog.primary],
          },
          h(Text, { style: [sheet.primaryText, look.dialog.primaryText] }, props.adding === 'busy' ? t('adding') : t('add', { size: props.targetName ?? props.target.size }))
        )
      : null,
    props.adding === 'failed' ? h(Text, { style: [sheet.error, ink], accessibilityRole: 'alert' }, t('addFailed')) : null
  );
}

/**
 * Layout only: every colour, radius and weight the merchant can change is the look's (`size-advisor-look.ts`),
 * applied over these; what is left here is what no field names (spacing, the shape of the chips).
 */
const sheet = StyleSheet.create({
  button: { marginVertical: 8 },
  buttonText: {},
  scrim: { flex: 1 },
  card: { padding: 18, maxHeight: '90%' },
  cardSheet: { maxHeight: '92%', paddingBottom: 28 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 18, fontWeight: '600' },
  close: { fontSize: 26, lineHeight: 26 },
  note: { fontSize: 13, marginBottom: 8 },
  field: { marginTop: 8 },
  label: { fontSize: 13, marginTop: 8, marginBottom: 4 },
  input: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 8, fontSize: 16, minHeight: 44 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: 'rgba(128,128,128,0.6)', borderRadius: 22, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, marginRight: 8, marginBottom: 8 },
  chipText: { fontSize: 14 },
  chipTextOn: { fontSize: 14 },
  primary: { marginTop: 12, borderRadius: 6, minHeight: 44, justifyContent: 'center', paddingVertical: 12, alignItems: 'center' },
  primaryText: { fontSize: 15, fontWeight: '600' },
  error: { marginTop: 10, fontSize: 13 },
  resultBox: { marginTop: 14 },
  resultTitle: { fontSize: 18, fontWeight: '600' },
  result: { marginTop: 6, fontSize: 14 },
});
