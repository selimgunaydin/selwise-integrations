import { newsletterConsent } from './surfaces/newsletter';
import { appString } from './strings';
import { shopperString } from '../vendor/shopper-strings.js';
import { checkPhoneInput } from '../vendor/phone-number.js';

/**
 * The evidence a signup records is the wording of the lines the shopper TICKED — the same rule
 * the web form follows (`newsletterConsentEvidence`, vendored). The form used to record every
 * line it showed, the privacy notice included.
 */
describe('the newsletter form\'s consent evidence', () => {
  const form = {
    collectPhone: true,
    collectWhatsApp: true,
    smsConsentText: 'SMS izni',
    whatsappConsentText: 'WhatsApp izni',
    privacyNoticeUrl: 'https://example.com/kvkk',
  };

  it('is the ticked wording alone: a line the shopper left empty is not theirs', () => {
    expect(newsletterConsent(form, ['whatsapp'])?.text).toBe('WhatsApp izni');
    expect(newsletterConsent(form, ['sms'])?.text).toBe('SMS izni');
  });

  it('is one line per ticked channel, in the order the form draws them', () => {
    expect(newsletterConsent(form, ['whatsapp', 'sms'])?.text).toBe('SMS izni\nWhatsApp izni');
  });

  it('is absent when nothing was ticked, whatever the form showed — an address carries no wording', () => {
    expect(newsletterConsent(form, [])).toBeUndefined();
    expect(newsletterConsent({}, ['sms'])).toBeUndefined();
  });

  it('never records a privacy-notice line as a permission', () => {
    expect(newsletterConsent(form, ['sms', 'whatsapp'])?.text).not.toContain('Aydınlatma');
  });

  it('versions the wording it recorded, so another wording is another version', () => {
    const one = newsletterConsent(form, ['sms']);
    const other = newsletterConsent({ ...form, smsConsentText: 'Başka metin' }, ['sms']);
    expect(one?.version).toBeTruthy();
    expect(one?.version).not.toBe(other?.version);
  });

  it('falls back to the platform wording, in the viewer\'s language, when the merchant wrote none', () => {
    expect(newsletterConsent({ collectWhatsApp: true }, ['whatsapp'], 'en')?.text).toMatch(/whatsapp/i);
  });
});

/**
 * The API accepts a WhatsApp signup only when its wording is one of the FORM's lines — the merchant's
 * own, or the platform's default in the viewer's language (WA-02). The app's default must therefore be
 * the very text the API compares against.
 */
describe('the platform WhatsApp wording is one text on the storefront, in the app and at the API', () => {
  it.each(['tr', 'en'])('says the same sentence in %s', (locale) => {
    expect(appString('newsletter.whatsappConsent', locale)).toBe(shopperString('newsletter.whatsappConsent', locale));
  });
});

describe('the app reads a typed number like the storefront and the API (WA-03)', () => {
  it('accepts a Turkish national spelling and sends +90', () => {
    expect(checkPhoneInput('0555 000 11 22')).toEqual({ ok: true, e164: '+905550001122' });
    expect(checkPhoneInput('0212 555 44 33')).toMatchObject({ ok: false });
  });
});
