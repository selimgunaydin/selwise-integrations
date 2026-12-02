import { COUPON_SENTINEL_CODE } from '../vendor/coupons.js';
import { COUPON_STAND_IN, CouponClaims, surfacesSayingACoupon } from './coupon';

const says = (id: string) => ({ id, content: { text: 'Kodun: {coupon.code}' } });
const silent = (id: string) => ({ id, content: { text: 'Merhaba' } });

describe('CouponClaims', () => {
  it('says the stand-in at the draw and asks NOTHING: only a surface that says a coupon gets one', () => {
    const claim = jest.fn();
    const claims = new CouponClaims(claim);
    const out = claims.snapshot([says('a'), silent('b')]);
    expect(surfacesSayingACoupon([says('a'), silent('b')]).map((s) => s.id)).toEqual(['a']);
    expect(out['a']).toBe(COUPON_STAND_IN);
    expect(COUPON_STAND_IN.code).toBe(COUPON_SENTINEL_CODE);
    expect(out['b']).toBeUndefined();
    expect(claim).not.toHaveBeenCalled();
  });

  it('claims when asked — the campaign and nothing else — once per campaign', async () => {
    const claim = jest.fn(async () => ({ status: 'claimed', code: 'YAZ25', expiresAt: null }));
    const claims = new CouponClaims(claim);
    expect(await claims.claimFor('a')).toMatchObject({ known: true, code: 'YAZ25' });
    expect(await claims.claimFor('a')).toMatchObject({ code: 'YAZ25' });
    expect(claim).toHaveBeenCalledTimes(1);
    expect(claim).toHaveBeenCalledWith('a');
    // a code never changes what the draw says
    expect(claims.snapshot([says('a')])['a']).toBe(COUPON_STAND_IN);
  });

  it('shares one request between two simultaneous displays', async () => {
    let resolve: (v: unknown) => void = () => undefined;
    const claim = jest.fn(() => new Promise((r) => { resolve = r; }));
    const claims = new CouponClaims(claim);
    const one = claims.claimFor('a');
    const two = claims.claimFor('a');
    resolve({ status: 'claimed', code: 'X1' });
    await Promise.all([one, two]);
    expect(claim).toHaveBeenCalledTimes(1);
  });

  it('does not remember a failed request: the next display asks again', async () => {
    const claim = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ status: 'claimed', code: 'OK1' });
    const claims = new CouponClaims(claim);
    expect(await claims.claimFor('a')).toEqual({ known: false });
    expect(claims.held('a')).toBeUndefined();
    expect(await claims.claimFor('a')).toMatchObject({ known: true, code: 'OK1' });
    expect(claim).toHaveBeenCalledTimes(2);
  });

  it('an exhausted or unavailable pool is a FINAL answer: the draw yields to it and it is not asked again', async () => {
    const claim = jest.fn(async () => ({ status: 'exhausted', exhaustedText: 'Bitti' }));
    const claims = new CouponClaims(claim);
    await claims.claimFor('a');
    expect(claims.snapshot([says('a')])['a']).toMatchObject({ exhausted: true, exhaustedText: 'Bitti' });
    await claims.claimFor('a');
    expect(claim).toHaveBeenCalledTimes(1);
    const off = new CouponClaims(async () => ({ status: 'unavailable' }));
    await off.claimFor('b');
    expect(off.snapshot([says('b')])['b']).toEqual({ known: false });
  });

  it('forgets everything on reset', async () => {
    const claim = jest.fn(async () => ({ status: 'claimed', code: 'A' }));
    const claims = new CouponClaims(claim);
    await claims.claimFor('a');
    claims.reset();
    await claims.claimFor('a');
    expect(claim).toHaveBeenCalledTimes(2);
  });
});
