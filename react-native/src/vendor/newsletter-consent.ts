// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/widget-contract/src/newsletter-consent.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/widget-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * Which contact channels a newsletter form asks for, and what its consent
 * wording must say.
 *
 * The form always asks for an e-mail address. A merchant can add a PHONE field
 * and, beside it, one consent tick per channel the number may be used for:
 * texts (`collectPhone`) and WhatsApp (`collectWhatsApp`). The number is one
 * input and up to two PERMISSIONS — the API keeps a row per channel
 * (`channels: ['email', 'sms', 'whatsapp']`), so a shopper who ticks only one
 * is reachable on that channel only.
 *
 * The widget, the app SDK and the API read the same answers from here: which
 * ticks to draw, which channels a submit names, and whether a WhatsApp wording
 * is one a permission can rest on.
 *
 * Imports nothing: the React Native SDK vendors this file.
 */

/** The phone-like channels a newsletter form can ask a permission for. */
export type NewsletterPhoneChannel = 'sms' | 'whatsapp';

/** The content key that switches each channel's tick (and the phone field) on. */
export const NEWSLETTER_PHONE_CHANNEL_FLAGS: Readonly<Record<NewsletterPhoneChannel, string>> = {
  sms: 'collectPhone',
  whatsapp: 'collectWhatsApp',
};

/** A stored switch: a boolean, or its text spelling (an older save, a hand-written payload). */
export function newsletterFlag(content: Readonly<Record<string, unknown>> | null | undefined, key: string): boolean {
  const value = content?.[key];
  return value === true || value === 'true';
}

/**
 * The channels this form offers a tick for, in the order they are drawn.
 * Empty means the form is e-mail only: no phone field, no tick. Default OFF —
 * a form saved before a channel existed has no such key and must draw exactly
 * what it drew.
 */
export function newsletterOfferedChannels(
  content: Readonly<Record<string, unknown>> | null | undefined,
): NewsletterPhoneChannel[] {
  const offered: NewsletterPhoneChannel[] = [];
  if (newsletterFlag(content, NEWSLETTER_PHONE_CHANNEL_FLAGS.sms)) offered.push('sms');
  if (newsletterFlag(content, NEWSLETTER_PHONE_CHANNEL_FLAGS.whatsapp)) offered.push('whatsapp');
  return offered;
}

/**
 * The `channels` a submit names: e-mail always, plus each channel the shopper
 * ticked. A tick is the consent — a number typed with every box left empty
 * opts into nothing — so the caller passes only what was TICKED (and offered).
 */
export function newsletterSubmitChannels(
  ticked: readonly NewsletterPhoneChannel[],
): Array<'email' | NewsletterPhoneChannel> {
  const channels: Array<'email' | NewsletterPhoneChannel> = ['email'];
  if (ticked.includes('sms')) channels.push('sms');
  if (ticked.includes('whatsapp')) channels.push('whatsapp');
  return channels;
}

/** The API's bound on the wording a signup records (a longer value is a 400 that would lose the signup). */
export const NEWSLETTER_CONSENT_TEXT_MAX = 1000;

/**
 * The wording a signup records as the evidence of its opt-in.
 *
 * Only the lines the shopper TICKED, exactly as they read them, one per line: a line they saw
 * and left empty is not something they agreed to, and a privacy-notice link is a notice, not a
 * permission. The widget and the app SDK both call this, so the same form records the same
 * evidence on a storefront and in an app. `undefined` when nothing was ticked — an e-mail
 * address alone carries no wording (the submit itself is its consent) and the caller sends none.
 */
export function newsletterConsentEvidence(ticked: ReadonlyArray<{ text: string }>): string | undefined {
  const text = ticked
    .map((line) => line.text)
    .filter((line) => line.trim() !== '')
    .join('\n')
    .slice(0, NEWSLETTER_CONSENT_TEXT_MAX);
  return text.trim() === '' ? undefined : text;
}

/** A consent wording that names the channel it speaks for. */
const WHATSAPP_NAME = /whats\s?app/i;

export type NewsletterContentProblem = 'whatsapp_consent_unnamed';

/** Every non-empty string a stored text holds: a plain string, or each language of a `$i18n` map. */
function textsOf(value: unknown): string[] {
  if (typeof value === 'string') return value.trim() ? [value] : [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  const map = (value as Record<string, unknown>)['$i18n'];
  if (!map || typeof map !== 'object' || Array.isArray(map)) return [];
  return Object.values(map as Record<string, unknown>).filter(
    (text): text is string => typeof text === 'string' && text.trim() !== '',
  );
}

/**
 * What would make a newsletter form's WhatsApp tick worthless as a permission.
 *
 * A WhatsApp marketing message needs the shopper's EXPLICIT agreement to
 * WhatsApp messages, and the wording is the evidence: a merchant who rewrites
 * it to "I agree to receive messages" has a tick that does not say which
 * channel it opened. So when the WhatsApp tick is on and the merchant wrote
 * their own wording, every language of it must name WhatsApp. An empty wording
 * is fine — the platform's default names it and carries the opt-out.
 *
 * The same answer refuses the save in the API and tells the merchant why in the
 * builder.
 */
export function newsletterContentProblem(
  content: Readonly<Record<string, unknown>> | null | undefined,
): NewsletterContentProblem | null {
  if (!newsletterFlag(content, NEWSLETTER_PHONE_CHANNEL_FLAGS.whatsapp)) return null;
  const texts = textsOf(content?.['whatsappConsentText']);
  return texts.every((text) => WHATSAPP_NAME.test(text)) ? null : 'whatsapp_consent_unnamed';
}

/** The content field each phone channel's own consent wording is stored in (a plain string, or a `$i18n` map). */
export const NEWSLETTER_CONSENT_TEXT_FIELDS: Readonly<Record<NewsletterPhoneChannel, string>> = {
  sms: 'smsConsentText',
  whatsapp: 'whatsappConsentText',
};

/**
 * Every wording the merchant wrote for a channel's tick, one per language (a plain string is the
 * default language's). Empty means they wrote none and the platform's own wording stands. The API
 * reads THIS to decide what a signup may claim the shopper agreed to, and keeps it — never the
 * request's text — as the evidence of that channel's permission: the request's own text is a claim,
 * the form's content is the record.
 */
export function newsletterConsentWordings(
  content: Readonly<Record<string, unknown>> | null | undefined,
  channel: NewsletterPhoneChannel,
): string[] {
  return textsOf(content?.[NEWSLETTER_CONSENT_TEXT_FIELDS[channel]]);
}

/** A wording as the form drew it and a request repeats it: whitespace runs are one space, ends trimmed. */
export function newsletterWordingKey(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}
