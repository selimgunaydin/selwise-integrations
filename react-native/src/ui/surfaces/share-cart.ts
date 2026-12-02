import { createElement as h, useState, type ReactElement } from 'react';
import { Animated, Pressable, View, type TextStyle, type ViewStyle } from 'react-native';
import { SelwiseText as Text } from '../host-hooks.js';
import { pickId } from '../pick-ids.js';
import { color, nativeStyle, nativeValues, radiusStyle } from '../styles.js';
import { shopperString } from '../../vendor/shopper-strings.js';
import { shareCartChannelButtons, type ShareCartChannelButton } from '../../vendor/share-cart.js';
import { base, usePulse } from './parts.js';
import { contentOf, stylesOf, type SurfaceRendererProps } from './types.js';

/**
 * What one press of the share-basket button came to — `Selwise.shareCart` and the app's own share
 * sheet, as the surface needs to say it. `shared` is the link handed over; `cancelled` the sheet
 * dismissed (nothing was shared, nothing is said); every other word is a reason nothing was.
 */
export type ShareCartPress = 'shared' | 'cancelled' | 'empty' | 'unavailable' | 'failed' | 'rateLimited' | 'tooMany';

export interface ShareCartProps extends Omit<SurfaceRendererProps, 'onPress'> {
  /** One press, answered, by the way the merchant chose (the share sheet, WhatsApp, e-mail). Never throws. */
  onShare: (via: 'auto' | Exclude<ShareCartChannelButton, 'copy'>) => Promise<ShareCartPress>;
  locale?: string | null;
}

const WORDS: Record<Exclude<ShareCartPress, 'shared' | 'cancelled'>, string> = {
  empty: 'sharedCart.empty',
  unavailable: 'sharedCart.shareFailed',
  failed: 'sharedCart.shareFailed',
  rateLimited: 'sharedCart.rateLimited',
  tooMany: 'sharedCart.tooMany',
};

/**
 * The share-basket button in a screen's point (`@selwise/widget-contract/share-cart`): one button
 * and a help line, drawn from the campaign's own look (`buttonColor`, `buttonVariant`, its border,
 * padding, height, type, shadow, pressed colour and pulse; the help line's size, weight and place)
 * and words, in the words of the shopper's language when the merchant left the button empty.
 *
 * It asks `onShare` and says what stopped a press that found nothing to share, right under the
 * button, as the storefront's button does on its own face (the merchant's `emptyText` / `failedText`
 * first). A share is not a click: nothing here is reported as one. The web-only controls (a hover
 * colour is the pressed colour here; an icon, a font, a fixed bar have no counterpart) are
 * `hidden` for an app channel in `channel-fields`/`app-style`.
 */
export function ShareCart(props: ShareCartProps): ReactElement | null {
  const { surface, onShare, locale } = props;
  const content = contentOf(surface);
  const styles = stylesOf(surface);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);

  const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
  const label = text(content['buttonText']) || shopperString('sharedCart.button', locale);
  const help = text(content['text']);
  const channels = shareCartChannelButtons(content).filter((via): via is Exclude<ShareCartChannelButton, 'copy'> => via !== 'copy');

  const surfaceStyle = nativeStyle('button', styles);
  const labelStyle = nativeStyle('buttonLabel', styles);
  const helpStyle = nativeStyle('help', styles);
  const stretch = nativeValues('button', styles)['stretch'] === true;
  const variant = surfaceStyle['variant'] === 'outline' || surfaceStyle['variant'] === 'ghost' ? surfaceStyle['variant'] : 'solid';
  const fill = typeof surfaceStyle['backgroundColor'] === 'string' ? surfaceStyle['backgroundColor'] : '#111827';
  const ink = typeof labelStyle['color'] === 'string' ? labelStyle['color'] : '#ffffff';
  const lineWidth = typeof surfaceStyle['borderWidth'] === 'number' ? surfaceStyle['borderWidth'] : 0;
  const line = typeof surfaceStyle['borderColor'] === 'string' ? surfaceStyle['borderColor'] : fill;
  // The web's `borderRadius` is the corner of THIS button (the container role is the whole surface, which has none).
  const corner = radiusStyle(styles['borderRadius']) ?? { borderRadius: 8 };
  const pressedColor = typeof surfaceStyle['pressedColor'] === 'string' ? surfaceStyle['pressedColor'] : null;
  const pulse = usePulse(surfaceStyle['attention'] === 'pulse');

  const paint = (pressed: boolean): ViewStyle => {
    const own: Record<string, unknown> = {
      alignSelf: stretch ? 'stretch' : 'flex-start',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: typeof surfaceStyle['paddingVertical'] === 'number' ? surfaceStyle['paddingVertical'] : 10,
      paddingHorizontal: typeof surfaceStyle['paddingHorizontal'] === 'number' ? surfaceStyle['paddingHorizontal'] : 20,
      ...(typeof surfaceStyle['minHeight'] === 'number' ? { minHeight: surfaceStyle['minHeight'] } : {}),
      ...(corner as ViewStyle),
      borderWidth: variant === 'outline' ? Math.max(1, lineWidth) : lineWidth,
      borderColor: line,
      backgroundColor: variant === 'solid' ? fill : 'transparent',
      ...shadowOf(surfaceStyle),
    };
    if (pressed) {
      if (pressedColor) own.backgroundColor = pressedColor;
      else own.opacity = 0.85;
    }
    return own as ViewStyle;
  };
  const labelText: TextStyle = {
    color: variant === 'solid' ? ink : fill,
    fontSize: typeof labelStyle['fontSize'] === 'number' ? labelStyle['fontSize'] : 14,
    fontWeight: (typeof labelStyle['fontWeight'] === 'string' ? labelStyle['fontWeight'] : '500') as TextStyle['fontWeight'],
    ...(typeof labelStyle['textTransform'] === 'string' ? { textTransform: labelStyle['textTransform'] as TextStyle['textTransform'] } : {}),
    ...(typeof labelStyle['letterSpacing'] === 'number' ? { letterSpacing: labelStyle['letterSpacing'] } : {}),
  };
  const small: TextStyle = {
    color: color(styles['textColor']) ?? '#6b7280',
    fontSize: typeof helpStyle['fontSize'] === 'number' ? helpStyle['fontSize'] : 13,
    ...(typeof helpStyle['fontWeight'] === 'string' ? { fontWeight: helpStyle['fontWeight'] as TextStyle['fontWeight'] } : {}),
    ...(styles['contentAlignment'] === 'center' || styles['contentAlignment'] === 'right' || styles['contentAlignment'] === 'left'
      ? { textAlign: styles['contentAlignment'] as TextStyle['textAlign'] }
      : {}),
  };

  const press = async (via: 'auto' | Exclude<ShareCartChannelButton, 'copy'>) => {
    if (busy) return;
    setBusy(true);
    setAnswer(null);
    try {
      const outcome = await onShare(via);
      if (outcome === 'shared' || outcome === 'cancelled') return;
      const own = outcome === 'empty' ? text(content['emptyText']) : outcome === 'failed' || outcome === 'unavailable' ? text(content['failedText']) : '';
      setAnswer(own || shopperString(WORDS[outcome] as Parameters<typeof shopperString>[0], locale, outcome === 'tooMany' ? { lines: 30, quantity: 99 } : undefined));
    } finally {
      setBusy(false);
    }
  };

  const helpLine = help ? h(Text, { key: 'help', style: small, testID: pickId('text', 'text') }, help) : null;
  const button = h(
    Animated.View,
    { key: 'button', style: [{ alignSelf: stretch ? 'stretch' : 'flex-start' } as ViewStyle, pulse] },
    h(
      Pressable,
      {
        onPress: () => void press('auto'),
        disabled: busy,
        accessibilityRole: 'button',
        accessibilityState: { busy },
        testID: pickId('button', 'buttonText'),
        style: ({ pressed }: { pressed: boolean }) => [paint(pressed), busy ? base.disabled : null],
      },
      h(Text, { style: labelText, numberOfLines: 1 }, label)
    )
  );
  const channelRow =
    channels.length > 0
      ? h(
          View,
          { key: 'channels', style: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } },
          ...channels.map((via) =>
            h(
              Pressable,
              {
                key: via,
                onPress: () => void press(via),
                disabled: busy,
                accessibilityRole: 'button',
                style: [{ borderWidth: 1, borderColor: fill, paddingVertical: 6, paddingHorizontal: 12, ...(corner as ViewStyle) } as ViewStyle, busy ? base.disabled : null],
              },
              h(Text, { style: { color: fill, fontSize: 13 } }, shopperString(via === 'whatsapp' ? 'sharedCart.shareWhatsApp' : via === 'sms' ? 'sharedCart.shareSms' : via === 'telegram' ? 'sharedCart.shareTelegram' : 'sharedCart.shareEmail', locale))
            )
          )
        )
      : null;

  const above = helpStyle['position'] === 'above';
  return h(
    View,
    { style: { alignSelf: 'stretch', gap: 6 } },
    above ? helpLine : null,
    button,
    channelRow,
    above ? null : helpLine,
    answer ? h(Text, { key: 'answer', style: small, accessibilityLiveRegion: 'polite' }, answer) : null
  );
}

/** The shadow properties the table wrote for the button, passed through as they are. */
function shadowOf(surface: Record<string, unknown>): ViewStyle {
  const out: Record<string, unknown> = {};
  for (const key of ['shadowColor', 'shadowOffset', 'shadowOpacity', 'shadowRadius', 'elevation']) {
    if (surface[key] !== undefined) out[key] = surface[key];
  }
  return out as ViewStyle;
}
