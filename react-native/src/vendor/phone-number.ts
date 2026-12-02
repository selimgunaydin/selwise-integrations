// GENERATED FILE — DO NOT EDIT.
//
// Vendored from packages/locale-contract/src/phone-number.ts by
// scripts/sync-vendored-page-targeting.js. Edit the source, then run:
//
//   node scripts/sync-vendored-page-targeting.js
//
// It is copied rather than imported because @selwise/locale-contract is private
// and this SDK is published: a dependency on it would not resolve for anyone
// who installs @selwise/react-native from npm.

/**
 * A phone number as a shopper types it, and as every other surface keeps it.
 *
 * ONE reading, for the storefront form, the app SDK, the API's contact store
 * (`normalizeContactValue`), the order ingest's `customerPhone` and the
 * dashboard: a Turkish shopper writes `0555 000 11 22`, `555 000 11 22`,
 * `+90 555 000 11 22` or `0090-555-000-11-22` and means the same number. Before
 * this file the form accepted only the last spelling and the order ingest
 * dropped the first two without a word, so the shipping notice of a Turkish
 * store's order never left (WA-03, WA-04).
 *
 * The output is E.164's SPELLING (`+` and digits) — whether it is a number at all
 * is `isValidContactValue`'s question, not this file's. A number with no country
 * code and no country to assume is returned as bare digits, which E.164
 * validation refuses: the shopper is asked again rather than enrolled under a
 * guess.
 *
 * Imports nothing: the React Native SDK vendors this file.
 */

/** The country every account without a clearer one assumes: the product is sold in Turkey. */
export const DEFAULT_PHONE_COUNTRY_CODE = '90';

/**
 * The calling code an account's DEFAULT language implies, for the languages with
 * one country: `tr` is Turkey, `bg` Bulgaria. `en`, `de`, `fr`, `es`, `ar`
 * and `pt` name several countries, so they imply none — a number in national
 * format is then asked for with its country code, never assumed.
 */
const CALLING_CODE_OF_LOCALE: Readonly<Record<string, string>> = {
  tr: '90',
  bg: '359',
  ro: '40',
  el: '30',
  az: '994',
  ka: '995',
  pl: '48',
  it: '39',
  nl: '31',
  uk: '380',
  ru: '7',
};

/** The calling code of a language tag (`tr`, `tr-TR`), or null when the language does not say. */
export function phoneCountryCodeOfLocale(locale: string | null | undefined): string | null {
  const primary = (String(locale ?? '').split(/[-_]/)[0] ?? '').toLowerCase();
  return (Object.prototype.hasOwnProperty.call(CALLING_CODE_OF_LOCALE, primary) ? CALLING_CODE_OF_LOCALE[primary] : undefined) ?? null;
}

/** A national significant number is at least this long: shorter after the country code is a bare local number. */
const MIN_NATIONAL_DIGITS = 8;

/** What a number may be written with besides its digits: a `+`, spaces and the separators people type. */
const PHONE_WRITING = /^[\d\s+().\-/]*$/;

/**
 * What a shopper typed, as `+<digits>`; empty when nothing numeric was typed or the text holds
 * letters (`abc 555 def` is not a number with the letters taken out: it is not a number).
 *
 *   - `+90 555…`, `0090 555…` — already international, digits kept;
 *   - `0555 000 11 22`, `555 000 11 22` — national: the trunk `0` goes and the
 *     account's country code comes in front;
 *   - `90 555 000 11 22` — the country code without its `+`, kept as is.
 *
 * A national number is COMPLETED whatever it is, and `phoneProblemOf` says whether it is one a
 * message can reach: `0212 555 44 33` becomes `+902125554433` and is refused as `not_mobile`,
 * `12345` becomes `+9012345` and is `too_short` — each with its own reason, not one generic
 * "needs a country code".
 *
 * `countryCode` null means "assume nothing": a number without `+` or `00` comes
 * back as bare digits (not valid E.164).
 */
export function normalizePhoneInput(
  raw: string | null | undefined,
  countryCode: string | null = DEFAULT_PHONE_COUNTRY_CODE,
): string {
  const trimmed = String(raw ?? '').trim();
  if (!PHONE_WRITING.test(trimmed)) return '';
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  // `+90 0532…`: the country code with the trunk zero still in front of the national number. Turkey's national numbers never
  // start with 0, so the zero is the trunk's and goes.
  if (trimmed.startsWith('+')) return digits.startsWith('900') ? `+90${digits.replace(/^900+/, '')}` : `+${digits}`;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (!countryCode) return digits;
  if (countryCode === DEFAULT_PHONE_COUNTRY_CODE) {
    // Turkey writes `0555…` (trunk zero), `555…`, or `90 555…` with its code and no `+`: the code is
    // taken off only when what is left is a whole national number, so a short `90…` stays a short number.
    const national = digits.replace(/^0+/, '');
    const withoutCode = national.startsWith('90') && national.length > 10 ? national.slice(2) : national;
    return `+90${withoutCode}`;
  }
  if (digits.startsWith(countryCode) && digits.length - countryCode.length >= MIN_NATIONAL_DIGITS) {
    return `+${digits}`;
  }
  return `+${countryCode}${digits.replace(/^0+/, '')}`;
}

/** Why a typed number cannot be used, for a message under the field. */
export type PhoneProblem =
  | 'empty'
  | 'invalid_characters'
  | 'needs_country_code'
  | 'too_short'
  | 'too_long'
  | 'not_mobile';

/**
 * Why a number in E.164's spelling cannot be reached, or null when it can. The ONE length rule:
 * the form, the app SDK, the contact store and the order ingest all stand behind it.
 *
 * For a country this file knows (`PHONE_COUNTRIES`) the NATIONAL part must be as long as that
 * country's numbers are (`+90` takes ten digits: `+9055500011` is short, not a number); Turkey
 * takes mobile numbers only (`5…`), because a landline cannot be texted or WhatsApp-ed. Any other
 * country is held to E.164's own bounds (8 to 15 digits).
 */
export function phoneProblemOf(e164: string): Exclude<PhoneProblem, 'empty' | 'invalid_characters' | 'needs_country_code'> | null {
  if (!/^\+[1-9]\d*$/.test(e164)) return 'too_short';
  const digits = e164.slice(1);
  const country = phoneCountryOfDigits(digits);
  if (!country) {
    if (digits.length < MIN_NATIONAL_DIGITS) return 'too_short';
    return digits.length > 15 ? 'too_long' : null;
  }
  const national = digits.slice(country.dial.length);
  if (national.length < country.national[0]) return 'too_short';
  if (national.length > country.national[1]) return 'too_long';
  if (country.mobilePrefix && !country.mobilePrefix.test(national)) return 'not_mobile';
  return null;
}

/**
 * The shopper-string key (`shopper-strings`) that says why a typed number was refused, one sentence
 * per reason; each takes `{example}` (`phoneExampleOf` of the country the form is pointed at).
 */
export function phoneProblemStringKey(
  problem: PhoneProblem,
):
  | 'newsletter.invalidPhone'
  | 'newsletter.phoneNeedsCountry'
  | 'newsletter.phoneTooShort'
  | 'newsletter.phoneTooLong'
  | 'newsletter.phoneLetters'
  | 'newsletter.phoneNotMobile' {
  switch (problem) {
    case 'needs_country_code':
      return 'newsletter.phoneNeedsCountry';
    case 'too_short':
      return 'newsletter.phoneTooShort';
    case 'too_long':
      return 'newsletter.phoneTooLong';
    case 'invalid_characters':
      return 'newsletter.phoneLetters';
    case 'not_mobile':
      return 'newsletter.phoneNotMobile';
    default:
      return 'newsletter.invalidPhone';
  }
}

/** Whether a number in E.164's spelling is one a message can reach (`phoneProblemOf` is null). */
export function isReachablePhone(e164: string): boolean {
  return phoneProblemOf(e164) === null;
}

/**
 * The verdict a FORM needs: the normalised number, or the reason it is not one.
 * The same normaliser and the same length rule the stores use, so a number this accepts is never
 * one the server refuses.
 */
export function checkPhoneInput(
  raw: string | null | undefined,
  countryCode: string | null = DEFAULT_PHONE_COUNTRY_CODE,
): { ok: true; e164: string } | { ok: false; problem: PhoneProblem } {
  const typed = String(raw ?? '').trim();
  if (!typed) return { ok: false, problem: 'empty' };
  if (!PHONE_WRITING.test(typed)) return { ok: false, problem: 'invalid_characters' };
  const normalized = normalizePhoneInput(typed, countryCode);
  if (!normalized) return { ok: false, problem: 'empty' };
  if (!normalized.startsWith('+')) return { ok: false, problem: 'needs_country_code' };
  const problem = phoneProblemOf(normalized);
  return problem ? { ok: false, problem } : { ok: true, e164: normalized };
}

// ---- the country picker and the typing mask ----------------------------------------------------

/**
 * A country a form's number box can be pointed at. `groups` is how its national number is spaced
 * when typed (`555 000 11 22`); `trunk` says whether it is written with a leading `0` nationally
 * (`0555…`), which the mask drops because the country code replaces it. The list is the markets
 * the product is sold in and their neighbours, not the world: a shopper from elsewhere types `+`
 * and the number is read as typed.
 */
export interface PhoneCountry {
  readonly iso: string;
  readonly dial: string;
  readonly groups: readonly number[];
  readonly trunk: boolean;
  /** How many digits its national number has, fewest and most (mobile numbers; the trunk `0` not counted). */
  readonly national: readonly [number, number];
  /** What a mobile number of the country looks like when typed nationally: the example a form's error shows. */
  readonly example: string;
  /** Set when only some national numbers can receive a text (Turkey: `5…` is a mobile, the rest are landlines). */
  readonly mobilePrefix?: RegExp;
}

const TURKEY: PhoneCountry = {
  iso: 'TR', dial: '90', groups: [3, 3, 2, 2], trunk: true, national: [10, 10], example: '555 000 11 22', mobilePrefix: /^5/,
};

export const PHONE_COUNTRIES: readonly PhoneCountry[] = [
  TURKEY,
  { iso: 'AZ', dial: '994', groups: [2, 3, 2, 2], trunk: true, national: [9, 9], example: '50 123 45 67' },
  { iso: 'GE', dial: '995', groups: [3, 3, 3], trunk: false, national: [9, 9], example: '555 123 456' },
  { iso: 'BG', dial: '359', groups: [3, 3, 3], trunk: true, national: [8, 9], example: '88 123 4567' },
  { iso: 'RO', dial: '40', groups: [3, 3, 3], trunk: true, national: [9, 9], example: '712 345 678' },
  { iso: 'GR', dial: '30', groups: [3, 3, 4], trunk: false, national: [10, 10], example: '691 234 5678' },
  { iso: 'CY', dial: '357', groups: [2, 3, 3], trunk: false, national: [8, 8], example: '96 123 456' },
  { iso: 'RS', dial: '381', groups: [2, 3, 4], trunk: true, national: [8, 9], example: '60 123 4567' },
  { iso: 'HR', dial: '385', groups: [2, 3, 4], trunk: true, national: [8, 9], example: '91 234 5678' },
  { iso: 'BA', dial: '387', groups: [2, 3, 3], trunk: true, national: [8, 8], example: '61 123 456' },
  { iso: 'MK', dial: '389', groups: [2, 3, 3], trunk: true, national: [8, 8], example: '70 123 456' },
  { iso: 'AL', dial: '355', groups: [2, 3, 4], trunk: true, national: [9, 9], example: '66 123 4567' },
  { iso: 'DE', dial: '49', groups: [3, 4, 4], trunk: true, national: [10, 11], example: '151 2345 6789' },
  { iso: 'NL', dial: '31', groups: [2, 4, 4], trunk: true, national: [9, 9], example: '61 234 5678' },
  { iso: 'FR', dial: '33', groups: [1, 2, 2, 2, 2], trunk: true, national: [9, 9], example: '6 12 34 56 78' },
  { iso: 'GB', dial: '44', groups: [4, 6], trunk: true, national: [10, 10], example: '7400 123456' },
  { iso: 'IT', dial: '39', groups: [3, 3, 4], trunk: false, national: [9, 10], example: '312 345 6789' },
  { iso: 'ES', dial: '34', groups: [3, 3, 3], trunk: false, national: [9, 9], example: '612 345 678' },
  { iso: 'PL', dial: '48', groups: [3, 3, 3], trunk: false, national: [9, 9], example: '512 345 678' },
  { iso: 'UA', dial: '380', groups: [2, 3, 2, 2], trunk: true, national: [9, 9], example: '50 123 45 67' },
  { iso: 'RU', dial: '7', groups: [3, 3, 2, 2], trunk: true, national: [10, 10], example: '912 345 67 89' },
  { iso: 'SA', dial: '966', groups: [2, 3, 4], trunk: true, national: [9, 9], example: '50 123 4567' },
  { iso: 'AE', dial: '971', groups: [2, 3, 4], trunk: true, national: [9, 9], example: '50 123 4567' },
  { iso: 'US', dial: '1', groups: [3, 3, 4], trunk: false, national: [10, 10], example: '201 555 0123' },
];

/** The country whose calling code a number (digits only, no `+`) starts with, longest code first; null when it is none of ours. */
export function phoneCountryOfDigits(digits: string): PhoneCountry | null {
  for (const length of [3, 2, 1]) {
    const dial = digits.slice(0, length);
    const found = PHONE_COUNTRIES.find((country) => country.dial === dial);
    if (found) return found;
  }
  return null;
}

/** A number as a form's error shows it for a country: `+90 555 000 11 22`. */
export function phoneExampleOf(country: PhoneCountry): string {
  return `+${country.dial} ${country.example}`;
}

/** A country by its ISO 3166 code, or Turkey (the market) when the code names none of ours. */
export function phoneCountryOf(iso: string | null | undefined): PhoneCountry {
  const wanted = String(iso ?? '').toUpperCase();
  return PHONE_COUNTRIES.find((country) => country.iso === wanted) ?? TURKEY;
}

/** The country a language implies (`tr` → Turkey); Turkey when it implies none. */
export function phoneCountryOfLocale(locale: string | null | undefined): PhoneCountry {
  const dial = phoneCountryCodeOfLocale(locale);
  return PHONE_COUNTRIES.find((country) => country.dial === dial) ?? TURKEY;
}

/**
 * What the number box shows while a shopper types in a country's own format: digits only, the
 * trunk `0` dropped, grouped the way that country reads them (`555 000 11 22`). A number that
 * starts with `+` is international and is left as typed — the shopper is naming the country
 * themselves. Pure: the form calls it on every keystroke and only moves the caret.
 */
export function maskPhoneInput(raw: string | null | undefined, country: PhoneCountry): string {
  const text = String(raw ?? '');
  if (text.trimStart().startsWith('+')) return text;
  let digits = text.replace(/\D/g, '');
  if (country.trunk) digits = digits.replace(/^0+/, '');
  // The groups ARE the national length: a digit past them is not part of a number of this country.
  digits = digits.slice(0, country.groups.reduce((sum, size) => sum + size, 0));
  const parts: string[] = [];
  let at = 0;
  for (const size of country.groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  return parts.join(' ');
}

/** A country as a picker row shows it: `TR +90`. */
export function phoneCountryLabel(country: PhoneCountry): string {
  return `${country.iso} +${country.dial}`;
}
