import { createElement as h, useEffect, useState, type ReactElement } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { getFontWeight } from '../../vendor/font-weight.js';
import { ownValue } from '../../vendor/own-value.js';
import { shopperString } from '../../vendor/shopper-strings.js';
import { parseColor, type AppStyleContext, type NativeStyle } from '../../vendor/app-style.js';
import {
  confirmedLineChoices,
  initialLineSelections,
  lineIsSoldOut,
  pendingLineKeys,
  resolveInitialVariant,
  variantLabel,
  variantModalPriceFor,
  type CardVariant,
} from '../../vendor/product-card-variant-logic.js';
import type { SelwiseProduct } from '../../types.js';
import { SelwiseImage } from '../host-hooks.js';
import { asText, asView } from '../style-cast.js';
import { formatMoney } from '../price-format.js';

/**
 * The "choose an option" sheet: the product's picture and name, its sizes, and
 * the button — what the storefront's window shows
 * (`renderVariantModal`), as a native bottom sheet.
 *
 * ONE implementation for the three ways a card can offer options (`chips`,
 * `dropdown`, `modal`): a phone has no room for a row of size buttons on a card,
 * and a dropdown is a desktop control. The card's own settings still apply — the
 * window's (`cardTree.variantModal`: placement, width, corners, picture, price,
 * colours, "add as soon as one is chosen") and the chooser's
 * (`cardTree.variantChooser`: the chips' shape, size, weight, colours, how a
 * sold-out one is shown).
 *
 * A sold-out option stays listed but cannot be chosen: knowing a size exists and
 * is gone is information. Nothing is added by the sheet itself — it resolves the
 * chosen option's code, or null when the shopper dismisses it.
 */

type Bag = Record<string, unknown>;

const WIDTH: Record<string, number> = { sm: 320, md: 380, lg: 460 };
const IMAGE: Record<string, number> = { sm: 96, md: 132, lg: 180 };
const SIDE_IMAGE: Record<string, number> = { sm: 64, md: 88, lg: 112 };
const OVERLAY: Record<string, string> = {
  none: 'transparent',
  light: 'rgba(0,0,0,.2)',
  medium: 'rgba(0,0,0,.45)',
  dark: 'rgba(0,0,0,.7)',
};
const RADIUS: Record<string, number> = { square: 0, rounded: 8, soft: 16 };
const CHIP_RADIUS: Record<string, number> = { square: 0, rounded: 4, pill: 999 };
const CHIP_SIZE: Record<string, { minWidth: number; paddingVertical: number; paddingHorizontal: number; fontSize: number }> = {
  sm: { minWidth: 28, paddingVertical: 3, paddingHorizontal: 6, fontSize: 11 },
  md: { minWidth: 34, paddingVertical: 5, paddingHorizontal: 8, fontSize: 12 },
  lg: { minWidth: 42, paddingVertical: 8, paddingHorizontal: 12, fontSize: 13 },
};
const CHIP_BORDER: Record<string, number> = { none: 0, thin: 1, thick: 2 };
const CHIP_GAP: Record<string, number> = { tight: 4, normal: 6, loose: 10 };

const str = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value : undefined);

function token(ctx: AppStyleContext, name: string, literal: string): string {
  const raw = ctx.tokens?.[name] ?? ctx.tokens?.[name.replace(/^--/, '')];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : literal;
}

function colorOf(value: unknown, ctx: AppStyleContext): string | undefined {
  return parseColor(value, ctx) ?? undefined;
}

export interface SheetModel {
  /** `sheet` rises from the bottom edge, `center` floats in the middle. */
  placement: 'sheet' | 'center';
  overlay: string;
  box: NativeStyle;
  /** The picture's edge, or null for none. */
  imageSize: number | null;
  imageFit: 'contain' | 'cover';
  side: boolean;
  align: 'center' | 'start';
  showTitle: boolean;
  showPrice: boolean;
  showPrompt: boolean;
  addOnSelect: boolean;
  prompt: string;
  confirm: string;
  textColor: string;
  chip: NativeStyle & { fontSize: number };
  chipSelected: { backgroundColor: string; borderColor: string; color: string };
  chipText: { color: string; fontWeight: string };
  row: { flexDirection: 'row'; flexWrap: 'wrap' | 'nowrap'; justifyContent: string; gap: number };
  layout: 'wrap' | 'fill' | 'scroll';
  soldOut: 'strike' | 'fade' | 'hide';
  button: NativeStyle;
  buttonText: { color: string };
  fullWidthButton: boolean;
}

/**
 * The sheet's look: the card's window and chooser settings over the brand's
 * defaults (the storefront's own base rules: the brand's corner, surface, text,
 * brand and brand-text tokens). Pure, so it is tested without a renderer.
 */
export function sheetModel(
  window: Bag | null,
  chooser: Bag | null,
  ctx: AppStyleContext,
  texts: { prompt: string; confirm: string }
): SheetModel {
  const w = window ?? {};
  const c = chooser ?? {};
  const brand = token(ctx, '--selwise-brand', '#111111');
  const brandText = token(ctx, '--selwise-brand-text', '#ffffff');
  const surface = token(ctx, '--selwise-surface', '#ffffff');
  const text = token(ctx, '--selwise-text', '#111111');
  const border = token(ctx, '--selwise-border', '#d4d4d4');
  const brandRadius = Number.parseFloat(token(ctx, '--selwise-radius', '0')) || 0;

  const radius = ownValue(RADIUS, w['shape'], brandRadius);
  const textColor = colorOf(w['textColor'], ctx) ?? text;
  const side = w['layout'] === 'side';
  const placement = w['placement'] === 'center' ? 'center' : 'sheet';
  const chipSize = ownValue(CHIP_SIZE, c['size'], CHIP_SIZE['md']!);
  const layout = c['layout'] === 'fill' || c['layout'] === 'scroll' ? c['layout'] : 'wrap';
  const selectedBackground = colorOf(c['selectedBackground'], ctx) ?? brand;

  return {
    placement,
    overlay: ownValue(OVERLAY, w['overlay'], OVERLAY['medium']!),
    box: {
      width: '100%',
      maxWidth: ownValue(WIDTH, w['width'], WIDTH['md']!),
      backgroundColor: colorOf(w['background'], ctx) ?? surface,
      borderRadius: radius,
      ...(placement === 'sheet' ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, maxWidth: '100%' } : {}),
      paddingTop: 28,
      paddingHorizontal: 24,
      paddingBottom: 24,
    },
    imageSize: w['image'] === 'none' ? null : side ? ownValue(SIDE_IMAGE, w['image'], 88) : ownValue(IMAGE, w['image'], 132),
    imageFit: w['imageFit'] === 'cover' ? 'cover' : 'contain',
    side,
    align: w['align'] === 'start' ? 'start' : 'center',
    showTitle: w['hideTitle'] !== true,
    showPrice: w['showPrice'] === true,
    showPrompt: w['hidePrompt'] !== true,
    addOnSelect: w['addOnSelect'] === true,
    prompt: str(w['prompt']) ?? texts.prompt,
    confirm: str(w['confirmLabel']) ?? texts.confirm,
    textColor,
    chip: {
      ...chipSize,
      borderRadius: ownValue(CHIP_RADIUS, c['shape'], 4),
      borderWidth: ownValue(CHIP_BORDER, c['border'], 1),
      borderColor: colorOf(c['borderColor'], ctx) ?? border,
      backgroundColor: colorOf(c['background'], ctx) ?? 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    chipSelected: {
      backgroundColor: selectedBackground,
      borderColor: selectedBackground,
      color: colorOf(c['selectedTextColor'], ctx) ?? brandText,
    },
    chipText: { color: colorOf(c['textColor'], ctx) ?? textColor, fontWeight: getFontWeight(c['weight'], 'medium') },
    row: {
      flexDirection: 'row',
      flexWrap: layout === 'scroll' ? 'nowrap' : 'wrap',
      justifyContent:
        c['align'] === 'start' || (c['align'] === undefined && w['align'] === 'start')
          ? 'flex-start'
          : c['align'] === 'end'
            ? 'flex-end'
            : 'center',
      gap: ownValue(CHIP_GAP, c['gap'], 6),
    },
    layout,
    soldOut: c['soldOut'] === 'fade' || c['soldOut'] === 'hide' ? c['soldOut'] : 'strike',
    button: {
      backgroundColor: colorOf(w['buttonBackground'], ctx) ?? brand,
      borderRadius: radius,
      paddingVertical: 12,
      paddingHorizontal: 20,
      minWidth: 160,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: { color: colorOf(w['buttonTextColor'], ctx) ?? brandText },
    fullWidthButton: w['fullWidthButton'] === true,
  };
}

export interface SheetRequest {
  product: SelwiseProduct;
  variants: CardVariant[];
  confirmLabel: string;
  /** Resolves the chosen option's code, or null when the shopper closed the sheet. */
  resolve(code: string | null): void;
}

/**
 * One option's chip — the sheet of one product and the sheet of several draw
 * the same button, so a size reads and behaves the same in both.
 */
function chipView(model: SheetModel, variant: CardVariant, on: boolean, language: string, onPress: () => void): ReactElement {
  const soldOut = variant.inStock === false;
  const label = variantLabel(variant);
  return h(
    Pressable,
    {
      key: variant.variantCode,
      accessibilityRole: 'radio',
      accessibilityLabel: soldOut ? `${label} (${shopperString('cart.soldOut', language)})` : label,
      accessibilityState: { selected: on, disabled: soldOut },
      disabled: soldOut,
      onPress,
      style: {
        ...model.chip,
        ...(on ? { backgroundColor: model.chipSelected.backgroundColor, borderColor: model.chipSelected.borderColor } : {}),
        ...(model.layout === 'fill' ? { flex: 1 } : {}),
        ...(soldOut ? { opacity: 0.4 } : {}),
      },
    },
    h(
      Text,
      {
        style: asText({
          fontSize: model.chip.fontSize,
          fontWeight: model.chipText.fontWeight,
          color: on ? model.chipSelected.color : model.chipText.color,
          textDecorationLine: soldOut && model.soldOut === 'strike' ? 'line-through' : 'none',
        }),
      },
      label
    )
  );
}

export interface VariantSheetProps {
  request: SheetRequest | null;
  window: Bag | null;
  chooser: Bag | null;
  ctx: AppStyleContext;
  currency: string | null | undefined;
  locale: string | undefined;
  language: string;
}

export function VariantSheet(props: VariantSheetProps): ReactElement | null {
  const { request, ctx, language } = props;
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    setSelected(request ? (resolveInitialVariant(request.variants)?.variantCode ?? null) : null);
  }, [request]);

  if (!request) return null;
  const { product, variants } = request;
  const model = sheetModel(props.window, props.chooser, ctx, {
    prompt: shopperString('cart.chooseOption', language),
    confirm: request.confirmLabel,
  });
  const chosen = variants.find((variant) => variant.variantCode === selected) ?? null;
  const price = variantModalPriceFor({ price: product.price, originalPrice: product.originalPrice, currency: props.currency || product.currency }, chosen);
  const close = () => request.resolve(null);
  const visible = variants.filter((variant) => !(model.soldOut === 'hide' && variant.inStock === false));
  const start = model.align === 'start';

  const chip = (variant: CardVariant) =>
    chipView(model, variant, selected === variant.variantCode, language, () => {
      setSelected(variant.variantCode);
      // "Add as soon as an option is chosen": the sheet draws no button.
      if (model.addOnSelect) request.resolve(variant.variantCode);
    });

  const money = (amount: unknown) => formatMoney(amount, props.currency || product.currency, props.locale);
  const priceLine =
    model.showPrice && typeof price.price === 'number'
      ? h(
          Text,
          { style: { fontSize: 14, fontWeight: '600', color: model.textColor, marginBottom: 14, textAlign: start ? 'left' : 'center' } },
          money(price.price),
          typeof price.originalPrice === 'number' && price.originalPrice > price.price
            ? h(Text, { style: { fontWeight: '400', opacity: 0.55, textDecorationLine: 'line-through' } }, `  ${money(price.originalPrice)}`)
            : null
        )
      : null;
  const titleView = model.showTitle && product.title
    ? h(Text, { style: { fontSize: 14, fontWeight: '600', color: model.textColor, marginBottom: 14, textAlign: start ? 'left' : 'center' } }, product.title)
    : null;
  const picture = product.imageUrl && model.imageSize !== null
    ? h(SelwiseImage, {
        uri: product.imageUrl,
        style: { width: model.imageSize, height: model.imageSize, marginBottom: model.side ? 0 : 14 },
        resizeMode: model.imageFit,
        accessibilityLabel: product.title,
      })
    : null;

  const head =
    picture || titleView || priceLine
      ? h(
          View,
          { style: model.side ? { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16, marginRight: 32 } : { alignItems: start ? 'flex-start' : 'center', marginTop: 8 } },
          picture,
          h(View, { style: { flexShrink: 1 } }, titleView, priceLine)
        )
      : null;

  const options = h(
    View,
    { style: asView({ ...model.row, marginBottom: model.addOnSelect ? 0 : 20 }), accessibilityRole: 'radiogroup' },
    ...visible.map(chip)
  );

  const sheet = h(
    View,
    { style: model.box, testID: 'selwise-variant-sheet' },
    h(
      Pressable,
      { accessibilityRole: 'button', accessibilityLabel: shopperString('cart.close', language), onPress: close, hitSlop: 8, style: { position: 'absolute', top: 10, right: 10, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' } },
      h(Text, { style: { fontSize: 20, color: model.textColor } }, '×')
    ),
    head,
    model.showPrompt && model.prompt
      ? h(Text, { style: { fontSize: 13, color: model.textColor, marginBottom: 12, textAlign: start ? 'left' : 'center' } }, model.prompt)
      : null,
    model.layout === 'scroll' ? h(ScrollView, { horizontal: true, showsHorizontalScrollIndicator: false }, options) : options,
    model.addOnSelect
      ? null
      : h(
          Pressable,
          {
            accessibilityRole: 'button',
            disabled: !selected,
            onPress: () => selected && request.resolve(selected),
            style: { ...model.button, ...(model.fullWidthButton ? { alignSelf: 'stretch' } : { alignSelf: start ? 'flex-start' : 'center' }), ...(selected ? {} : { opacity: 0.45 }) },
          },
          h(Text, { style: { fontSize: 13, fontWeight: '600', color: model.buttonText.color } }, model.confirm)
        )
  );

  return h(
    Modal,
    { visible: true, transparent: true, animationType: model.placement === 'sheet' ? 'slide' : 'fade', onRequestClose: close },
    h(
      View,
      { style: { flex: 1, justifyContent: model.placement === 'sheet' ? 'flex-end' : 'center', alignItems: 'center', padding: model.placement === 'sheet' ? 0 : 16 } },
      // A press on the dimmed page closes; one inside the box does not.
      h(Pressable, { accessibilityLabel: shopperString('cart.close', language), onPress: close, style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: model.overlay } }),
      sheet
    )
  );
}

// ───────────────────── one sheet, several products ─────────────────────

/** One row of the sheet that asks the sizes of several products at once. */
export interface LinesSheetLine {
  key: string;
  product: SelwiseProduct;
  variants: CardVariant[];
}

export interface LinesSheetRequest {
  lines: LinesSheetLine[];
  /** Resolves `{ key: variantCode }` for every confirmed line (a sold-out one is never in it), or null when the shopper closed the sheet. */
  resolve(selection: Record<string, string> | null): void;
}

export interface VariantLinesSheetProps extends Omit<VariantSheetProps, 'request'> {
  request: LinesSheetRequest | null;
}

/**
 * The window of rows (`renderMultiVariantModal`) as a native sheet: one row per
 * product — picture, name, price following the chosen option, the same chips
 * `VariantSheet` draws — and ONE button that stays disabled until every
 * buyable row has an option. A row with a single buyable option arrives chosen
 * (`initialLineSelections`, the storefront's own rule); a product nothing of
 * which is buyable keeps its row, says so and is left out of the answer.
 * Shop the Look's "add all" asks through it; a shared basket's lines will.
 */
export function VariantLinesSheet(props: VariantLinesSheetProps): ReactElement | null {
  const { request, ctx, language } = props;
  const [selections, setSelections] = useState<Record<string, string | null>>({});
  useEffect(() => {
    setSelections(request ? { ...initialLineSelections(request.lines.map((line) => ({ key: line.key, variants: line.variants, inStock: line.product.inStock }))) } : {});
  }, [request]);

  if (!request) return null;
  const model = sheetModel(props.window, props.chooser, ctx, {
    prompt: shopperString('cart.chooseOption', language),
    confirm: shopperString('look.addAll', language),
  });
  const asLines = request.lines.map((line) => ({ key: line.key, variants: line.variants, inStock: line.product.inStock }));
  const pending = pendingLineKeys(asLines, selections);
  const ready = pending.length === 0 && confirmedLineChoices(asLines, selections).length > 0;
  const close = () => request.resolve(null);
  const money = (product: SelwiseProduct, amount: unknown) => formatMoney(amount, props.currency || product.currency, props.locale);

  const rows = request.lines.map((line, index) => {
    const soldOut = lineIsSoldOut(asLines[index]!);
    const chosen = line.variants.find((variant) => variant.variantCode === selections[line.key]) ?? null;
    const price = variantModalPriceFor({ price: line.product.price, originalPrice: line.product.originalPrice, currency: props.currency || line.product.currency }, chosen);
    return h(
      View,
      {
        key: line.key,
        testID: `selwise-variant-line-${line.key}`,
        style: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14, marginBottom: 14, borderBottomWidth: index === request.lines.length - 1 ? 0 : 1, borderBottomColor: 'rgba(127,127,127,.25)', opacity: soldOut ? 0.6 : 1 },
      },
      line.product.imageUrl
        ? h(SelwiseImage, { uri: line.product.imageUrl, style: { width: 64, height: 64 }, resizeMode: model.imageFit, accessibilityLabel: line.product.title })
        : null,
      h(
        View,
        { style: { flex: 1, minWidth: 0 } },
        line.product.title ? h(Text, { style: { fontSize: 13, fontWeight: '600', color: model.textColor } }, line.product.title) : null,
        typeof price.price === 'number'
          ? h(Text, { style: { fontSize: 12, color: model.textColor, opacity: 0.8, marginBottom: 6 } }, money(line.product, price.price))
          : null,
        soldOut
          ? h(Text, { style: { fontSize: 12, color: model.textColor, opacity: 0.8 } }, shopperString('cart.soldOut', language))
          : h(
              View,
              { style: asView({ ...model.row, justifyContent: 'flex-start' }), accessibilityRole: 'radiogroup' },
              ...line.variants
                .filter((variant) => !(model.soldOut === 'hide' && variant.inStock === false))
                .map((variant) =>
                  chipView(model, variant, selections[line.key] === variant.variantCode, language, () =>
                    setSelections((current) => ({ ...current, [line.key]: variant.variantCode }))
                  )
                )
            )
      )
    );
  });

  const sheet = h(
    View,
    { style: { ...model.box, maxHeight: '90%' }, testID: 'selwise-variant-lines-sheet' },
    h(
      Pressable,
      { accessibilityRole: 'button', accessibilityLabel: shopperString('cart.close', language), onPress: close, hitSlop: 8, style: { position: 'absolute', top: 10, right: 10, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' } },
      h(Text, { style: { fontSize: 20, color: model.textColor } }, '×')
    ),
    h(Text, { style: { fontSize: 15, fontWeight: '600', color: model.textColor, marginBottom: 14, marginRight: 32 } }, shopperString('cart.chooseSizes', language)),
    h(ScrollView, { style: { flexGrow: 0 } }, ...rows),
    h(
      Text,
      { accessibilityLiveRegion: 'polite', style: { fontSize: 12, color: model.textColor, minHeight: 18, marginBottom: 8 } },
      pending.length > 0 ? shopperString('addAll.needsSize', language, { count: pending.length }) : ''
    ),
    h(
      Pressable,
      {
        accessibilityRole: 'button',
        accessibilityState: { disabled: !ready },
        disabled: !ready,
        onPress: () => {
          const chosen: Record<string, string> = {};
          for (const entry of confirmedLineChoices(asLines, selections)) chosen[entry.key] = entry.variantCode;
          request.resolve(chosen);
        },
        style: { ...model.button, alignSelf: 'stretch', ...(ready ? {} : { opacity: 0.45 }) },
      },
      h(Text, { style: { fontSize: 13, fontWeight: '600', color: model.buttonText.color } }, shopperString('look.addAll', language))
    )
  );

  return h(
    Modal,
    { visible: true, transparent: true, animationType: model.placement === 'sheet' ? 'slide' : 'fade', onRequestClose: close },
    h(
      View,
      { style: { flex: 1, justifyContent: model.placement === 'sheet' ? 'flex-end' : 'center', alignItems: 'center', padding: model.placement === 'sheet' ? 0 : 16 } },
      h(Pressable, { accessibilityLabel: shopperString('cart.close', language), onPress: close, style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: model.overlay } }),
      sheet
    )
  );
}
