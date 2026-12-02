import { createContext, createElement as h, useContext, type ReactElement, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import { shopperString } from '../vendor/shopper-strings.js';
import { color } from './styles.js';
import {
  COUPON_SENTINEL_CODE,
  COUPON_SENTINEL_EXPIRES_AT,
  COUPON_SENTINEL_REMAINING,
  couponRemainingText,
  normalizeCouponBox,
  type CouponBoxSettings,
} from '../vendor/coupons.js';

/** What stands where the code will be, until the claim lands. */
export const COUPON_DOTS = '••••••';

/**
 * The code a surface says, as the components draw it.
 * A campaign's words are drawn by many components, each through `SelwiseText`; the surface is
 * wrapped in this scope and `SelwiseText` finds the code in its strings and draws it as the box the
 * merchant configured (`couponBox`), instead of every component learning about coupons.
 *
 * Honest limits of the app (the dashboard says them, `channel-fields`): React Native cannot draw a
 * border or a corner on text that sits inside a sentence, so the frame becomes a tinted background and
 * the corner, size and "Apply to cart" are the web's alone; "Copy" is a TAP on the code, and exists
 * only when the app handed over `host.copyText`.
 */
export interface CouponScopeValue {
  code: string;
  box: CouponBoxSettings;
  locale: string | undefined;
  copy: ((text: string) => void | boolean | Promise<void | boolean>) | undefined;
}

const CouponScope = createContext<CouponScopeValue | null>(null);
export const CouponScopeProvider = CouponScope.Provider;

export function useCouponScope(): CouponScopeValue | null {
  return useContext(CouponScope);
}

const MONO = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

function codeStyle(box: CouponBoxSettings): TextStyle {
  const framed = box.enabled && box.frame !== 'none';
  return {
    fontFamily: box.font === 'mono' ? MONO : undefined,
    fontWeight: '700',
    letterSpacing: box.letterSpacing,
    ...(box.textColor ? { color: color(box.textColor) ?? undefined } : {}),
    ...(box.enabled
      ? { backgroundColor: (box.backgroundColor ? color(box.backgroundColor) : null) ?? (framed ? 'rgba(127,127,127,0.22)' : undefined) }
      : {}),
  };
}

/** The strings of a surface's words with the code in them drawn as the box; anything else untouched. */
export function withCouponCode(children: ReactNode, scope: CouponScopeValue | null): ReactNode {
  if (!scope || typeof children !== 'string' || children.indexOf(scope.code) === -1) return children;
  const parts = children.split(scope.code);
  const out: ReactNode[] = [];
  parts.forEach((part, index) => {
    if (part) out.push(part);
    if (index === parts.length - 1) return;
    const copyable = scope.box.copy && Boolean(scope.copy) && scope.code !== COUPON_DOTS;
    out.push(
      h(
        Text,
        {
          key: `coupon-${index}`,
          selectable: true,
          style: codeStyle(scope.box),
          accessibilityLabel: scope.code,
          ...(copyable
            ? {
                accessibilityRole: 'button' as const,
                accessibilityHint: scope.box.copyLabel || shopperString('coupon.copy', scope.locale),
                onPress: () => {
                  void Promise.resolve(scope.copy?.(scope.code))
                    .then((ok) => {
                      if (ok === false) return;
                      AccessibilityInfo.announceForAccessibility(
                        scope.box.copiedLabel || shopperString('coupon.copied', scope.locale)
                      );
                    })
                    .catch(() => undefined);
                },
              }
            : {}),
        },
        ` ${scope.code} `
      )
    );
  });
  return out;
}

const BLOCK_FONT_SIZE = { small: 15, medium: 18, large: 24 } as const;

/**
 * The code as its OWN block — a game's result whose words did not say where the code goes. The same
 * settings the web draws (`couponBox`): the code itself is `withCouponCode`'s (font, spacing, colours, the
 * tinted ground, "Copy" as a tap), and the block adds what a sentence cannot hold: a real BORDER (dashed or
 * solid), the corner and the size. Drawn with the scope's own code, not a second framing of it.
 */
export function CouponCodeBlock({ scope, accent }: { scope: CouponScopeValue; accent: string }): ReactElement {
  const box = scope.box;
  const framed = box.enabled && (box.frame === 'dashed' || box.frame === 'solid');
  const block: ViewStyle = {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: box.radius ?? 8,
    ...(framed ? { borderWidth: 2, borderStyle: box.frame === 'solid' ? 'solid' : 'dashed', borderColor: (box.borderColor ? color(box.borderColor) : null) ?? accent } : {}),
  };
  return h(View, { style: block }, h(Text, { style: { fontSize: BLOCK_FONT_SIZE[box.size] } }, withCouponCode(scope.code, scope)));
}

function mapStrings(value: unknown, map: (text: string) => string): unknown {
  if (typeof value === 'string') return map(value);
  if (Array.isArray(value)) return value.map((entry) => mapStrings(entry, map));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) out[key] = mapStrings(entry, map);
    return out;
  }
  return value;
}

const needs = new WeakMap<object, boolean>();

/** Does this surface's drawn content say the code's stand-in? Cached per content object. */
export function surfaceSaysCouponStandIn(content: Record<string, unknown>): boolean {
  const known = needs.get(content);
  if (known !== undefined) return known;
  let says = false;
  try {
    says = JSON.stringify(content).indexOf(COUPON_SENTINEL_CODE) !== -1;
  } catch {
    says = false;
  }
  needs.set(content, says);
  return says;
}

function expiryText(iso: string | null | undefined, locale: string | undefined): string | null {
  if (!iso) return null;
  try {
    return new Intl.DateTimeFormat(locale || undefined, { dateStyle: 'medium' }).format(new Date(iso));
  } catch {
    return null;
  }
}

/**
 * The surface's content with the stand-in replaced: by the code (and the end date) once it is claimed,
 * by dots until then. A code whose pool has no end date cannot say "valid until …", nor can a pool with
 * no stock say "only … left": the caller drops the surface (`ok: false`) rather than print the stand-in.
 */
export function fillCouponContent(
  content: Record<string, unknown>,
  coupon: { code: string | null; expiresAt: string | null | undefined; remaining?: number | null } | null,
  locale: string | undefined
): { content: Record<string, unknown>; code: string; ok: boolean } {
  const code = coupon?.code ?? COUPON_DOTS;
  const standInDate = expiryText(COUPON_SENTINEL_EXPIRES_AT, locale);
  const realDate = coupon ? expiryText(coupon.expiresAt, locale) : standInDate ? '…' : null;
  const standInRemaining = couponRemainingText(COUPON_SENTINEL_REMAINING, locale);
  const realRemaining = coupon ? (typeof coupon.remaining === 'number' ? couponRemainingText(coupon.remaining, locale) : null) : '…';
  let ok = true;
  const filled = mapStrings(content, (text) => {
    let next = text.split(COUPON_SENTINEL_CODE).join(code);
    if (next.indexOf(standInRemaining) !== -1) {
      if (realRemaining) next = next.split(standInRemaining).join(realRemaining);
      else ok = false;
    }
    if (standInDate && next.indexOf(standInDate) !== -1) {
      if (realDate) next = next.split(standInDate).join(realDate);
      else ok = false;
    }
    return next;
  }) as Record<string, unknown>;
  return { content: filled, code, ok };
}

export { normalizeCouponBox };
