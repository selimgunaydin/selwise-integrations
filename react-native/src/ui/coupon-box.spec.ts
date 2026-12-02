import { COUPON_SENTINEL_CODE, COUPON_SENTINEL_EXPIRES_AT, COUPON_SENTINEL_REMAINING, couponRemainingText } from '../vendor/coupons.js';
import { COUPON_DOTS, fillCouponContent, surfaceSaysCouponStandIn, withCouponCode } from './coupon-box';

const date = (iso: string, locale: string) => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));

describe('fillCouponContent', () => {
  const content = { text: `Kod: ${COUPON_SENTINEL_CODE}`, nested: { list: [`x ${COUPON_SENTINEL_CODE}`] }, n: 3 };

  it('is dots until the claim lands, the code after, in every string of the content', () => {
    expect(fillCouponContent(content, null, 'tr').content).toMatchObject({ text: `Kod: ${COUPON_DOTS}`, nested: { list: [`x ${COUPON_DOTS}`] }, n: 3 });
    const filled = fillCouponContent(content, { code: 'YAZ25', expiresAt: null }, 'tr');
    expect(filled).toMatchObject({ code: 'YAZ25', ok: true });
    expect(filled.content).toMatchObject({ text: 'Kod: YAZ25', nested: { list: ['x YAZ25'] } });
  });

  it('swaps the stand-in END DATE for the real one, and refuses a surface whose pool has no end', () => {
    const says = { text: `${COUPON_SENTINEL_CODE} ${date(COUPON_SENTINEL_EXPIRES_AT, 'tr')} tarihine kadar` };
    const ok = fillCouponContent(says, { code: 'A', expiresAt: '2026-12-31T00:00:00.000Z' }, 'tr');
    expect(ok.ok).toBe(true);
    expect(ok.content.text).toContain(date('2026-12-31T00:00:00.000Z', 'tr'));
    expect(String(ok.content.text)).not.toContain(date(COUPON_SENTINEL_EXPIRES_AT, 'tr'));
    expect(fillCouponContent(says, { code: 'A', expiresAt: null }, 'tr').ok).toBe(false);
  });
});

describe('fillCouponContent — codes left', () => {
  const says = { text: `${COUPON_SENTINEL_CODE}: son ${couponRemainingText(COUPON_SENTINEL_REMAINING, 'tr')} kod` };

  it('swaps the stand-in count for the real one, and refuses a pool with no stock to count', () => {
    const ok = fillCouponContent(says, { code: 'A', expiresAt: null, remaining: 12 }, 'tr');
    expect(ok.ok).toBe(true);
    expect(ok.content.text).toBe('A: son 12 kod');
    expect(fillCouponContent(says, { code: 'A', expiresAt: null, remaining: null }, 'tr').ok).toBe(false);
    expect(fillCouponContent(says, { code: 'A', expiresAt: null }, 'tr').ok).toBe(false);
  });
});

describe('surfaceSaysCouponStandIn', () => {
  it('knows a surface that says the stand-in, and caches per content object', () => {
    const yes = { text: COUPON_SENTINEL_CODE };
    const no = { text: 'Merhaba' };
    expect(surfaceSaysCouponStandIn(yes)).toBe(true);
    expect(surfaceSaysCouponStandIn(yes)).toBe(true);
    expect(surfaceSaysCouponStandIn(no)).toBe(false);
  });
});

describe('withCouponCode', () => {
  const scope = (over: Record<string, unknown> = {}) =>
    ({ code: 'YAZ25', locale: 'tr', copy: jest.fn(), box: { enabled: true, frame: 'dashed', font: 'mono', letterSpacing: 1, textColor: '', backgroundColor: '', copy: true, copyLabel: '', copiedLabel: '' }, ...over }) as never;

  it('leaves every other child, and every string without the code, as it is', () => {
    expect(withCouponCode('Merhaba', scope())).toBe('Merhaba');
    expect(withCouponCode(null, scope())).toBeNull();
    expect(withCouponCode('Kod: YAZ25', null)).toBe('Kod: YAZ25');
  });

  it('draws the code as a nested, selectable Text beside the words; tappable only when the host can copy', () => {
    const out = withCouponCode('Kod: YAZ25 ile', scope()) as Array<any>;
    expect(out[0]).toBe('Kod: ');
    expect(out[1].props).toMatchObject({ selectable: true, accessibilityRole: 'button' });
    expect(out[1].props.style).toMatchObject({ fontWeight: '700', letterSpacing: 1 });
    expect(out[2]).toBe(' ile');
    const noCopy = withCouponCode('Kod: YAZ25', scope({ copy: undefined })) as Array<any>;
    expect(noCopy[1].props.onPress).toBeUndefined();
    const dots = withCouponCode(`Kod: ${COUPON_DOTS}`, scope({ code: COUPON_DOTS })) as Array<any>;
    expect(dots[1].props.onPress).toBeUndefined();
  });
});
