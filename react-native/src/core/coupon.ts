import { COUPON_SENTINEL_CODE, COUPON_SENTINEL_EXPIRES_AT, COUPON_SENTINEL_REMAINING } from '../vendor/coupons.js';
import {
  UNKNOWN_COUPON,
  contentUsesCouponPlaceholders,
  normalizeDynamicCoupon,
  type DynamicCoupon,
} from '../vendor/dynamic-content.js';

/** What a surface's words say for the code until the surface is SHOWN: the renderer swaps it for the real one. */
export const COUPON_STAND_IN: DynamicCoupon = Object.freeze({
  known: true,
  code: COUPON_SENTINEL_CODE,
  expiresAt: COUPON_SENTINEL_EXPIRES_AT,
  remaining: COUPON_SENTINEL_REMAINING,
});

/** The surfaces whose words say a coupon — the only ones that ever claim. */
export function surfacesSayingACoupon<T extends { id: string; content: Record<string, unknown> }>(
  surfaces: readonly T[]
): T[] {
  return surfaces.filter((surface) => contentUsesCouponPlaceholders(surface.content));
}

/**
 * The code each campaign that says `{coupon.code}` is handed WHEN IT IS SHOWN
 *.
 *
 * The web widget's rule, kept: the decision to claim is made before the request
 * (`contentUsesCouponPlaceholders` — a campaign that never says a coupon never
 * takes a code from the pool), and the claim is made when the surface counts as
 * shown, not when the list of surfaces is built: a popup waiting for its trigger,
 * one a frequency cap holds back or one on a screen nobody opens must not spend a
 * code. Until then the words say the stand-in (`COUPON_STAND_IN`), which the
 * renderer replaces with the code (`SelwiseSurfaces`).
 *
 * The request names the CAMPAIGN and nobody else: no visitor id, no consent snapshot, and the
 * server records no person. A failed request is no answer and is asked again at the next display.
 * Held in memory only — nothing about a coupon is written to the device.
 */
export class CouponClaims {
  private readonly answered = new Map<string, DynamicCoupon>();
  private readonly inFlight = new Map<string, Promise<DynamicCoupon>>();

  /** `claim` asks the API for one campaign's code and answers its body, or throws. */
  constructor(private readonly claim: (campaignId: string) => Promise<unknown>) {}

  /**
   * What the surfaces SAY at the draw: the stand-in for each one that says a coupon — except a
   * final "no" the page already holds (an empty or unavailable pool), which the content yields to.
   * A code is never returned here: the words must not change when it lands.
   */
  snapshot(surfaces: readonly { id: string; content: Record<string, unknown> }[]): Record<string, DynamicCoupon> {
    const out: Record<string, DynamicCoupon> = {};
    for (const surface of surfacesSayingACoupon(surfaces)) {
      const held = this.answered.get(surface.id);
      out[surface.id] = held && !held.known ? held : COUPON_STAND_IN;
    }
    return out;
  }

  /** The code for a surface that has just been shown: once per campaign, answered from memory afterwards. */
  claimFor(campaignId: string): Promise<DynamicCoupon> {
    const held = this.answered.get(campaignId);
    if (held) return Promise.resolve(held);
    const running = this.inFlight.get(campaignId);
    if (running) return running;
    const request = this.claim(campaignId)
      .then((body) => {
        const coupon = normalizeDynamicCoupon(body);
        // `unavailable` is an answer too (the pool is off): not asked again this session.
        const answer = coupon.known || coupon.exhausted ? coupon : UNKNOWN_COUPON;
        this.answered.set(campaignId, answer);
        return answer;
      })
      // A failed request is no answer: nothing is remembered and the next display asks again.
      .catch((): DynamicCoupon => ({ known: false }))
      .finally(() => {
        this.inFlight.delete(campaignId);
      });
    this.inFlight.set(campaignId, request);
    return request;
  }

  /** The answer this session already holds for a campaign, if any. */
  held(campaignId: string): DynamicCoupon | undefined {
    return this.answered.get(campaignId);
  }

  /** Forget everything: the visitor changed (a new identity must not inherit a code). */
  reset(): void {
    this.answered.clear();
    this.inFlight.clear();
  }
}
