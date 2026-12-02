/**
 * What the merchant set for "Find my size", as the app draws it.
 *
 * The same fields the storefront paints (`SIZE_ADVISOR_FIELDS`, one list), read from `/config`'s
 * `sizeAdvisor` block (`client.getSizeAdvisorSettings()`) and translated to React Native styles: a colour
 * is a literal or a brand token, resolved against the brand theme (`color`); a number is points; the shadow
 * is the same scale; the overlay is one colour at one opacity; the phone's layer is the app's (an app is
 * always a phone). What an app cannot honour (`dialog.width`: the screen is as wide as the phone) is
 * hidden in the dashboard (`channel-fields`) and absent here. A field left unset is the app's own default,
 * which matches the storefront's.
 */
import type { TextStyle, ViewStyle } from 'react-native';
import {
  resolveSizeAdvisorLook,
  type ConfigSizeAdvisor,
} from '../vendor/size-advisor.js';
import { color, fontWeight, shadow } from './styles.js';

export interface AppSizeAdvisorLook {
  button: {
    kind: 'outline' | 'solid' | 'link';
    fullWidth: boolean;
    icon: boolean;
    container: ViewStyle;
    text: TextStyle;
  };
  dialog: {
    scrim: ViewStyle;
    card: ViewStyle;
    text: TextStyle;
    muted: TextStyle;
    input: ViewStyle & TextStyle;
    chipOn: ViewStyle;
    chipTextOn: TextStyle;
    primary: ViewStyle;
    primaryText: TextStyle;
    /** The RN `Modal` transition for the merchant's animation. */
    animationType: 'none' | 'fade' | 'slide';
    /** A bottom sheet on a phone (the app is always one). */
    sheet: boolean;
  };
}

const DEFAULT_BRAND = 'var(--selwise-brand, #111111)';
const DEFAULT_BRAND_TEXT = 'var(--selwise-brand-text, #ffffff)';
const DEFAULT_SURFACE = 'var(--selwise-surface, #ffffff)';
const DEFAULT_TEXT = 'var(--selwise-text, #111111)';

function pick(value: string | number | boolean | undefined, fallbackCss: string): string {
  return color(typeof value === 'string' ? value : fallbackCss) ?? color(fallbackCss) ?? '#111111';
}

function rgba(hex: string | undefined, opacity: number): string {
  const text = (hex ?? '').replace('#', '');
  const full = text.length === 3 ? text.split('').map((c) => c + c).join('') : text;
  const n = /^[0-9a-f]{6}/i.test(full) ? Number.parseInt(full.slice(0, 6), 16) : 0;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${opacity})`;
}

export function appSizeAdvisorLook(settings: ConfigSizeAdvisor): AppSizeAdvisorLook {
  const look = resolveSizeAdvisorLook(settings, 'mobile');
  const b = look.button;
  const d = look.dialog;

  const kind = (b.kind === 'solid' || b.kind === 'link' ? b.kind : 'outline') as 'outline' | 'solid' | 'link';
  const solid = kind === 'solid';
  const text = pick(b.textColor, solid ? DEFAULT_BRAND_TEXT : DEFAULT_TEXT);
  const fill = typeof b.backgroundColor === 'string' ? pick(b.backgroundColor, DEFAULT_BRAND) : solid ? pick(undefined, DEFAULT_BRAND) : 'transparent';
  const border = pick(b.borderColor, solid ? DEFAULT_BRAND : DEFAULT_TEXT);
  const borderWidth = typeof b.borderWidth === 'number' ? b.borderWidth : kind === 'link' ? 0 : 1;
  const weight = typeof b.fontWeight === 'string' ? fontWeight(b.fontWeight) : null;

  const accent = pick(d.accentColor, DEFAULT_BRAND);
  const accentText = pick(d.accentTextColor, DEFAULT_BRAND_TEXT);
  const surface = pick(d.backgroundColor, DEFAULT_SURFACE);
  const ink = pick(d.textColor, DEFAULT_TEXT);
  const radius = typeof d.radius === 'number' ? d.radius : 10;
  const overlayOpacity = typeof d.overlayOpacity === 'number' ? d.overlayOpacity / 100 : 0.45;
  const overlayHex = typeof d.overlayColor === 'string' && d.overlayColor.startsWith('#') ? d.overlayColor : undefined;
  const sheet = d.mobilePresentation === 'sheet';
  const animation = d.animation === 'none' ? 'none' : d.animation === 'slide' || d.animation === 'scale' ? 'slide' : 'fade';

  return {
    button: {
      kind,
      fullWidth: b.fullWidth === true,
      icon: b.icon === 'ruler',
      container: {
        alignSelf: b.fullWidth === true ? 'stretch' : 'flex-start',
        alignItems: 'center',
        backgroundColor: fill,
        borderColor: kind === 'link' && typeof b.borderColor !== 'string' ? 'transparent' : border,
        borderWidth,
        borderRadius: typeof b.radius === 'number' ? b.radius : 6,
        paddingVertical: typeof b.paddingY === 'number' ? b.paddingY : 8,
        paddingHorizontal: typeof b.paddingX === 'number' ? b.paddingX : kind === 'link' ? 0 : 12,
      },
      text: {
        color: text,
        fontSize: typeof b.fontSize === 'number' ? b.fontSize : 14,
        ...(weight ? { fontWeight: weight } : {}),
        ...(kind === 'link' ? { textDecorationLine: 'underline' } : {}),
      },
    },
    dialog: {
      scrim: {
        backgroundColor: rgba(overlayHex, overlayOpacity),
        justifyContent: sheet ? 'flex-end' : 'center',
        padding: sheet ? 0 : 16,
      },
      card: {
        backgroundColor: surface,
        borderRadius: radius,
        ...(sheet ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 } : {}),
        ...(typeof d.shadow === 'string' && d.shadow !== 'none' ? (shadow(d.shadow) ?? {}) : {}),
      },
      text: { color: ink },
      muted: { color: ink, opacity: 0.75 },
      input: { color: ink, borderColor: rgba(undefined, 0.35) },
      chipOn: { backgroundColor: accent, borderColor: accent },
      chipTextOn: { color: accentText },
      primary: { backgroundColor: accent },
      primaryText: { color: accentText },
      animationType: animation,
      sheet,
    },
  };
}
