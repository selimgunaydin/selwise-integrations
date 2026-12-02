import { createElement as h, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Animated, Easing, Pressable, StyleSheet, TextInput, Vibration, View } from 'react-native';
import { useReducedMotion } from '../use-reduced-motion.js';
import { useSelwiseHost } from '../../react/context.js';
import { SelwiseImage, SelwiseText as Text } from '../host-hooks.js';
import { CouponCodeBlock, CouponScopeProvider } from '../coupon-box.js';
import { pickId } from '../pick-ids.js';
import { color, textStyle } from '../styles.js';
import {
  fillGameResult,
  GAME_BOX_PIXELS,
  GAME_BRUSH_PIXELS,
  GAME_MARKETING_CONSENT_TEXT_KEY,
  gameRequiresEmail,
  gameResultSaysCode,
  gameRibbonColor,
  gameSliceColor,
  gameSliceTextColor,
  gridCellAt,
  gridCellsAlong,
  normalizeGameEmail,
  resolveGameLook,
  wheelLabelFlipped,
  wrapGameLabel,
  type GameLook,
  type GameWidgetType,
} from '../../vendor/games.js';
import { normalizeCouponBox } from '../../vendor/coupons.js';
import { shopperString, type ShopperStringKey } from '../../vendor/shopper-strings.js';
import type { GamePlayOutcome } from '../../core/game.js';
import { SurfaceModal } from './card.js';
import { contentOf, stylesOf, type SurfaceRendererProps } from './types.js';

/**
 * The three games drawn natively (`spin_wheel`, `scratch_card`, `gift_box`) —
 * the storefront's own game frame, in React Native.
 *
 * The SERVER chooses the prize: `onPlay` asks (`SelwiseClient.playGame`) and the
 * answer names a slice id, which the stage animates towards. Nothing here picks,
 * weighs or can change a prize, and a play is not a press on the surface's link:
 * only the result's own button (`buttonText` / `buttonUrl`) is reported as one.
 *
 * What the merchant designed is `resolveGameLook(styles)` — the SAME reader the widget uses, so a
 * default means the same thing on both: the wheel's size, ring, pegs, centre (colour or logo),
 * pointer and prize text; the card's cover (colour, pattern, a picture), brush, threshold and prize
 * box; the box's colour, ribbon, size, opening and badge; confetti and a vibration on a win. Views,
 * `Animated` and a gesture on a View only — no SVG, no new dependency. The wheel is drawn from
 * half-disc wedges, each clipped twice, which is the one way to cut a pie out of Views.
 * Not drawn in the app, each with its reason in `APP_HIDDEN_STYLE_KEYS`: the font choice and the
 * side-by-side layout. The tone of a win is the web's; the app vibrates.
 */

interface Slice {
  id: string;
  label: string;
  color: string;
  icon: string;
}

/**
 * The e-mail gate's half of a play. `marketingConsent` is true ONLY when the shopper ticked the
 * game's own, separate marketing box: the address is for the prize and carries no permission without
 * it (the server records its own copy of the box's wording).
 */
export interface GamePlaySignup {
  email: string;
  marketingConsent?: boolean;
}

export interface GameProps extends Omit<SurfaceRendererProps, 'onPress'> {
  kind: GameWidgetType;
  /** One play, answered by the server. Never throws. */
  onPlay: (signup?: GamePlaySignup) => Promise<GamePlayOutcome>;
  /** The result's own button: reported as a click and followed. */
  onResultPress: () => void;
  /** The shopper played: the server's answer, once. */
  onPlayed?: (sliceId: string) => void;
  /** The participation terms' link (`termsUrl`): opened outside the game; not a click on the surface. */
  onOpenLink?: (url: string) => void;
  locale?: string | null;
}

function slicesOf(content: Record<string, unknown>): Slice[] {
  const raw = Array.isArray(content['slices']) ? (content['slices'] as unknown[]) : [];
  const out: Slice[] = [];
  raw.forEach((entry, index) => {
    const slice = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : null;
    if (!slice || typeof slice['id'] !== 'string') return;
    out.push({
      id: slice['id'],
      label: typeof slice['label'] === 'string' ? slice['label'] : '',
      color: gameSliceColor({ color: typeof slice['color'] === 'string' ? slice['color'] : '' }, index),
      icon: typeof slice['icon'] === 'string' ? slice['icon'] : '',
    });
  });
  return out;
}

const PLAY_KEY: Record<GameWidgetType, ShopperStringKey> = {
  spin_wheel: 'game.spin',
  scratch_card: 'game.scratch',
  gift_box: 'game.open',
};
const STAGE_KEY: Record<GameWidgetType, ShopperStringKey> = {
  spin_wheel: 'game.wheel',
  scratch_card: 'game.card',
  gift_box: 'game.box',
};

/** The widget's wheel is 280px wide by default; the app's has always been 240, so the catalogue's size scales to it. */
const APP_SCALE = 240 / 280;
const NOMINAL_UNITS = 224;
const HUB = 14;

/** The angle (clockwise from the top) the wheel rests at for slice `index` to sit under a pointer at `pointer` degrees. */
export function wheelRestAngle(index: number, count: number, pointer: number = 0): number {
  const segment = 360 / count;
  return (((pointer - (index + 0.5) * segment) % 360) + 360) % 360;
}

export const scratchCellAt = gridCellAt;

/** The colour a look value paints, or a fallback when the token cannot be resolved. */
const paint = (value: string, fallback: string): string => color(value) ?? fallback;

/** One pie slice of `angle` degrees (0 < angle <= 180) starting at `start` degrees clockwise from the top. */
function Wedge(props: { start: number; angle: number; fill: string; size: number }): ReactElement {
  const { start, angle, fill, size } = props;
  const half = size / 2;
  const frame = { position: 'absolute', left: 0, top: 0, width: size, height: size } as const;
  const disc = { position: 'absolute', left: -half, top: 0, width: size, height: size, borderRadius: half, backgroundColor: fill } as const;
  const rightHalf = { position: 'absolute', left: half, top: 0, width: half, height: size, overflow: 'hidden' } as const;
  return h(
    View,
    { style: [frame, { transform: [{ rotate: `${start}deg` }] }], pointerEvents: 'none' },
    // The right half of the wheel, clipped; inside it the same half rotated back by (180 - angle)
    // and clipped again leaves exactly the first `angle` degrees.
    h(
      View,
      { style: rightHalf },
      h(
        View,
        { style: [{ position: 'absolute', left: -half, top: 0, width: size, height: size }, { transform: [{ rotate: `${angle - 180}deg` }] }] },
        h(View, { style: rightHalf }, h(View, { style: disc }))
      )
    )
  );
}

function Wheel(props: {
  slices: Slice[];
  rotation: Animated.Value;
  /** Where the wheel stands (or will stand) once it has stopped: 0 before a spin. Labels are upright for this angle. */
  restAngle: number;
  look: GameLook;
  accent: string;
  label: string;
  logo: string;
}): ReactElement {
  const { slices, rotation, restAngle, look, accent, label, logo } = props;
  const wheel = look.wheel;
  const size = Math.round(wheel.size * APP_SCALE);
  const k = size / NOMINAL_UNITS;
  const ring = Math.round(wheel.borderWidth * APP_SCALE);
  const box = size + ring * 2;
  const segment = 360 / slices.length;
  const spin = rotation.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });
  const ringColor = paint(wheel.borderColor, accent);
  const pointerColor = paint(wheel.pointerColor, accent);
  const hubColor = paint(wheel.hubColor, '#ffffff');

  const autoSize = slices.length <= 6 ? 11 : slices.length <= 9 ? 10 : 9;
  const fontUnits = wheel.sliceFontSize === null ? autoSize : wheel.sliceFontSize * (NOMINAL_UNITS / 280);
  const hasIcon = slices.some((slice) => slice.icon !== '');
  const textEnd = hasIcon ? 78 : 92;
  const textRoom = textEnd - (HUB + 8);
  const perLine = Math.max(4, Math.floor(textRoom / (fontUnits * 0.58)));
  const maxLines = slices.length <= 6 ? 3 : 2;
  const fontPx = fontUnits * k;
  const lineBox = fontPx * 1.15;

  const pegs: ReactElement[] = [];
  if (ring > 0 && wheel.pegs) {
    const radius = size / 2 + ring / 2;
    const pegSize = Math.max(4, ring * 0.55);
    slices.forEach((_, index) => {
      const angle = (index * segment * Math.PI) / 180;
      pegs.push(
        h(View, {
          key: `peg-${index}`,
          style: {
            position: 'absolute',
            width: pegSize,
            height: pegSize,
            borderRadius: pegSize / 2,
            backgroundColor: '#ffffff',
            left: box / 2 + radius * Math.sin(angle) - pegSize / 2,
            top: box / 2 - radius * Math.cos(angle) - pegSize / 2,
          },
        })
      );
    });
  }

  const pointer = h(
    View,
    { style: [sheet.pointerFrame, { width: box + 28, height: box + 28, transform: [{ rotate: wheel.pointerPosition === 'right' ? '90deg' : '0deg' }] }], pointerEvents: 'none' },
    h(View, { style: [sheet.pointer, { borderTopColor: pointerColor }] })
  );

  return h(
    View,
    {
      style: { width: box + 28, height: box + 28, alignItems: 'center', justifyContent: 'center' },
      accessible: true,
      accessibilityRole: 'image',
      accessibilityLabel: `${label}. ${slices.map((slice) => slice.label).join(', ')}`,
      testID: pickId('container', 'wheel'),
    },
    ring > 0
      ? h(View, { style: { position: 'absolute', width: box, height: box, borderRadius: box / 2, borderWidth: ring, borderColor: ringColor } })
      : null,
    h(
      Animated.View,
      { style: { width: size, height: size, borderRadius: size / 2, overflow: 'hidden', transform: [{ rotate: spin }] } },
      slices.map((slice, index) => h(Wedge, { key: slice.id, start: index * segment, angle: segment, fill: slice.color, size })),
      slices.map((slice, index) => {
        const lines = wrapGameLabel(slice.label, perLine, maxLines);
        const length = textRoom * k;
        const middle = ((textEnd + HUB + 8) / 2) * k;
        const ink = gameSliceTextColor(wheel.sliceText, slice.color);
        const sliceMiddle = index * segment + segment / 2;
        // A left-half prize starts at the rim and reads inwards, so it is upright where the wheel stands.
        const flipped = wheelLabelFlipped(sliceMiddle + restAngle);
        return h(
          View,
          { key: `${slice.id}-label`, style: [{ position: 'absolute', left: 0, top: 0, width: size, height: size }, { transform: [{ rotate: `${sliceMiddle}deg` }] }], pointerEvents: 'none' },
          // The text runs along the radius: a box turned a quarter, centred on the radius' middle.
          h(
            View,
            {
              style: {
                position: 'absolute',
                width: length,
                height: lineBox * maxLines,
                left: size / 2 - length / 2,
                top: size / 2 - middle - (lineBox * maxLines) / 2,
                justifyContent: 'center',
                transform: [{ rotate: flipped ? '90deg' : '-90deg' }],
              },
            },
            h(Text, { numberOfLines: maxLines, style: { color: ink, fontSize: fontPx, lineHeight: lineBox, fontWeight: '700', textAlign: flipped ? 'left' : 'right' } }, lines.join('\n'))
          ),
          slice.icon
            ? h(
                Text,
                // Turned back against its slice, so the icon stands upright whichever way the slice points.
                { style: { position: 'absolute', left: 0, width: size, top: size / 2 - 88 * k - fontPx * 0.9, textAlign: 'center', fontSize: fontPx * 1.5, transform: [{ rotate: `${-(sliceMiddle + restAngle)}deg` }] } },
                slice.icon
              )
            : null
        );
      })
    ),
    pegs.length > 0
      ? h(
          Animated.View,
          { style: { position: 'absolute', width: box, height: box, transform: [{ rotate: spin }] }, pointerEvents: 'none' },
          pegs
        )
      : null,
    h(
      View,
      {
        style: {
          position: 'absolute',
          width: HUB * 2 * k,
          height: HUB * 2 * k,
          borderRadius: HUB * k,
          backgroundColor: hubColor,
          borderWidth: 3,
          borderColor: pointerColor,
          overflow: 'hidden',
        },
      },
      logo ? h(SelwiseImage, { uri: logo, resizeMode: 'cover', style: { width: '100%', height: '100%' } }) : null
    ),
    pointer
  );
}

const GRID_COLUMNS = 10;
const CARD_W = 260;
const CARD_BASE_H = 140;

function ScratchCard(props: {
  prize: string;
  armed: boolean;
  look: GameLook;
  label: string;
  hint: string;
  cover: string;
  onRevealed: () => void;
}): ReactElement {
  const { prize, armed, look, label, hint, cover: coverImage, onRevealed } = props;
  const card = look.card;
  const accent = paint(card.coverColor, '#111827');
  const prizeBackground = paint(card.prizeBackground, '#ffffff');
  const prizeText = paint(card.prizeTextColor, '#111827');
  // The widget's card is 140px at the catalogue default and the app's has been 120: the choice scales to it.
  const height = Math.round(card.height * (120 / CARD_BASE_H));
  const rows = Math.min(10, Math.max(4, Math.round(height / 24)));
  const cellW = CARD_W / GRID_COLUMNS;
  const cellH = height / rows;
  const brush = GAME_BRUSH_PIXELS[card.brush];
  const [gone, setGone] = useState<ReadonlySet<number>>(new Set());
  const [open, setOpen] = useState(false);
  const done = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const clearedRef = useRef<Set<number>>(new Set());

  const reveal = () => {
    if (!armed || done.current) return;
    done.current = true;
    setOpen(true);
    onRevealed();
  };
  const rub = (x: number, y: number, fresh: boolean) => {
    if (!armed || done.current) return;
    // The stroke is the LINE from the last point to this one, so a fast swipe clears every cell on the way.
    const from = fresh || !last.current ? { x, y } : last.current;
    const next = clearedRef.current;
    for (const cell of gridCellsAlong(from.x, from.y, x, y, CARD_W, height, GRID_COLUMNS, rows, brush)) next.add(cell);
    last.current = { x, y };
    setGone(new Set(next));
    if (next.size / (GRID_COLUMNS * rows) >= card.revealShare) reveal();
  };

  const cells = [];
  for (let index = 0; index < GRID_COLUMNS * rows; index += 1) {
    const column = index % GRID_COLUMNS;
    const row = Math.floor(index / GRID_COLUMNS);
    const style: Record<string, unknown> = {
      width: cellW,
      height: cellH,
      backgroundColor: accent,
      opacity: open || gone.has(index) ? 0 : 1,
      overflow: 'hidden',
    };
    if (!coverImage) {
      if (card.coverPattern === 'grid') Object.assign(style, { borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.28)' });
      else if (card.coverPattern === 'foil') Object.assign(style, { borderTopWidth: 1, borderLeftWidth: 1, borderColor: 'rgba(255,255,255,0.35)' });
    }
    const inner: ReactElement[] = [];
    if (coverImage) {
      // Each cell shows ITS part of one picture: the card is the picture, rubbed away cell by cell.
      inner.push(
        h(SelwiseImage, {
          key: 'picture',
          uri: coverImage,
          resizeMode: 'cover',
          style: { position: 'absolute', left: -column * cellW, top: -row * cellH, width: CARD_W, height },
        })
      );
    } else if (card.coverPattern === 'foil') {
      inner.push(h(View, { key: 'shade', style: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: (row + column) % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)' } }));
    } else if (card.coverPattern === 'dots') {
      inner.push(h(View, { key: 'dot', style: { position: 'absolute', left: cellW / 2 - 2, top: cellH / 2 - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.5)' } }));
    }
    cells.push(h(View, { key: index, style }, ...inner));
  }
  return h(
    View,
    {
      testID: pickId('container', 'scratch'),
      accessible: true,
      accessibilityRole: 'button',
      accessibilityLabel: `${label}. ${hint}`,
      accessibilityState: { disabled: !armed },
      // A screen reader's double tap reveals it: rubbing needs a finger on the foil.
      onAccessibilityTap: reveal,
      onStartShouldSetResponder: () => armed,
      onMoveShouldSetResponder: () => armed,
      onResponderGrant: (event: { nativeEvent: { locationX: number; locationY: number } }) => rub(event.nativeEvent.locationX, event.nativeEvent.locationY, true),
      onResponderMove: (event: { nativeEvent: { locationX: number; locationY: number } }) => rub(event.nativeEvent.locationX, event.nativeEvent.locationY, false),
      onResponderRelease: () => {
        last.current = null;
      },
      style: [sheet.card, { width: CARD_W, height, borderColor: accent, backgroundColor: prizeBackground }],
    },
    h(Text, { style: [sheet.cardPrize, { color: prizeText, fontSize: card.prizeFontSize * 0.92, lineHeight: card.prizeFontSize * 1.1 }] }, prize || '?'),
    h(View, { style: [sheet.cover, { width: CARD_W, height }], pointerEvents: 'none' }, cells)
  );
}

function GiftBox(props: { prize: string; opened: boolean; look: GameLook; label: string; picture: string }): ReactElement {
  const { prize, opened, look, label, picture } = props;
  const box = look.box;
  const scale = GAME_BOX_PIXELS[box.size] / 160;
  const u = (value: number) => value * scale;
  const accent = paint(box.color, '#111827');
  const ribbon = gameRibbonColor(box.ribbon, accent);
  const headroom = 54;
  const progress = useRef(new Animated.Value(0)).current;
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (!opened) return;
    // With "reduce motion" on, the lid is simply open: no travelling, no overshoot.
    if (reducedMotion) {
      progress.setValue(1);
      return;
    }
    Animated.timing(progress, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start();
  }, [opened, progress, reducedMotion]);
  // The lid: lifted aside, popped straight up, or thrown away — what the merchant chose.
  const lidX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, box.openStyle === 'lift' ? u(-26) : box.openStyle === 'burst' ? u(70) : 0] });
  const lidY = progress.interpolate({ inputRange: [0, 1], outputRange: [0, box.openStyle === 'lift' ? u(-46) : -u(headroom + (box.openStyle === 'burst' ? 40 : 20))] });
  const lidTilt = progress.interpolate({ inputRange: [0, 1], outputRange: ['0deg', box.openStyle === 'lift' ? '-24deg' : box.openStyle === 'burst' ? '48deg' : '0deg'] });
  const lidOpacity = progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, box.openStyle === 'lift' ? 1 : 0] });
  const rise = progress.interpolate({ inputRange: [0, 1], outputRange: [20, u(-34)] });
  const nod = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] });
  return h(
    View,
    { style: { width: u(160), height: u(170 + headroom), alignItems: 'center' }, accessible: true, accessibilityRole: 'image', accessibilityLabel: label, testID: pickId('container', 'giftbox') },
    h(
      Animated.View,
      {
        style: [
          sheet.prize,
          { top: u(34 + headroom), maxWidth: u(190), backgroundColor: paint(box.badgeColor, '#ffffff'), opacity: progress, transform: [{ translateY: rise }, { scale: progress }] },
        ],
      },
      h(Text, { numberOfLines: 2, style: [sheet.prizeText, { color: paint(box.badgeTextColor, '#111827') }] }, prize)
    ),
    picture
      ? h(
          Animated.View,
          { style: { position: 'absolute', left: 0, right: 0, bottom: 0, height: u(170), zIndex: 2, transform: [{ scale: nod }] } },
          h(SelwiseImage, { uri: picture, resizeMode: 'contain', style: { width: '100%', height: '100%' } })
        )
      : h(
          View,
          { style: [sheet.boxBody, { left: u(10), right: u(10), height: u(100), backgroundColor: accent, borderBottomLeftRadius: u(10), borderBottomRightRadius: u(10) }] },
          h(View, { style: [sheet.ribbon, { width: u(22), backgroundColor: ribbon }] })
        ),
    picture
      ? null
      : h(
          Animated.View,
          {
            style: [
              sheet.lid,
              { bottom: u(96), height: u(34), borderRadius: u(8), backgroundColor: accent, opacity: lidOpacity, transform: [{ translateX: lidX }, { translateY: lidY }, { rotate: lidTilt }] },
            ],
          },
          h(View, { style: [sheet.ribbon, { width: u(22), backgroundColor: ribbon }] })
        )
  );
}

/** Confetti over the window: pieces that fall once and are gone. Skipped with no `celebrate`. */
function Confetti(props: { run: boolean }): ReactElement | null {
  const reducedMotion = useReducedMotion();
  const run = props.run && !reducedMotion;
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, index) => ({
        key: index,
        left: Math.random(),
        drift: (Math.random() - 0.5) * 120,
        spin: 180 + Math.random() * 540,
        delay: Math.random() * 300,
        duration: 1400 + Math.random() * 1000,
        size: 6 + Math.random() * 5,
        color: ['#f59e0b', '#2563eb', '#e11d48', '#16a34a', '#7c3aed', '#0891b2'][index % 6] as string,
        value: new Animated.Value(0),
      })),
    []
  );
  useEffect(() => {
    if (!run) return;
    Animated.parallel(
      pieces.map((piece) => Animated.timing(piece.value, { toValue: 1, duration: piece.duration, delay: piece.delay, easing: Easing.out(Easing.quad), useNativeDriver: true }))
    ).start();
  }, [run, pieces]);
  if (!run) return null;
  return h(
    View,
    { style: sheet.confetti, pointerEvents: 'none', importantForAccessibility: 'no-hide-descendants' },
    pieces.map((piece) =>
      h(Animated.View, {
        key: piece.key,
        style: {
          position: 'absolute',
          top: -10,
          left: `${Math.round(piece.left * 100)}%`,
          width: piece.size,
          height: piece.size * 0.45,
          backgroundColor: piece.color,
          opacity: piece.value.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateX: piece.value.interpolate({ inputRange: [0, 1], outputRange: [0, piece.drift] }) },
            { translateY: piece.value.interpolate({ inputRange: [0, 1], outputRange: [0, 560] }) },
            { rotate: piece.value.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${piece.spin}deg`] }) },
          ],
        },
      })
    )
  );
}

type Phase = 'ready' | 'working' | 'revealing' | 'won' | 'soldOut';

/**
 * The game: its words, the e-mail gate, the stage and the result, in the surface card.
 *
 * State lives here, not in the overlay (which re-renders on every navigation): a
 * half-typed address and a play in flight must survive that. The card's button is the
 * play button until the result, then the merchant's own (`buttonText`) or a plain close.
 */
export function Game(props: GameProps): ReactElement {
  const { surface, kind, onPlay, onResultPress, onPlayed, onDismiss, locale } = props;
  // (`onOpenLink` is read where the terms are drawn.)
  const content = contentOf(surface);
  const styles = stylesOf(surface);
  const host = useSelwiseHost();
  const say = (key: ShopperStringKey, params?: Record<string, string | number>) => shopperString(key, locale ?? undefined, params);

  const slices = slicesOf(content);
  const look = resolveGameLook(styles);
  const requireEmail = gameRequiresEmail(content);
  const accent = color(styles['buttonColor']) || '#111827';
  const stagePicture = typeof content['stageImageUrl'] === 'string' ? (content['stageImageUrl'] as string).trim() : '';

  const [phase, setPhase] = useState<Phase>('ready');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  // The marketing permission is its own optional box, unticked until the shopper ticks it.
  const [marketing, setMarketing] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [won, setWon] = useState<{ sliceId: string; code: string; expiresAt: string | null } | null>(null);
  const [scratchOpen, setScratchOpen] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const rotation = useRef(new Animated.Value(0)).current;
  const [restAngle, setRestAngle] = useState(0);
  const reducedMotion = useReducedMotion();

  const marketingWording = String(content[GAME_MARKETING_CONSENT_TEXT_KEY] || '').trim() || say('game.marketingConsent');
  const prizeOf = (sliceId: string) => slices.find((slice) => slice.id === sliceId)?.label ?? '';

  const finish = (fresh: boolean) => {
    setPhase('won');
    if (!fresh) return;
    if (content['confetti'] === true) setCelebrate(true);
    // The web plays a tone; a phone's counterpart is a short vibration (the merchant's "sound and vibration" switch).
    if (content['winFeedback'] === true) {
      try {
        Vibration.vibrate([0, 60, 40, 90]);
      } catch {
        // error-surface: a device with no vibration motor is not an error
      }
    }
  };

  const play = async () => {
    if (phase !== 'ready') return;
    setMessage(null);
    setEmailError('');
    setPhase('working');
    let signup: GamePlaySignup | undefined;
    if (requireEmail) {
      const normalized = normalizeGameEmail(email);
      if (!normalized) {
        setEmailError(shopperString('newsletter.invalidEmail', locale ?? undefined));
        setPhase('ready');
        return;
      }
      // The address goes IN the play: the server keeps it as a contact and is the gate. A marketing
      // permission travels only as "the box was ticked"; the server records its own copy of the wording.
      signup = { email: normalized, ...(marketing ? { marketingConsent: true } : {}) };
    }
    const outcome = await onPlay(signup);
    if (outcome.kind === 'exhausted') {
      const gone = String(content['soldOutText'] || '').trim();
      if (!gone) {
        onDismiss();
        return;
      }
      setMessage({ text: gone, error: false });
      setPhase('soldOut');
      return;
    }
    if (outcome.kind === 'email') {
      setEmailError(String(content['errorMessage'] || shopperString('newsletter.failed', locale ?? undefined)));
      setPhase('ready');
      return;
    }
    if (outcome.kind === 'refused') {
      onDismiss();
      return;
    }
    if (outcome.kind === 'failed') {
      setMessage({ text: String(content['errorMessage'] || say('game.failed')), error: true });
      setPhase('ready');
      return;
    }
    setWon(outcome);
    onPlayed?.(outcome.sliceId);
    setPhase('revealing');
    if (kind === 'spin_wheel') {
      const index = Math.max(0, slices.findIndex((slice) => slice.id === outcome.sliceId));
      const pointer = look.wheel.pointerPosition === 'right' ? 90 : 0;
      const rest = wheelRestAngle(index, slices.length, pointer);
      const target = look.wheel.turns * 360 + rest + (Math.random() - 0.5) * (360 / slices.length) * 0.5;
      // The labels turn to be upright for where the wheel will stand, as it starts moving.
      setRestAngle(rest);
      if (reducedMotion) {
        // No spin: the wheel stands on the prize the server drew.
        rotation.setValue(target);
        finish(true);
      } else {
        Animated.timing(rotation, { toValue: target, duration: look.wheel.spinMs, easing: Easing.bezier(0.12, 0.7, 0.1, 1), useNativeDriver: true }).start(() => finish(true));
      }
    } else if (kind === 'gift_box') {
      setScratchOpen(true);
      if (reducedMotion) finish(true);
      else setTimeout(() => finish(true), 950);
    } else {
      // A scratch card waits for the shopper's finger (or a screen reader's double tap).
      setMessage({ text: String(content['hintText'] || '').trim() || say('game.hint'), error: false });
    }
  };

  const stageLabel = say(STAGE_KEY[kind]);
  const prize = won ? prizeOf(won.sliceId) : '';
  const stage =
    kind === 'spin_wheel'
      ? h(Wheel, { slices, rotation, restAngle, look, accent, label: stageLabel, logo: stagePicture })
      : kind === 'scratch_card'
        ? h(ScratchCard, {
            prize,
            armed: phase === 'revealing',
            look,
            label: stageLabel,
            hint: say('game.reveal'),
            cover: stagePicture,
            onRevealed: () => {
              setMessage(null);
              finish(true);
            },
          })
        : h(GiftBox, { prize, opened: scratchOpen || phase === 'won', look, label: stageLabel, picture: stagePicture });

  const inputStyle = [
    sheet.input,
    {
      backgroundColor: color(styles['inputBackgroundColor']) || '#ffffff',
      borderColor: emailError ? '#b91c1c' : color(styles['inputBorderColor']) || '#d9d9d9',
      color: color(styles['inputTextColor']) || '#1a1a1a',
    },
  ];
  const showForm = requireEmail && phase !== 'won' && phase !== 'soldOut' && phase !== 'revealing';
  const emailField = showForm
    ? [
        h(Text, { key: 'label', testID: pickId('text', 'emailLabel'), style: [textStyle(styles, { defaultSize: 13 }), { fontWeight: '600', alignSelf: 'stretch' }] }, String(content['emailLabel'] || '').trim() || say('game.emailLabel')),
        h(TextInput, {
          key: 'input',
          testID: pickId('text', 'emailPlaceholder'),
          value: email,
          onChangeText: (value: string) => {
            setEmail(value);
            if (emailError) setEmailError('');
          },
          placeholder: String(content['emailPlaceholder'] || '').trim() || say('game.emailPlaceholder'),
          placeholderTextColor: '#9ca3af',
          accessibilityLabel: String(content['emailLabel'] || '').trim() || say('game.emailLabel'),
          keyboardType: 'email-address',
          autoCapitalize: 'none',
          autoCorrect: false,
          editable: phase === 'ready',
          style: inputStyle,
        }),
        emailError
          ? h(Text, { key: 'error', accessibilityLiveRegion: 'assertive', style: [textStyle(styles, { defaultSize: 12 }), { color: '#b91c1c', alignSelf: 'stretch' }] }, emailError)
          : null,
      ]
    : [];

  // What the address is for (information, not a permission) and the separate optional tick. Drawn with the
  // address field, so only while the shopper can still change it.
  const emailExtras = showForm
    ? [
        h(Text, { key: 'use', testID: pickId('text', 'emailNotice'), style: [textStyle(styles, { defaultSize: 12 }), { opacity: 0.85, alignSelf: 'stretch' }] }, say('game.emailNotice')),
        h(
          Pressable,
          {
            key: 'marketing',
            onPress: () => (phase === 'ready' ? setMarketing(!marketing) : undefined),
            accessibilityRole: 'checkbox',
            accessibilityState: { checked: marketing, disabled: phase !== 'ready' },
            testID: pickId('text', GAME_MARKETING_CONSENT_TEXT_KEY),
            style: sheet.consentRow,
          },
          h(Text, { style: textStyle(styles, { defaultSize: 16 }) }, marketing ? '☑' : '☐'),
          h(Text, { style: [sheet.consentText, textStyle(styles, { defaultSize: 12 })] }, marketingWording)
        ),
      ]
    : [];
  const termsText = String(content['termsText'] || '').trim();
  const termsUrl = String(content['termsUrl'] || '').trim();
  const terms =
    (termsText || termsUrl) && phase !== 'won' && phase !== 'soldOut' && phase !== 'revealing'
      ? h(
          Text,
          {
            key: 'terms',
            testID: pickId('text', 'termsText'),
            accessibilityRole: /^https?:\/\//i.test(termsUrl) ? 'link' : undefined,
            onPress: /^https?:\/\//i.test(termsUrl) ? () => props.onOpenLink?.(termsUrl) : undefined,
            style: [textStyle(styles, { defaultSize: 11 }), { opacity: 0.8, textDecorationLine: /^https?:\/\//i.test(termsUrl) ? 'underline' : 'none', alignSelf: 'stretch' }],
          },
          termsText || say('game.terms')
        )
      : null;

  const status = message
    ? h(Text, { accessibilityLiveRegion: 'polite', style: [textStyle(styles, { defaultSize: 13 }), { textAlign: 'center' }, message.error ? { color: '#b91c1c' } : null] }, message.text)
    : null;

  let result: ReactElement | null = null;
  if (phase === 'won' && won) {
    const expires = won.expiresAt ? new Date(won.expiresAt).toLocaleDateString(locale ?? undefined) : '';
    const values = { 'game.prize': prize, 'game.code': won.code, 'game.expiresAt': expires } as const;
    const titleWords = String(content['resultTitle'] || '').trim() || say('game.won');
    const sentenceWords = String(content['resultText'] || '').trim() || '{game.prize}';
    const sentence = fillGameResult(sentenceWords, values);
    // The code is said ONCE: where the merchant's own words put `{game.code}`, else in a block under them
    // (the widget's rule, `renderGame`): never in the sentence and again in a box beneath it.
    const wordsSayTheCode = gameResultSaysCode(titleWords, sentenceWords);
    // The code is the merchant's code box (`couponBox`), the same settings the widget draws, through the scope that frames a code in the words.
    const scope = { code: won.code, box: normalizeCouponBox(content), locale: locale ?? undefined, copy: host.copyText };
    result = h(
      CouponScopeProvider,
      { value: scope },
      h(
        View,
        { style: sheet.result, testID: pickId('container', 'result') },
        h(Text, { style: [textStyle(styles, { sizeKey: 'headlineFontSize', defaultSize: 20 }), { fontWeight: '700', textAlign: 'center' }] }, fillGameResult(titleWords, values)),
        sentence ? h(Text, { style: [textStyle(styles, { defaultSize: 14 }), { textAlign: 'center' }] }, sentence) : null,
        wordsSayTheCode ? null : h(CouponCodeBlock, { scope, accent }),
        expires ? h(Text, { style: [textStyle(styles, { defaultSize: 12 }), { opacity: 0.75 }] }, say('game.expires', { date: expires })) : null
      )
    );
  }

  const hasCta = String(content['buttonText'] || '').trim() !== '';
  const label =
    phase === 'won'
      ? hasCta
        ? content['buttonText']
        : undefined
      : phase === 'ready' || phase === 'working'
        ? String(content['playButtonText'] || '').trim() || say(PLAY_KEY[kind])
        : undefined;
  const onPress = phase === 'won' ? (hasCta ? onResultPress : onDismiss) : play;

  return h(
    SurfaceModal,
    {
      surface,
      onDismiss,
      onPress,
      buttonLabel: label ?? '',
      buttonDisabled: phase === 'working',
      dismissOnBackdrop: false,
    },
    h(View, { style: sheet.column }, stage, ...emailField, ...emailExtras, terms, status, result, h(Confetti, { run: celebrate }))
  );
}

const sheet = StyleSheet.create({
  column: { width: '100%', alignItems: 'center', gap: 12 },
  pointerFrame: { position: 'absolute', alignItems: 'center', justifyContent: 'flex-start' },
  pointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 9,
    borderRightWidth: 9,
    borderTopWidth: 18,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  card: { borderWidth: 2, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  cardPrize: { fontWeight: '800', textAlign: 'center', paddingHorizontal: 12 },
  cover: { position: 'absolute', left: 0, top: 0, flexDirection: 'row', flexWrap: 'wrap' },
  boxBody: { position: 'absolute', bottom: 0, alignItems: 'center', zIndex: 2 },
  ribbon: { position: 'absolute', top: 0, bottom: 0 },
  lid: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 3 },
  prize: { position: 'absolute', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, zIndex: 4 },
  prizeText: { fontWeight: '700', fontSize: 14, textAlign: 'center' },
  input: { width: '100%', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, alignSelf: 'stretch' },
  consentText: { flex: 1 },
  result: { width: '100%', alignItems: 'center', gap: 8 },
  confetti: { position: 'absolute', left: 0, right: 0, top: 0, height: 560, overflow: 'hidden' },
});
