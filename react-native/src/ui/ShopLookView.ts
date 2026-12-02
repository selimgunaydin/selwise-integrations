import { createElement as h, useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Animated, Easing, Modal, Pressable, Text, View } from 'react-native';
import { useReducedMotion } from './use-reduced-motion.js';
import { shopperString } from '../vendor/shopper-strings.js';
import type { AppStyleContext } from '../vendor/app-style.js';
import { isSoldOut, lineIsSoldOut, lineNeedsChoice, initialLineSelections, pendingLineKeys, usableVariants, type CardVariant } from '../vendor/product-card-variant-logic.js';
import { resolveShopLookStyle, type ShopLookBoardView, type ShopLookHotspotView, type ShopLookStyleValues, type ShopLookView } from '../vendor/shop-look-settings.js';
import type { SelwiseProduct } from '../types.js';
import { SelwiseImage } from './host-hooks.js';
import { addAllLines, decideAdd, type AddAllOutcome, type VariantSelection } from './card/card-cart.js';
import { VariantLinesSheet, type LinesSheetRequest } from './card/VariantSheet.js';
import { describeAddAll } from './StripViews.js';

/**
 * The `shop_look` display of the `shop_the_look` strategy, drawn natively: a
 * picture with points, each opening the product it marks
 * (the storefront's `renderers/shop-look-view.ts`, on a phone).
 *
 *  - **The picture is drawn whole.** The board box takes the image's own aspect
 *    ratio and the image fills it (`resizeMode: 'contain'` inside a box of exactly
 *    its shape — nothing is cropped), and a point is a fraction of the natural
 *    size, positioned in percent of that box: the same fraction lands on the same
 *    pixel as on the storefront (`shopLookPercent` is the web's; RN takes the
 *    percentage as a string).
 *  - **The popover is a native sheet.** A phone has no room beside a point, so the
 *    product card the merchant designed opens in a bottom sheet — the card itself,
 *    through `renderCard`, with its own add-to-cart and size chooser. A product is
 *    not SHOWN until its point is pressed: opening one is its click and its first
 *    sight.
 *  - **A sold-out product stays on its picture** and says so (a dimmed point and a
 *    note in the sheet); one that left the catalogue is not drawn — the API does
 *    not serve its point.
 *  - **"Add all" is a board's**, offered where the host has a basket and the board
 *    holds two products or more. The sizes of every product with options are asked
 *    in ONE sheet (`VariantLinesSheet`), then each line is added with its chosen
 *    code, one after another, each reported as its own add.
 *
 *  - **The look is the merchant's** (`resolveShopLookStyle`, always the phone's
 *    resolution): the point's size, shape, colour and animation, the board's
 *    width, alignment and corner, its title and the pager (dots, arrows or both).
 *    The popover's own settings (mode, width, side) have no meaning here — the
 *    card is always a sheet — so the dashboard hides them for an app
 *    (`channel-fields`).
 *
 * One board is on screen at a time; the pager switches them.
 */

type Bag = Record<string, unknown>;

export interface ShopLookBoardsProps {
  view: ShopLookView;
  products: readonly SelwiseProduct[];
  width: number;
  gap: number;
  renderCard(product: SelwiseProduct, index: number): ReactElement | null;
  /** What this view shows on screen right now (the strip counts those as seen). */
  onShown(products: readonly SelwiseProduct[]): void;
  /** A point was pressed: its click (`boardId`, `hotspotId`) and the product's first sight. */
  onOpen(board: ShopLookBoardView, hotspot: ShopLookHotspotView, product: SelwiseProduct, index: number): void;
  /** The host's basket: one product, one code. Null where the host has none (no "add all"). */
  addOne: ((product: SelwiseProduct, code: string) => Promise<boolean>) | null;
  onAddAll(outcome: AddAllOutcome, boardId: string): void;
  selection: VariantSelection;
  window: Bag | null;
  chooser: Bag | null;
  currency: string | null | undefined;
  locale: string | undefined;
  language: string;
  ctx: AppStyleContext;
  textColor: string;
}

const token = (ctx: AppStyleContext, name: string, literal: string): string => {
  const raw = ctx.tokens?.[name] ?? ctx.tokens?.[name.replace(/^--/, '')];
  return typeof raw === 'string' && raw.trim() ? raw.trim() : literal;
};

const keyOf = (product: SelwiseProduct): string => String(product.itemCode || product.id);


/** The ring that grows and fades from behind a point — the storefront's `selwise-shop-look-pulse`. */
function PulseRing(props: { size: number; color: string }): ReactElement {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(progress, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [progress]);
  return h(Animated.View, {
    pointerEvents: 'none',
    testID: 'selwise-shop-look-pulse',
    style: {
      position: 'absolute',
      width: props.size,
      height: props.size,
      borderRadius: props.size / 2,
      backgroundColor: props.color,
      opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
      transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
    },
  });
}

/** One point's mark, in the shape the look names. */
function PointMark(props: { style: ShopLookStyleValues; number: number; color: string; iconColor: string; soldOut: boolean; pulse: boolean }): ReactElement {
  const { style, color, iconColor } = props;
  const size = style.hotspotSize;
  const ring = style.hotspotShape === 'ring';
  const children: ReactElement[] = [];
  if (ring) {
    // A 22% wash of the colour inside the ring (the storefront's color-mix), as a layer so the ring itself stays solid.
    children.push(h(View, { key: 'wash', pointerEvents: 'none', style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: size / 2, backgroundColor: color, opacity: 0.22 } }));
  }
  if (style.hotspotShape === 'plus') {
    children.push(
      h(View, { key: 'h', style: { position: 'absolute', width: size * 0.5, height: 2, backgroundColor: iconColor } }),
      h(View, { key: 'v', style: { position: 'absolute', width: 2, height: size * 0.5, backgroundColor: iconColor } })
    );
  }
  if (style.hotspotShape === 'number') {
    children.push(h(Text, { key: 'n', allowFontScaling: false, style: { fontSize: size * 0.5, fontWeight: '700', color: iconColor } }, String(props.number)));
  }
  return h(
    View,
    { style: { alignItems: 'center', justifyContent: 'center', width: size, height: size } },
    // The ring that pulses is the dot's light ring, not its own fill: a dark point on a dark picture pulsed invisibly.
    props.pulse ? h(PulseRing, { size, color: style.hotspotRingColor || iconColor }) : null,
    h(
      View,
      {
        testID: 'selwise-shop-look-dot',
        style: {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: ring ? 'transparent' : color,
          borderWidth: ring ? 3 : style.hotspotRingWidth,
          borderColor: ring ? color : style.hotspotRingColor || iconColor,
          opacity: props.soldOut ? 0.55 : 1,
          ...(style.hotspotShadow
            ? { shadowColor: '#000000', shadowOpacity: 0.35, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 3 }
            : {}),
        },
      },
      ...children
    )
  );
}

export function ShopLookBoards(props: ShopLookBoardsProps): ReactElement | null {
  const { view, products, language, ctx, textColor } = props;
  const byCode = useMemo(() => new Map(products.map((product, index) => [keyOf(product), { product, index }])), [products]);
  const boards = view.boards.filter((board) => board.hotspots.some((hotspot) => byCode.has(hotspot.itemCode)));
  const [boardIndex, setBoardIndex] = useState(0);
  const [open, setOpen] = useState<{ board: ShopLookBoardView; hotspot: ShopLookHotspotView; product: SelwiseProduct; index: number } | null>(null);
  const [lines, setLines] = useState<LinesSheetRequest | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  // An app is always a phone: the look's phone layer is the one that applies.
  const look = useMemo(() => resolveShopLookStyle(view.style, true), [view.style]);
  const reducedMotion = useReducedMotion();
  const [opened, setOpened] = useState(false);
  const brand = token(ctx, '--selwise-brand', '#111111');
  const brandText = token(ctx, '--selwise-brand-text', '#ffffff');
  const pointColor = look.hotspotColor || brand;
  const pointIconColor = look.hotspotIconColor || brandText;
  const surface = token(ctx, '--selwise-surface', '#ffffff');

  const ask = useCallback(
    (request: Omit<LinesSheetRequest, 'resolve'>) =>
      new Promise<Record<string, string> | null>((resolve) => {
        setLines({
          ...request,
          resolve: (selection) => {
            setLines(null);
            resolve(selection);
          },
        });
      }),
    []
  );

  const addBoard = async (board: ShopLookBoardView) => {
    if (busy || !props.addOne) return;
    const add = props.addOne;
    const distinct = [...new Map(board.hotspots.flatMap((hotspot) => (byCode.has(hotspot.itemCode) ? [[hotspot.itemCode, byCode.get(hotspot.itemCode)!.product] as const] : []))).values()];
    const asLines = distinct.map((product) => ({ key: keyOf(product), variants: usableVariants(product.variants ?? undefined), inStock: product.inStock }));
    setBusy(true);
    setStatus('');
    try {
      let chosen: Record<string, string> = initialLineSelections(asLines);
      if (pendingLineKeys(asLines, chosen).length > 0) {
        const answered = await ask({
          lines: distinct
            .map((product, at) => ({ key: keyOf(product), product, variants: asLines[at]!.variants as CardVariant[] }))
            .filter((_line, at) => lineNeedsChoice(asLines[at]!) && !lineIsSoldOut(asLines[at]!)),
        });
        // The sheet closed: nothing was asked of the basket, so nothing is said or reported.
        if (!answered) return;
        chosen = { ...chosen, ...answered };
      }
      const outcome = await addAllLines(
        distinct.map((product, at) => {
          const line = asLines[at]!;
          const decided = chosen[line.key];
          const soldOut = lineIsSoldOut(line) || isSoldOut(product, line.variants);
          if (lineNeedsChoice(line)) return { item: product, code: decided ?? null, soldOut };
          // No option to choose: the product's own code (`decideAdd` also stops a sold-out one).
          const decision = decideAdd(product, props.selection);
          return { item: product, code: decision.kind === 'code' ? decision.code : null, soldOut: soldOut || decision.kind === 'stop' };
        }),
        add
      );
      props.onAddAll(outcome, board.id);
      setStatus(describeAddAll(outcome, language));
    } finally {
      setBusy(false);
    }
  };

  if (boards.length === 0) return null;
  const board = boards[Math.min(boardIndex, boards.length - 1)]!;
  const entries = board.hotspots.flatMap((hotspot) => {
    const found = byCode.get(hotspot.itemCode);
    return found ? [{ hotspot, product: found.product, index: found.index }] : [];
  });
  const canAddAll = props.addOne !== null && new Set(entries.map((entry) => keyOf(entry.product))).size > 1;
  const closeSheet = () => setOpen(null);

  const points = entries.map(({ hotspot, product, index }, at) => {
    const soldOut = isSoldOut(product, usableVariants(product.variants ?? undefined));
    const hit = Math.max(44, look.hotspotSize);
    return h(
      Pressable,
      {
        key: hotspot.id,
        testID: `selwise-shop-look-point-${hotspot.id}`,
        accessibilityRole: 'button',
        accessibilityLabel: shopperString('shopLook.point', language, { title: hotspot.label || product.title || keyOf(product) }),
        onPress: () => {
          setOpen({ board, hotspot, product, index });
          setOpened(true);
          props.onOpen(board, hotspot, product, index);
          props.onShown([product]);
        },
        hitSlop: 6,
        // Percent strings: the web's `left: 42.37%`. A hit area of at least 44pt centred on the point.
        style: {
          position: 'absolute',
          left: `${Math.round(hotspot.x * 10000) / 100}%`,
          top: `${Math.round(hotspot.y * 10000) / 100}%`,
          width: hit,
          height: hit,
          marginLeft: -hit / 2,
          marginTop: -hit / 2,
          alignItems: 'center',
          justifyContent: 'center',
        },
      },
      h(PointMark, { style: look, number: at + 1, color: pointColor, iconColor: pointIconColor, soldOut, pulse: look.hotspotAnimation === 'pulse' && !reducedMotion && !soldOut })
    );
  });

  const title = board.title
    ? h(Text, { testID: 'selwise-shop-look-title', accessibilityRole: 'header', style: { marginVertical: 8, fontSize: 15, fontWeight: '600', color: textColor } }, board.title)
    : null;
  const regionName = board.title || shopperString('shopLook.region', language);
  const turn = (by: number) => {
    setBoardIndex((Math.min(boardIndex, boards.length - 1) + by + boards.length) % boards.length);
    setStatus('');
  };
  const arrow = (direction: -1 | 1) =>
    h(
      Pressable,
      {
        key: direction === -1 ? 'prev' : 'next',
        testID: `selwise-shop-look-${direction === -1 ? 'prev' : 'next'}`,
        accessibilityRole: 'button',
        accessibilityLabel: shopperString(direction === -1 ? 'shopLook.prev' : 'shopLook.next', language),
        hitSlop: 6,
        onPress: () => turn(direction),
        style: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
      },
      h(Text, { style: { fontSize: 28, lineHeight: 30, color: textColor } }, direction === -1 ? '‹' : '›')
    );
  const here = Math.min(boardIndex, boards.length - 1);
  const pager =
    boards.length > 1
      ? h(
          View,
          { testID: 'selwise-shop-look-pager', style: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 6, minHeight: 44 } },
          look.pagerStyle !== 'dots' ? arrow(-1) : null,
          look.pagerStyle !== 'arrows'
            ? h(
                View,
                { style: { flexDirection: 'row', alignItems: 'center' }, accessibilityRole: 'tablist' },
                ...boards.map((entry, at) =>
                  h(Pressable, {
                    key: entry.id,
                    testID: `selwise-shop-look-pager-${at}`,
                    accessibilityRole: 'tab',
                    accessibilityLabel: `${at + 1} / ${boards.length}`,
                    accessibilityState: { selected: at === here },
                    hitSlop: { top: 18, bottom: 18, left: 8, right: 8 },
                    onPress: () => {
                      setBoardIndex(at);
                      setStatus('');
                    },
                    style: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 5, backgroundColor: textColor, opacity: at === here ? 1 : 0.3 },
                  })
                )
              )
            : h(Text, { testID: 'selwise-shop-look-counter', style: { minWidth: 48, textAlign: 'center', fontSize: 14, color: textColor } }, `${here + 1} / ${boards.length}`),
          look.pagerStyle !== 'dots' ? arrow(1) : null
        )
      : null;

  const sheet = open
    ? h(
        Modal,
        { visible: true, transparent: true, animationType: 'slide', onRequestClose: closeSheet },
        h(
          View,
          { style: { flex: 1, justifyContent: 'flex-end' } },
          h(Pressable, { accessibilityLabel: shopperString('cart.close', language), onPress: closeSheet, style: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,.45)' } }),
          h(
            View,
            { testID: 'selwise-shop-look-sheet', style: { backgroundColor: surface, padding: 16, paddingTop: 28, borderTopLeftRadius: 12, borderTopRightRadius: 12 } },
            h(
              Pressable,
              { accessibilityRole: 'button', accessibilityLabel: shopperString('cart.close', language), onPress: closeSheet, hitSlop: 8, style: { position: 'absolute', top: 6, right: 6, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' } },
              h(Text, { style: { fontSize: 22, color: textColor } }, '×')
            ),
            open.hotspot.label ? h(Text, { style: { fontSize: 13, fontWeight: '600', color: textColor, marginBottom: 8, marginRight: 32 } }, open.hotspot.label) : null,
            props.renderCard(open.product, open.index),
            isSoldOut(open.product, usableVariants(open.product.variants ?? undefined))
              ? h(Text, { style: { marginTop: 8, fontSize: 13, opacity: 0.8, color: textColor } }, shopperString('cart.soldOut', language))
              : null
          )
        )
      )
    : null;

  return h(
    View,
    { testID: 'selwise-shop-look' },
    look.boardTitlePosition === 'above' ? title : null,
    h(
      View,
      {
        accessibilityLabel: boards.length > 1 ? `${regionName}, ${here + 1} / ${boards.length}` : regionName,
        style: {
          width: '100%',
          maxWidth: look.boardMaxWidth ?? undefined,
          alignSelf: look.boardAlign === 'start' ? 'flex-start' : look.boardAlign === 'end' ? 'flex-end' : 'center',
          aspectRatio: board.width / board.height,
          position: 'relative',
        },
        testID: `selwise-shop-look-board-${board.id}`,
      },
      h(SelwiseImage, {
        uri: board.imageUrl,
        // The box already has the picture's own ratio: `contain` fills it and crops nothing.
        style: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', borderRadius: look.boardRadius },
        resizeMode: 'contain',
        accessibilityLabel: board.alt || '',
      }),
      ...points
    ),
    look.boardTitlePosition === 'above' ? null : title,
    look.hotspotHint && !opened
      ? h(Text, { testID: 'selwise-shop-look-hint', style: { marginTop: 8, fontSize: 13, opacity: 0.75, color: textColor } }, shopperString('shopLook.hint', language))
      : null,
    canAddAll
      ? h(
          View,
          { style: { marginTop: 12, gap: 8 } },
          h(
            Pressable,
            {
              testID: 'selwise-shop-look-add-all',
              accessibilityRole: 'button',
              disabled: busy,
              onPress: () => void addBoard(board),
              style: { alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 8, backgroundColor: brand, opacity: busy ? 0.6 : 1 },
            },
            h(Text, { style: { color: brandText, fontWeight: '600' } }, shopperString('look.addAll', language))
          ),
          status ? h(Text, { style: { fontSize: 13, color: textColor }, accessibilityLiveRegion: 'polite' }, status) : null
        )
      : null,
    pager,
    sheet,
    h(VariantLinesSheet, { request: lines, window: props.window, chooser: props.chooser, ctx, currency: props.currency, locale: props.locale, language })
  );
}
