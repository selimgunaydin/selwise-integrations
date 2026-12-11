import { createElement as h, Fragment, useState, type ReactElement } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { pickId } from '../pick-ids.js';
import { interactionVersionOf } from '../../vendor/campaign-interaction.js';
import {
  NEWSLETTER_CONSENT_TEXT_FIELDS,
  newsletterConsentEvidence,
  newsletterFlag,
  newsletterOfferedChannels,
  type NewsletterPhoneChannel,
} from '../../vendor/newsletter-consent.js';
import {
  checkPhoneInput,
  maskPhoneInput,
  phoneCountryCodeOfLocale,
  phoneCountryLabel,
  phoneCountryOf,
  phoneCountryOfLocale,
  phoneExampleOf,
  phoneProblemStringKey,
  DEFAULT_PHONE_COUNTRY_CODE,
  PHONE_COUNTRIES,
  type PhoneProblem,
} from '../../vendor/phone-number.js';
import { shopperString } from '../../vendor/shopper-strings.js';
import { SelwiseText as Text } from '../host-hooks.js';
import { appLanguage, appString, type StringKey } from '../strings.js';
import { color, nativeStyle, px, textStyle } from '../styles.js';
import { SurfaceCard, SurfaceModal } from './card.js';
import { contentOf, stylesOf, type SurfaceRendererProps } from './types.js';


const DEFAULT_PRIVACY_TEXT = 'Aydınlatma metni';

/**
 * What each phone channel's tick says, and where the merchant's own wording for it is stored. The
 * default wording is ours only while the merchant wrote none; it is the one the web form shows.
 */
const PHONE_CHANNEL_CONSENT: Record<NewsletterPhoneChannel, { field: string; fallback: StringKey }> = {
  sms: { field: NEWSLETTER_CONSENT_TEXT_FIELDS.sms, fallback: 'newsletter.smsConsent' },
  whatsapp: { field: NEWSLETTER_CONSENT_TEXT_FIELDS.whatsapp, fallback: 'newsletter.whatsappConsent' },
};

/** The wording beside a channel's tick, as the shopper reads it. */
function channelConsentText(content: Record<string, unknown>, channel: NewsletterPhoneChannel, locale?: string | null): string {
  const spec = PHONE_CHANNEL_CONSENT[channel];
  return String(content[spec.field] || appString(spec.fallback, locale));
}

/** The number a signup carries, and the channels the shopper ticked it for. */
export interface NewsletterPhoneOptIn {
  phone: string;
  smsConsent?: true;
  whatsappConsent?: true;
}

/** The opt-in's evidence: the wording the form showed, and the version of that wording. */
export interface NewsletterConsent {
  text: string;
  version: string;
}

export interface NewsletterProps extends Omit<SurfaceRendererProps, 'onPress'> {
  /**
   * Sends the signup. Answers `{ success: false }` (or throws) for one that was
   * not accepted. `consent` is the wording the form showed next to the field,
   * exactly as shown, and its version — the signup's evidence.
   */
  onSubmit: (
    email: string,
    phone?: NewsletterPhoneOptIn,
    consent?: NewsletterConsent
  ) => Promise<{ success: boolean } | void>;
  /** Opens the privacy notice's link. */
  onOpenLink?: (url: string) => unknown;
  /** Drawn in a point of the screen (a card in the flow, no window, no trigger) instead of over it. */
  inSlot?: boolean;
  /** The viewer's language, for the sentences the merchant did not write. */
  locale?: string | null;
}

/**
 * The evidence for a signup: the wording of the lines the shopper TICKED, as they read them, and
 * its version. A line they saw and left empty, and the privacy-notice link, are not part of it —
 * the web form records exactly this too (`newsletterConsentEvidence`, one rule for both).
 * Undefined when nothing was ticked: an address alone carries no wording.
 */
export function newsletterConsent(
  content: Record<string, unknown>,
  ticked: readonly NewsletterPhoneChannel[],
  locale?: string | null
): NewsletterConsent | undefined {
  const text = newsletterConsentEvidence(
    newsletterOfferedChannels(content)
      .filter((channel) => ticked.includes(channel))
      .map((channel) => ({ text: channelConsentText(content, channel, locale) }))
  );
  return text ? { text, version: interactionVersionOf({ contentJson: { consentText: text } }) } : undefined;
}

/**
 * The newsletter form.
 *
 * State lives here rather than in the overlay: the overlay re-renders on every
 * navigation, and a half-typed email must survive that.
 *
 * Every sentence is the merchant's (`headline`, `emailPlaceholder`,
 * `successMessage`, and the button's three labels: idle, sending, done); a
 * stored sentence is never replaced by a default of ours, and an unset working or
 * finished label means "do not relabel" — the button keeps the merchant's own.
 */
export function Newsletter(props: NewsletterProps): ReactElement {
  const { surface, onSubmit, onDismiss, onOpenLink, inSlot, locale } = props;
  const styles = stylesOf(surface);
  const content = contentOf(surface);

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  // The picker's country: the merchant's, else the viewer's language's (Turkey when it names none).
  const countrySelector = newsletterOfferedChannels(content).length > 0 && newsletterFlag(content, 'phoneCountrySelector');
  const chosen = String(content['phoneDefaultCountry'] ?? 'auto');
  const [countryIso, setCountryIso] = useState(() => (chosen !== 'auto' ? phoneCountryOf(chosen) : phoneCountryOfLocale(locale)).iso);
  const [pickerOpen, setPickerOpen] = useState(false);
  const country = phoneCountryOf(countryIso);
  const [ticked, setTicked] = useState<Record<NewsletterPhoneChannel, boolean>>({ sms: false, whatsapp: false });
  const [phoneProblem, setPhoneProblem] = useState<PhoneProblem>('empty');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error' | 'badPhone' | 'badEmail'>('idle');

  // As on the web form: ONE phone field and a consent line PER channel (texts, WhatsApp), each off
  // unless the merchant turned its switch on. The tick is the consent, not the number, and a tick
  // for one channel is never a tick for the other.
  const offered = newsletterOfferedChannels(content);
  const collectPhone = offered.length > 0;
  const tickedChannels = offered.filter((channel) => ticked[channel]);
  // The privacy notice the address is collected under: a line under the form,
  // only with an http(s) or same-site link (the field is free text).
  const privacyUrl = String(content['privacyNoticeUrl'] || '').trim();
  const showPrivacy = /^(https?:\/\/|\/(?!\/))/i.test(privacyUrl);

  const inputStyle = [
    sheet.input,
    {
      backgroundColor: color(styles['inputBackgroundColor']) || '#ffffff',
      borderColor: color(styles['inputBorderColor']) || '#d9d9d9',
      color: color(styles['inputTextColor']) || '#1a1a1a',
    },
  ];

  const submit = async () => {
    if (state === 'sending') return;
    if (!email.includes('@')) {
      setState('badEmail');
      return;
    }
    // The ONE reading of a typed number (`checkPhoneInput`, the API's and the storefront's): a Turkish
    // shopper's `0555 000 11 22` is accepted and sent as +90, never refused for lacking a `+`.
    // The country is the viewer's language's when it names one, Turkey (the market) otherwise; the API,
    // which knows the account's country, has the last word.
    const verdict =
      tickedChannels.length > 0
        ? checkPhoneInput(phone, countrySelector ? country.dial : (phoneCountryCodeOfLocale(locale) ?? DEFAULT_PHONE_COUNTRY_CODE))
        : null;
    if (verdict && !verdict.ok) {
      setPhoneProblem(verdict.problem);
      setState('badPhone');
      return;
    }
    setState('sending');
    try {
      const result = await onSubmit(
        email,
        tickedChannels.length > 0
          ? {
              phone: verdict && verdict.ok ? verdict.e164 : phone.trim(),
              ...(tickedChannels.includes('sms') ? { smsConsent: true as const } : {}),
              ...(tickedChannels.includes('whatsapp') ? { whatsappConsent: true as const } : {}),
            }
          : undefined,
        newsletterConsent(content, tickedChannels, locale)
      );
      // The signup answers `{ success: false }` rather than throwing, so awaiting
      // it was never enough: a rejected signup said "Teşekkürler!".
      setState(result && result.success === false ? 'error' : 'done');
    } catch {
      setState('error');
    }
  };

  // What a finished signup says: the merchant's WhatsApp sentence when WhatsApp was ticked, their
  // general one, else ours (which names WhatsApp when it was ticked).
  const whatsappTicked = tickedChannels.includes('whatsapp');
  const successLine = String(
    (whatsappTicked && content['whatsappSuccessMessage']) ||
      content['successText'] ||
      (whatsappTicked ? appString('newsletter.successWhatsapp', locale) : 'Teşekkürler!')
  );
  const body =
    state === 'done'
      ? h(
          Text,
          { testID: pickId('text', 'successText'), style: [sheet.line, textStyle(styles, { defaultSize: 14 })] },
          successLine
        )
      : h(
          View,
          { style: sheet.formRow },
          h(TextInput, {
            testID: pickId('text', 'placeholder'),
            value: email,
            onChangeText: setEmail,
            placeholder: String(content['placeholder'] || appString('newsletter.emailPlaceholder', locale)),
            accessibilityLabel: appString('newsletter.emailPlaceholder', locale),
            placeholderTextColor: '#9ca3af',
            keyboardType: 'email-address',
            autoCapitalize: 'none',
            autoCorrect: false,
            editable: state !== 'sending',
            style: inputStyle,
          }),
          state === 'sending' ? h(ActivityIndicator, { style: sheet.spinner }) : null
        );
  // The consent ticks' look (`consentCheckboxSize` / `consentCheckboxColor` / `consentFontSize` /
  // `consentTextColor`): the tick is a glyph, sized from the box size the web draws (13px → 16).
  const consentLook = nativeStyle('consent', styles);
  const tickGlyphSize = Math.round((px(styles['consentCheckboxSize']) ?? 13) * 1.25);
  const tickColor = color(styles['consentCheckboxColor']) || color(styles['buttonColor']) || undefined;
  const consentTextStyle = {
    ...(typeof consentLook['fontSize'] === 'number' ? { fontSize: consentLook['fontSize'] } : { fontSize: 12 }),
    ...(typeof consentLook['color'] === 'string' ? { color: consentLook['color'] } : {}),
  };
  const noticeUrl = (raw: unknown) => {
    const url = String(raw || '').trim();
    return /^(https?:\/\/|\/(?!\/))/i.test(url) ? url : null;
  };
  const whatsappNoticeUrl = noticeUrl(content['whatsappPrivacyNoticeUrl']);
  // `after_tick`: the number box is not on the form until a tick asks for it.
  const phoneRevealed = String(content['phoneFieldReveal'] ?? 'always_visible') !== 'after_tick' || tickedChannels.length > 0;
  const onPhoneText = (text: string) => setPhone(countrySelector ? maskPhoneInput(text, country) : text);
  const phoneBox = phoneRevealed
    ? h(
        View,
        { style: sheet.phoneRow },
        countrySelector
          ? h(
              Pressable,
              {
                onPress: () => setPickerOpen(!pickerOpen),
                accessibilityRole: 'button',
                accessibilityLabel: appString('newsletter.countryLabel', locale),
                accessibilityState: { expanded: pickerOpen },
                style: [inputStyle, sheet.countryButton],
              },
              h(Text, { style: textStyle(styles, { defaultSize: 14 }) }, `${phoneCountryLabel(country)} ▾`)
            )
          : null,
        h(TextInput, {
          testID: pickId('text', 'phonePlaceholder'),
          value: phone,
          onChangeText: onPhoneText,
          placeholder: String(
            content['phonePlaceholder'] ||
              (countrySelector
                ? country.iso === 'TR'
                  ? '555 000 11 22'
                  : appString('newsletter.phoneNationalPlaceholder', locale)
                : appString('newsletter.phonePlaceholder', locale))
          ),
          accessibilityLabel: appString('newsletter.phoneLabel', locale),
          autoComplete: 'tel',
          textContentType: 'telephoneNumber',
          placeholderTextColor: '#9ca3af',
          keyboardType: 'phone-pad',
          editable: state !== 'sending',
          style: inputStyle,
        })
      )
    : null;
  const countryList =
    countrySelector && pickerOpen && phoneRevealed
      ? h(
          ScrollView,
          { style: sheet.countryList, nestedScrollEnabled: true },
          ...PHONE_COUNTRIES.map((entry) =>
            h(
              Pressable,
              {
                key: entry.iso,
                accessibilityRole: 'menuitem',
                onPress: () => {
                  setCountryIso(entry.iso);
                  setPhone(maskPhoneInput(phone, entry));
                  setPickerOpen(false);
                },
                style: sheet.countryRow,
              },
              h(Text, { style: textStyle(styles, { defaultSize: 14 }) }, phoneCountryLabel(entry))
            )
          )
        )
      : null;
  const tickRows = offered.flatMap((channel) => {
    const checked = ticked[channel];
    const row = h(
      Pressable,
      {
        key: channel,
        onPress: () => setTicked({ ...ticked, [channel]: !checked }),
        accessibilityRole: 'checkbox',
        testID: pickId('text', PHONE_CHANNEL_CONSENT[channel].field),
        accessibilityState: { checked },
        style: sheet.consentRow,
      },
      h(
        Text,
        { style: [sheet.line, textStyle(styles, { defaultSize: 16 }), { fontSize: tickGlyphSize }, tickColor ? { color: tickColor } : null] },
        checked ? '☑' : '☐'
      ),
      h(Text, { style: [sheet.consentText, textStyle(styles, { defaultSize: 12 }), consentTextStyle] }, channelConsentText(content, channel, locale))
    );
    if (channel === 'whatsapp' && whatsappNoticeUrl) {
      return [
        row,
        h(
          Pressable,
          {
            key: 'whatsapp-notice',
            onPress: () => (typeof onOpenLink === 'function' ? onOpenLink(whatsappNoticeUrl) : null),
            accessibilityRole: 'link',
            testID: pickId('text', 'whatsappPrivacyNoticeText'),
          },
          h(
            Text,
            { style: [sheet.privacy, sheet.consentNotice, textStyle(styles, { defaultSize: 11 })] },
            String(content['whatsappPrivacyNoticeText'] || DEFAULT_PRIVACY_TEXT)
          )
        ),
      ];
    }
    return [row];
  });
  // The ticks come after the number by default; `above_phone` puts the agreement before the box.
  const above = String(content['consentPlacement'] ?? 'below_phone') === 'above_phone';
  const phoneField =
    collectPhone && state !== 'done'
      ? h(
          View,
          { style: sheet.consentBlock },
          ...(above ? [...tickRows, phoneBox, countryList] : [phoneBox, countryList, ...tickRows])
        )
      : null;
  const privacyLine =
    showPrivacy && state !== 'done'
      ? h(
          Pressable,
          { onPress: () => (typeof onOpenLink === 'function' ? onOpenLink(privacyUrl) : null), accessibilityRole: 'link', testID: pickId('text', 'privacyNoticeText') },
          h(
            Text,
            { style: [sheet.privacy, textStyle(styles, { defaultSize: 11 })] },
            String(content['privacyNoticeText'] || DEFAULT_PRIVACY_TEXT)
          )
        )
      : null;
  // The merchant's own error sentence when they wrote one, else a plain default.
  // Shown under the form, which stays editable so the visitor can try again.
  // A wrong NUMBER or e-mail is said as what it is: the merchant's one generic "could not subscribe"
  // sentence stays for a signup the server did not accept, and never replaces this (WA-03).
  const errorText =
    state === 'error'
      ? String(content['errorMessage'] || 'Kaydınız alınamadı. Lütfen tekrar deneyin.')
      : state === 'badPhone'
        ? String(
            content['invalidPhoneMessage'] ||
              shopperString(phoneProblemStringKey(phoneProblem), appLanguage(locale), {
                example: phoneExampleOf(countrySelector ? country : phoneCountryOfLocale(locale)),
              }),
          )
        : state === 'badEmail'
          ? appString('newsletter.emailInvalid', locale)
          : null;
  const errorLine = errorText
    ? h(Text, { style: [sheet.line, textStyle(styles, { defaultSize: 13 }), { color: '#b91c1c' }] }, errorText)
    : null;

  // The button's three labels: the merchant's own for each state, and their
  // plain label wherever they wrote none ("do not relabel").
  const plain = String(content['buttonText'] || '').trim() || appString('newsletter.subscribe', locale);
  const working = String(content['submittingButtonText'] ?? '').trim() || plain;
  const finished = String(content['successButtonText'] ?? '').trim() || plain;
  const label = state === 'sending' ? working : state === 'done' ? finished : plain;

  const card = {
    surface,
    onDismiss,
    onPress: state === 'done' ? onDismiss : submit,
    buttonLabel: label,
    buttonDisabled: state === 'sending',
    titleKeys: { sizeKey: 'headlineFontSize', weightKey: 'headlineFontWeight' },
  };
  const form = h(Fragment, null, body, phoneField, privacyLine, errorLine);

  // A newsletter in a point is a card in the screen's flow; otherwise a window,
  // which a stray tap on its scrim must not close (the web's card has no scrim).
  return inSlot
    ? h(SurfaceCard, card, form)
    : h(SurfaceModal, { ...card, dismissOnBackdrop: false }, form);
}

const sheet = StyleSheet.create({
  line: {},
  consentBlock: { width: '100%', gap: 8 },
  consentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  consentText: { flex: 1 },
  consentNotice: { marginLeft: 24 },
  phoneRow: { flexDirection: 'row', gap: 8, width: '100%' },
  countryButton: { flex: 0, justifyContent: 'center' },
  countryList: { maxHeight: 160, width: '100%' },
  countryRow: { paddingVertical: 8, paddingHorizontal: 4 },
  privacy: { textDecorationLine: 'underline', opacity: 0.8 },
  formRow: { flexDirection: 'row', alignItems: 'center', gap: 8, width: '100%' },
  input: { flex: 1, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  spinner: { marginLeft: 4 },
});
