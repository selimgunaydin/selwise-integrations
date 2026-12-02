import { type GamePlayResult } from '../vendor/games.js';

/** What a play came to, for the component that animates it (the web's `PlayOutcome`). */
export type GamePlayOutcome =
  | { kind: 'won'; sliceId: string; code: string; expiresAt: string | null }
  | { kind: 'exhausted' }
  | { kind: 'refused' }
  /** The game asks for an address and the server could not take the one sent. */
  | { kind: 'email' }
  | { kind: 'failed' };

/**
 * Reads the play endpoint's answer (`POST /public/sites/:siteKey/games/:id/play`).
 *
 * The SERVER chose the prize; this only reads which one. Anything that is not a
 * well-formed `won` answer is not a prize: `exhausted` (every pool is out) and
 * `refused` (`unavailable`, `consent_required`) draw nothing, `email` (`email_required`) says the address was not taken, anything else is
 * `failed` and may be tried again — the server keeps one result per shopper, so
 * asking again cannot win twice.
 */
export function readGamePlay(body: unknown): GamePlayOutcome {
  const answer = (body && typeof body === 'object' ? body : {}) as Partial<GamePlayResult>;
  if (answer.status === 'exhausted') return { kind: 'exhausted' };
  if (answer.status === 'email_required') return { kind: 'email' };
  if (answer.status === 'unavailable' || answer.status === 'consent_required') return { kind: 'refused' };
  if (answer.status !== 'won' || typeof answer.sliceId !== 'string' || typeof answer.code !== 'string' || !answer.code) {
    return { kind: 'failed' };
  }
  return {
    kind: 'won',
    sliceId: answer.sliceId,
    code: answer.code,
    expiresAt: typeof answer.expiresAt === 'string' ? answer.expiresAt : null,
  };
}
