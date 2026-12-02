import { Selwise } from './client.js';
import { MemoryStorage } from './core/storage.js';

/** A game's play and a campaign's coupon claim, as the client sends them. */

function installFetch(answers: Record<string, unknown>) {
  const calls: Array<{ path: string; body: Record<string, unknown> }> = [];
  (globalThis as { fetch?: unknown }).fetch = jest.fn(async (url: unknown, init: unknown) => {
    const path = String(url).replace(/^.*\/api\/v1\/public\/sites\/site-key/, '').split('?')[0] ?? '';
    const raw = (init as RequestInit | undefined)?.body;
    calls.push({ path, body: raw ? JSON.parse(String(raw)) : {} });
    const answer = answers[path];
    if (answer === 'fail') throw new Error('offline');
    return { ok: true, status: 200, text: async () => JSON.stringify(answer ?? {}) } as unknown as Response;
  });
  return calls;
}

async function init() {
  const selwise = new Selwise();
  await selwise.init({
    siteKey: 'site-key',
    apiKey: 'api-key',
    apiUrl: 'https://api.test/api/v1',
    storage: new MemoryStorage(),
    flushIntervalMs: 0,
    reportIntegration: false,
  });
  return selwise;
}

describe('playGame', () => {
  const play = '/games/g1/play';

  it('asks the server and reads its prize; the body carries no prize, pool or weight', async () => {
    const calls = installFetch({ [play]: { status: 'won', sliceId: 's2', code: 'YAZ20', expiresAt: null } });
    const selwise = await init();
    expect(await selwise.playGame('g1')).toEqual({ kind: 'won', sliceId: 's2', code: 'YAZ20', expiresAt: null });
    const sent = calls.find((call) => call.path === play)!;
    expect(Object.keys(sent.body).every((key) => key === 'consentSnapshot' || key === 'visitorId')).toBe(true);
  });

  it('is `failed` (and may be asked again) when the request fails, and never throws', async () => {
    installFetch({ [play]: 'fail' });
    const selwise = await init();
    expect(await selwise.playGame('g1')).toEqual({ kind: 'failed' });
  });

  it('says every prize is gone, and explain() says why', async () => {
    installFetch({ [play]: { status: 'exhausted' } });
    const selwise = await init();
    expect(await selwise.playGame('g1')).toEqual({ kind: 'exhausted' });
    expect(selwise.explain('g1').map((report) => report.reason)).toContain('pool_exhausted');
  });
});
