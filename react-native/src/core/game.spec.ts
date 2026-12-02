import { readGamePlay } from './game';
import { resolveSurfaceContent } from './surfaces';
import { PENDING_COUPON } from '../vendor/dynamic-content';

describe('readGamePlay', () => {
  it('reads a won answer and nothing else as a prize', () => {
    expect(readGamePlay({ status: 'won', sliceId: 's2', code: 'YAZ20', expiresAt: '2026-12-31T00:00:00Z' })).toEqual({
      kind: 'won',
      sliceId: 's2',
      code: 'YAZ20',
      expiresAt: '2026-12-31T00:00:00Z',
    });
    for (const body of [null, {}, { status: 'won' }, { status: 'won', sliceId: 's1', code: '' }, { status: 'weird' }, 'x']) {
      expect(readGamePlay(body)).toEqual({ kind: 'failed' });
    }
  });

  it('keeps exhausted and refused apart from a failure: they draw nothing and may not be retried', () => {
    expect(readGamePlay({ status: 'exhausted' })).toEqual({ kind: 'exhausted' });
    expect(readGamePlay({ status: 'unavailable' })).toEqual({ kind: 'refused' });
    expect(readGamePlay({ status: 'consent_required' })).toEqual({ kind: 'refused' });
  });
});

describe('a surface that says {coupon.code}', () => {
  const surface: any = {
    id: 'c1',
    type: 'announcement_bar',
    content: { text: 'Kod: {coupon.code}' },
    styles: {},
    placement: {},
  };
  const context = { behavior: undefined, cart: { known: false } as any, format: {} };

  it('is held while the claim is pending and says the code once it is in', () => {
    expect(resolveSurfaceContent(surface, { ...context, coupons: { c1: PENDING_COUPON } })).toBeNull();
    const shaped = resolveSurfaceContent(surface, { ...context, coupons: { c1: { known: true, code: 'YAZ25', expiresAt: null } } });
    expect((shaped?.content as any).text).toBe('Kod: YAZ25');
  });
});
