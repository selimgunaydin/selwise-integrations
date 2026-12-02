// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/share-cart.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * The share-basket campaign type: ONE button that turns the shopper's basket into a link.
 *
 * Dependency-free and a subpath of its own: the widget's renderer, the API's
 * delivery rule and the app's slot all ask the same two questions — does this
 * campaign's content mean to draw, and what does the button say.
 */

/** The campaign type's stored name (`WidgetType`). */
export const SHARE_CART_TYPE = 'share_cart';

/** What `buttonText` says when the merchant left it empty is `sharedCart.button` in the shopper dictionary. */
export interface ShareCartContent {
  buttonText?: unknown;
  text?: unknown;
}

/**
 * The page types a share button is offered on by default: the basket page, where
 * there is a basket to share. A merchant may widen it (page targeting is the
 * campaign's own); this is only what a new campaign starts with.
 */
export const SHARE_CART_DEFAULT_PAGE_TYPES = ['cart'] as const;

/* ---- what the merchant writes and chooses ----------------------------------------------------- */

/** How long a link the button makes works: the merchant's choice (days), 30 unless they chose. */
export const SHARE_CART_EXPIRY_DAYS = [7, 14, 30, 60, 90] as const;
export const SHARE_CART_DEFAULT_EXPIRY_DAYS = 30;

/**
 * The days a campaign's `expiryDays` names. The select stores a string (`'14'`); anything that is
 * not one of the offered numbers is the default, so a stale or hand-written value never makes a
 * link that lives for ever.
 */
export function shareCartExpiryDays(content: unknown): number {
  const raw = content && typeof content === 'object' ? (content as Record<string, unknown>).expiryDays : undefined;
  const days = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw.trim()) : Number.NaN;
  return (SHARE_CART_EXPIRY_DAYS as readonly number[]).includes(days) ? days : SHARE_CART_DEFAULT_EXPIRY_DAYS;
}

/** Whether a share button's secondary action is switched on (`showCopyButton`, `showWhatsAppButton`, `showEmailButton`). */
export const SHARE_CART_CHANNEL_BUTTONS = ['copy', 'whatsapp', 'email', 'sms', 'telegram'] as const;
export type ShareCartChannelButton = (typeof SHARE_CART_CHANNEL_BUTTONS)[number];

const CHANNEL_BUTTON_FIELD: Record<ShareCartChannelButton, string> = {
  copy: 'showCopyButton',
  whatsapp: 'showWhatsAppButton',
  email: 'showEmailButton',
  sms: 'showSmsButton',
  telegram: 'showTelegramButton',
};

export function shareCartChannelButtons(content: unknown): ShareCartChannelButton[] {
  const source = content && typeof content === 'object' ? (content as Record<string, unknown>) : {};
  return SHARE_CART_CHANNEL_BUTTONS.filter((button) => source[CHANNEL_BUTTON_FIELD[button]] === true || source[CHANNEL_BUTTON_FIELD[button]] === 'true');
}

/**
 * The basket page of the platforms whose route the repository has seen (Shopify's `/cart`, IdeaSoft's
 * `/sepet` — `ideaSoftRoutePageType`; Akinon Project Zero's `/baskets/basket/`). The recipient's
 * "go to basket" button goes there unless the merchant wrote an address of their own.
 */
const CART_PAGE_PATHS: Readonly<Record<string, string>> = {
  shopify: '/cart',
  ideasoft: '/sepet',
  akinon: '/baskets/basket/',
};

/** The seconds a recipient's result card stays when every line went in; `0` is "until closed". */
export const SHARE_CART_AUTO_CLOSE_SECONDS = [0, 10, 20, 30] as const;
export const SHARE_CART_DEFAULT_AUTO_CLOSE_SECONDS = 20;

export interface ShareCartReceiver {
  /** The card's heading: the merchant's `receiverTitle`, else `null` (the dictionary's). */
  title: string | null;
  /** The "go to basket" button, or `null` when it is switched off or the platform's basket page is unknown. */
  cta: { text: string | null; url: string } | null;
  /** Seconds before an all-added card goes away by itself; 0 never. A card with a problem on it always stays. */
  autoCloseSeconds: number;
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

/** A same-site or https address only: the card's button is a link a merchant typed. */
function safeCtaUrl(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw;
  return /^https:\/\//i.test(raw) ? raw : null;
}

/**
 * What the RECIPIENT's result card says and does for a campaign's settings — the one reader the
 * widget's card and the dashboard's preview share. The card is the storefront's own and never the
 * campaign's draw, so it has no styles of its own: the brand's tokens paint it.
 */
export function shareCartReceiverOf(content: unknown, platform: unknown): ShareCartReceiver {
  const source = content && typeof content === 'object' ? (content as Record<string, unknown>) : {};
  const wanted = source.receiverShowCta !== false && source.receiverShowCta !== 'false';
  const platformKey = typeof platform === 'string' ? platform.trim().toLowerCase() : '';
  const url = safeCtaUrl(source.receiverCtaUrl) ?? CART_PAGE_PATHS[platformKey] ?? null;
  const rawClose = source.receiverAutoClose;
  const seconds = typeof rawClose === 'number' ? rawClose : typeof rawClose === 'string' ? Number(rawClose.trim()) : Number.NaN;
  return {
    title: text(source.receiverTitle),
    cta: wanted && url ? { text: text(source.receiverCtaText), url } : null,
    autoCloseSeconds: (SHARE_CART_AUTO_CLOSE_SECONDS as readonly number[]).includes(seconds) ? seconds : SHARE_CART_DEFAULT_AUTO_CLOSE_SECONDS,
  };
}

/** Where the merchant's `shareText` may place the link itself: "Sepetim burada: {link}". */
export const SHARE_CART_LINK_TOKEN = '{link}';

/**
 * What a share carries as ONE text: the merchant's message with the link put in. The link goes where `{link}` says, else on a line
 * of its own after the message — never appended with a space, which is what a share sheet does when it is handed a `text` and a `url`
 * separately (Android joins them with a blank, some targets then read the blank as part of the address and the recipient's link
 * stops naming the basket). No message: the link alone.
 */
export function shareCartMessage(message: string, link: string): string {
  const text = message.trim();
  if (!text) return link;
  return text.includes(SHARE_CART_LINK_TOKEN) ? text.split(SHARE_CART_LINK_TOKEN).join(link) : `${text}\n${link}`;
}

/** A link's message for a channel button (`https://wa.me/?text=…`, `mailto:`): `shareCartMessage`. */
export function shareCartChannelUrl(button: Exclude<ShareCartChannelButton, 'copy'>, message: string, link: string, subject: string): string {
  const body = shareCartMessage(message, link);
  if (button === 'whatsapp') return `https://wa.me/?text=${encodeURIComponent(body)}`;
  // `sms:?&body=` is the form both iOS and Android's messaging apps open with the text filled in.
  if (button === 'sms') return `sms:?&body=${encodeURIComponent(body)}`;
  // Telegram takes the link and the words apart: the words are the message without the `{link}` slot.
  if (button === 'telegram') return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(message.replace(SHARE_CART_LINK_TOKEN, '').trim())}`;
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
