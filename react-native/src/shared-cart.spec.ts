import { Selwise } from './client.js';
import { MemoryStorage } from './core/storage.js';
import { readSharedCartKey } from './core/deep-link.js';
import { addSharedCartLines, sharedCartKeyOfSource, sharedCartSummary, type SharedCartAnswerLine } from './core/shared-cart.js';
import { SHARED_CART_EVENTS } from './vendor/shared-cart.js';
import { CONSENT_EVENT_CATEGORIES, consentCategoryOfEvent } from './vendor/consent-categories.js';

const KEY = 'abcdefghjk';

const line = (code: string, over: Partial<SharedCartAnswerLine> = {}): SharedCartAnswerLine => ({
  code,
  quantity: 1,
  title: `Ürün ${code}`,
  imageUrl: null,
  known: true,
  inStock: true,
  options: [],
  ...over,
});

describe('the link', () => {
  it('reads sw_cart off a deep link, a universal link and a bare key', () => {
    expect(readSharedCartKey(`myshop://basket?sw_cart=${KEY}`)).toBe(KEY);
    expect(readSharedCartKey(`https://m.shop.com/?utm_source=x&sw_cart=${KEY.toUpperCase()}#top`)).toBe(KEY);
    expect(sharedCartKeyOfSource(KEY)).toBe(KEY);
    expect(sharedCartKeyOfSource(`myshop://x?sw_cart=${KEY}`)).toBe(KEY);
  });

  it('names no basket for a link without one, a malformed key, or something that is not a string', () => {
    expect(readSharedCartKey('myshop://home')).toBeNull();
    expect(readSharedCartKey('myshop://home?sw_cart=short')).toBeNull();
    expect(readSharedCartKey('myshop://home?sw_cart=')).toBeNull();
    expect(readSharedCartKey(undefined as unknown as string)).toBeNull();
    expect(sharedCartKeyOfSource('not a key at all')).toBeNull();
  });

  it('the three events are marketing events: the SDK withholds them from a visitor who refused', () => {
    for (const name of Object.values(SHARED_CART_EVENTS)) {
      expect(consentCategoryOfEvent(name)).toBe('marketing');
      expect(CONSENT_EVENT_CATEGORIES.marketing as readonly string[]).toContain(name);
    }
  });
});

describe('addSharedCartLines', () => {
  it('calls the host ONCE per line with its real quantity, one after another', async () => {
    const calls: Array<[string, number, string]> = [];
    let inFlight = 0;
    let widest = 0;
    const result = await addSharedCartLines([line('101', { quantity: 3 }), line('102', { quantity: 2 })], {
      addToCart: async ({ code, quantity, source }) => {
        inFlight += 1;
        widest = Math.max(widest, inFlight);
        await Promise.resolve();
        inFlight -= 1;
        calls.push([code, quantity, source]);
        return { success: true };
      },
    });
    expect(calls).toEqual([
      ['101', 3, 'shared_cart'],
      ['102', 2, 'shared_cart'],
    ]);
    expect(widest).toBe(1);
    expect(result).toMatchObject({ status: 'opened', requested: 2, added: 2, soldOut: 0, needsSize: 0, failed: 0 });
  });

  it('does not send a sold-out line, counts a refusal as one, and carries on', async () => {
    const sent: string[] = [];
    const result = await addSharedCartLines([line('1'), line('2', { inStock: false }), line('3'), line('4')], {
      addToCart: async ({ code }) => {
        sent.push(code);
        return code === '3' ? { success: false, message: 'limit' } : { success: true };
      },
    });
    expect(sent).toEqual(['1', '3', '4']);
    expect(result).toMatchObject({ requested: 4, added: 2, soldOut: 1, failed: 1 });
    expect(result.lines.map((entry) => entry.state)).toEqual(['added', 'soldOut', 'failed', 'added']);
  });

  it('a host that throws, or answers nothing, is a refusal and a success respectively — never a crash', async () => {
    const result = await addSharedCartLines([line('1'), line('2')], {
      addToCart: async ({ code }) => {
        if (code === '1') throw new Error('basket down');
      },
    });
    expect(result).toMatchObject({ added: 1, failed: 1 });
  });

  it('asks a gone size once, after the rest, and adds the chosen option with the line\'s quantity', async () => {
    const options = [
      { variantCode: 'V-M', size: 'M', inStock: false },
      { variantCode: 'V-L', size: 'L', inStock: true },
      { variantCode: 'V-XL', size: 'XL', inStock: true },
    ];
    const sent: Array<[string, number]> = [];
    const chooseOptions = jest.fn(async () => ({ 'V-M': 'V-XL' }));
    const result = await addSharedCartLines([line('V-M', { quantity: 2, inStock: false, options }), line('9')], {
      addToCart: async ({ code, quantity }) => {
        sent.push([code, quantity]);
        return { success: true };
      },
      chooseOptions,
    });
    expect(chooseOptions).toHaveBeenCalledTimes(1);
    const asked = (chooseOptions.mock.calls[0] as unknown as [Array<{ code: string; variants: Array<{ variantCode: string }> }>])[0];
    expect(asked[0]?.variants.map((variant) => variant.variantCode)).toEqual(['V-L', 'V-XL']);
    expect(sent).toEqual([
      ['9', 1],
      ['V-XL', 2],
    ]);
    expect(result).toMatchObject({ added: 2, needsSize: 0 });
  });

  it('with no way to ask, or an answer that is "closed", a gone size is needsSize — never guessed', async () => {
    const options = [
      { variantCode: 'V-M', size: 'M', inStock: false },
      { variantCode: 'V-L', size: 'L', inStock: true },
    ];
    const sent: string[] = [];
    const host = { addToCart: async ({ code }: { code: string }) => (sent.push(code), { success: true }) };
    const withoutSheet = await addSharedCartLines([line('V-M', { inStock: false, options })], host);
    expect(withoutSheet).toMatchObject({ needsSize: 1, added: 0 });
    const closed = await addSharedCartLines([line('V-M', { inStock: false, options })], { ...host, chooseOptions: async () => null });
    expect(closed).toMatchObject({ needsSize: 1, added: 0 });
    expect(sent).toEqual([]);
  });

  it('a gone size with NO other size in stock is sold out, not a question', async () => {
    const chooseOptions = jest.fn();
    const result = await addSharedCartLines(
      [line('V-M', { inStock: false, options: [{ variantCode: 'V-M', size: 'M', inStock: false }, { variantCode: 'V-L', size: 'L', inStock: false }] })],
      { addToCart: async () => ({ success: true }), chooseOptions }
    );
    expect(chooseOptions).not.toHaveBeenCalled();
    expect(result).toMatchObject({ soldOut: 1 });
  });
});

function installFetch(answers: { get?: unknown; create?: unknown; getOk?: boolean } = {}) {
  const calls: Array<{ url: string; method: string; body?: Record<string, unknown> }> = [];
  (globalThis as { fetch?: unknown }).fetch = jest.fn(async (url: unknown, init: unknown) => {
    const request = init as RequestInit;
    const method = request.method ?? 'GET';
    calls.push({ url: String(url), method, ...(request.body ? { body: JSON.parse(String(request.body)) } : {}) });
    const path = String(url);
    if (path.includes('/shared-carts')) {
      const body = method === 'POST' ? answers.create : answers.get;
      const ok = method === 'POST' || answers.getOk !== false;
      return { ok, status: ok ? 200 : 500, text: async () => JSON.stringify(body ?? {}) } as unknown as Response;
    }
    return { ok: true, status: 200, text: async () => '{}' } as unknown as Response;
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

describe('Selwise.openSharedCart', () => {
  const found = { status: 'found', lines: [line('101', { quantity: 2 }), line('102', { inStock: false })], expiresAt: null };

  it('reads the basket the link names, adds it to the host\'s basket and records what the link did', async () => {
    const calls = installFetch({ get: found });
    const selwise = await init();
    const tracked: Array<[string, unknown]> = [];
    const original = selwise.track.bind(selwise);
    selwise.track = ((name: string, options: unknown) => {
      tracked.push([name, options]);
      original(name, options as never);
    }) as never;
    const sent: Array<[string, number]> = [];

    const result = await selwise.openSharedCart(`myshop://basket?sw_cart=${KEY}`, {
      addToCart: async ({ code, quantity }) => (sent.push([code, quantity]), { success: true }),
    });

    expect(calls.find((call) => call.url.includes('/shared-carts/'))?.url).toContain(`/shared-carts/${KEY}`);
    expect(sent).toEqual([['101', 2]]);
    expect(result).toMatchObject({ status: 'opened', requested: 2, added: 1, soldOut: 1 });
    expect(tracked.map(([name]) => name)).toEqual(['shared_cart_opened', 'shared_cart_added']);
    expect(tracked[1]![1]).toEqual({
      entityType: 'shared_cart',
      metadata: { requested: 2, added: 1, soldOut: 1, needsSize: 0, failed: 0 },
    });
    // The key itself is nobody's business to record.
    expect(JSON.stringify(tracked)).not.toContain(KEY);
  });

  it('is one landing: opening the same link again (a re-render) adds nothing and says so (R-17)', async () => {
    installFetch({ get: found });
    const selwise = await init();
    const addToCart = jest.fn(async () => ({ success: true }));
    expect(await selwise.openSharedCart(KEY, { addToCart })).not.toBeNull();
    const again = await selwise.openSharedCart(KEY, { addToCart });
    expect(again).toMatchObject({ status: 'already_opened', requested: 0, added: 0 });
    expect(sharedCartSummary(again!, 'tr').summary).toBe('Bu sepet bağlantısını zaten açtınız; ürünler bu cihazda sepetinize eklenmişti.');
    expect(addToCart).toHaveBeenCalledTimes(1);
  });

  it('is null for a link that names no basket, without a request', async () => {
    const calls = installFetch();
    const selwise = await init();
    const before = calls.length;
    expect(await selwise.openSharedCart('myshop://home', { addToCart: async () => ({ success: true }) })).toBeNull();
    expect(calls.length).toBe(before);
  });

  it('says expired and unknown without adding, and unavailable (try again) when the API cannot be reached', async () => {
    const addToCart = jest.fn(async () => ({ success: true }));
    installFetch({ get: { status: 'expired', lines: [], expiresAt: null } });
    expect(await (await init()).openSharedCart(KEY, { addToCart })).toMatchObject({ status: 'expired', requested: 0 });
    installFetch({ get: { status: 'unknown', lines: [], expiresAt: null } });
    expect(await (await init()).openSharedCart(KEY, { addToCart })).toMatchObject({ status: 'unknown' });

    installFetch({ getOk: false });
    const selwise = await init();
    expect(await selwise.openSharedCart(KEY, { addToCart })).toMatchObject({ status: 'unavailable' });
    // A failure is not an opening: the same link can be tried again.
    installFetch({ get: found });
    expect(await selwise.openSharedCart(KEY, { addToCart })).toMatchObject({ status: 'opened' });
    expect(addToCart).toHaveBeenCalledTimes(1);
  });
});

describe('Selwise.shareCart', () => {
  it('sends the lines — and nothing about the shopper — and builds the link from the app\'s own address', async () => {
    const calls = installFetch({ create: { status: 'created', key: KEY, expiresAt: '2026-12-25T00:00:00.000Z' } });
    const selwise = await init();
    const result = await selwise.shareCart(
      [
        { code: '101', quantity: 3 },
        { code: '101', quantity: 1 },
        { code: '102', quantity: 2 },
      ],
      { baseUrl: 'https://m.myshop.com/' }
    );
    const post = calls.find((call) => call.method === 'POST' && call.url.includes('/shared-carts'));
    expect(post?.body).toEqual({ lines: [{ code: '101', quantity: 4 }, { code: '102', quantity: 2 }] });
    // No `handOver` was given: the link is made and NOTHING is recorded as shared.
    expect(result).toEqual({ status: 'created', key: KEY, url: `https://m.myshop.com/?sw_cart=${KEY}`, expiresAt: '2026-12-25T00:00:00.000Z', shared: null });
  });

  it('is empty for no lines, unavailable when the API stored nothing, and failed when it could not be reached', async () => {
    installFetch({ create: { status: 'unavailable', key: null, expiresAt: null } });
    const selwise = await init();
    await expect(selwise.shareCart([], { baseUrl: 'https://m.myshop.com' })).resolves.toEqual({ status: 'empty' });
    await expect(selwise.shareCart([{ code: '1', quantity: 1 }], { baseUrl: 'https://m.myshop.com' })).resolves.toEqual({ status: 'unavailable' });
    await expect(selwise.shareCart([{ code: '1', quantity: 1 }], { baseUrl: '  ' })).resolves.toEqual({ status: 'unavailable' });
    (globalThis as { fetch?: unknown }).fetch = jest.fn(async () => {
      throw new Error('offline');
    });
    await expect(selwise.shareCart([{ code: '1', quantity: 1 }], { baseUrl: 'https://m.myshop.com' })).resolves.toEqual({ status: 'failed' });
  });
});

describe('Selwise.shareCart: a share is the link HANDED OVER', () => {
  const tracked = async (handOver: (url: string) => unknown) => {
    installFetch({ create: { status: 'created', key: KEY, expiresAt: null } });
    const selwise = await init();
    const names: string[] = [];
    const original = selwise.track.bind(selwise);
    selwise.track = ((name: string, options: unknown) => {
      names.push(name);
      original(name, options as never);
    }) as never;
    const result = await selwise.shareCart([{ code: '1', quantity: 1 }], { baseUrl: 'https://m.myshop.com', handOver: handOver as never });
    return { result, names };
  };

  it('writes cart_shared after a hand-over that was not dismissed, and not after one that was', async () => {
    expect((await tracked(async () => true)).names).toEqual(['cart_shared']);
    expect((await tracked(async () => undefined)).names).toEqual(['cart_shared']);
    const dismissed = await tracked(async () => false);
    expect(dismissed.names).toEqual([]);
    expect(dismissed.result).toMatchObject({ status: 'created', shared: false });
    const broken = await tracked(async () => {
      throw new Error('sheet would not open');
    });
    expect(broken.names).toEqual([]);
  });

  it('says a basket too big out loud and a rate limit as itself', async () => {
    installFetch({ create: { status: 'rate_limited', key: null, expiresAt: null } });
    const selwise = await init();
    const many = Array.from({ length: 31 }, (_, i) => ({ code: `c${i}`, quantity: 1 }));
    await expect(selwise.shareCart(many, { baseUrl: 'https://m.myshop.com' })).resolves.toEqual({ status: 'tooMany' });
    await expect(selwise.shareCart([{ code: '1', quantity: 1 }], { baseUrl: 'https://m.myshop.com' })).resolves.toEqual({ status: 'rateLimited' });
  });

  it('records a share the host handed over itself, under the campaign', async () => {
    installFetch({ create: { status: 'created', key: KEY, expiresAt: null } });
    const selwise = await init();
    const seen: Array<[string, any]> = [];
    const original = selwise.track.bind(selwise);
    selwise.track = ((name: string, options: unknown) => {
      seen.push([name, options]);
      original(name, options as never);
    }) as never;
    selwise.trackCartShared({ lines: 2, campaignId: 'camp-7' });
    expect(seen).toEqual([['cart_shared', expect.objectContaining({ entityType: 'campaign', entityId: 'camp-7', metadata: { lines: 2 } })]]);
  });
});

describe('under the campaign whose button made the link', () => {
  it('writes the opening and the adding under the campaign, and the sharing too', async () => {
    installFetch({
      get: { status: 'found', lines: [line('101')], expiresAt: null, campaignId: 'camp-7' },
      create: { status: 'created', key: KEY, expiresAt: null },
    });
    const selwise = await init();
    const tracked: Array<[string, any]> = [];
    const original = selwise.track.bind(selwise);
    selwise.track = ((name: string, options: unknown) => {
      tracked.push([name, options]);
      original(name, options as never);
    }) as never;
    await selwise.openSharedCart(KEY, { addToCart: async () => ({ success: true }) });
    await selwise.shareCart([{ code: '1', quantity: 1 }], { baseUrl: 'https://m.myshop.com', campaignId: 'camp-7', handOver: async () => true });
    expect(tracked.map(([name, options]) => [name, options.entityType, options.entityId])).toEqual([
      ['shared_cart_opened', 'campaign', 'camp-7'],
      ['shared_cart_added', 'campaign', 'camp-7'],
      ['cart_shared', 'campaign', 'camp-7'],
    ]);
  });
});

describe('sharedCartSummary: the host\'s words for an opened link', () => {
  const opened = (over: Record<string, unknown> = {}) => ({
    status: 'opened' as const,
    requested: 3,
    added: 2,
    soldOut: 1,
    needsSize: 0,
    failed: 0,
    lines: [
      { code: 'a', quantity: 2, title: 'Mont', state: 'added' as const },
      { code: 'b', quantity: 1, title: null, state: 'added' as const },
      { code: 'c', quantity: 1, title: 'Bot', state: 'soldOut' as const },
    ],
    ...over,
  });

  it('says what the storefront\'s card says, in the shopper\'s language, with "Product" for a line nobody knows', () => {
    const tr = sharedCartSummary(opened(), 'tr');
    expect(tr).toMatchObject({ ok: true, summary: '2/3 ürün sepetinize eklendi · 1 ürün tükendi' });
    expect(tr.lines.map((line) => [line.title, line.stateText])).toEqual([['Mont', 'Eklendi'], ['Ürün', 'Eklendi'], ['Bot', 'Tükendi']]);
    expect(sharedCartSummary(opened(), 'en').summary).toBe('2 of 3 added to your basket · 1 sold out');
  });

  it('says why a link did not open, and is not ok', () => {
    for (const [status, text] of [['expired', 'süresi dolmuş'], ['unknown', 'bulunamadı'], ['unavailable', 'açılamıyor']] as const) {
      const summary = sharedCartSummary({ status, requested: 0, added: 0, soldOut: 0, needsSize: 0, failed: 0, lines: [] }, 'tr');
      expect(summary.ok).toBe(false);
      expect(summary.summary).toContain(text);
    }
  });
});
