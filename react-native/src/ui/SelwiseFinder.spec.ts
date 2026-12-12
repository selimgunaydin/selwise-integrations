import { createElement as h, type ElementType, type ReactElement, type ReactNode } from 'react';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { Selwise } from '../client.js';
import { MemoryStorage } from '../core/storage.js';
import { SelwiseProvider } from '../react/context.js';
import type { SelwiseCartItem, SelwiseHost } from '../react/host.js';
import type { FinderStepRequest, FinderStepResponse } from '../vendor/finder-session.js';
import { controls } from './test/react-native.mock.js';
import { SelwiseFinder } from './SelwiseFinder.js';
import { resetSaid } from './host-hooks.js';

/**
 * The app's product finder: the storefront's flow, drawn natively, reported by name and never by answer.
 * The client under it is the real one; only the network is faked, and what it answers is the step
 * endpoint's own wire format.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const base = {
  sessionId: 'sess-1',
  finderId: 'f1',
  version: 1,
  selections: [],
  autoSkipped: [],
  currency: 'TRY',
};

const OPENING: FinderStepResponse = { ...base, step: 1, phase: 'opening', candidates: 100, opening: [{ id: 'men', label: 'Men' }], progress: { answered: 0, limit: 2 }, canShowResults: false, canGoBack: false };
const SIZE: FinderStepResponse = {
  ...base,
  step: 2,
  phase: 'question',
  candidates: 60,
  question: { id: 'size', facet: 'size', type: 'size_grid', label: 'Your size?', skippable: false, multiple: false, options: [{ value: 'eu_42', label: '42', count: 30, selected: false }] },
  progress: { answered: 0, limit: 2 },
  canShowResults: true,
  canGoBack: true,
};
const COLOR: FinderStepResponse = {
  ...SIZE,
  step: 3,
  selections: [{ question: 'size', facet: 'size', label: 'Your size?', values: ['42'] }],
  question: { id: 'color', facet: 'color', type: 'multi', label: 'Colours?', skippable: true, multiple: true, options: [{ value: 'black', label: 'Black', count: 10, selected: false }, { value: 'white', label: 'White', count: 8, selected: false }] },
};
const RESULTS: FinderStepResponse = {
  ...base,
  step: 4,
  phase: 'results',
  candidates: 9,
  progress: { answered: 2, limit: 2 },
  canShowResults: true,
  canGoBack: true,
  total: 9,
  productCard: null,
  products: [
    {
      unit: 'u-1',
      product: { id: 'A1', itemCode: 'A1', title: 'Leather sneaker', price: 329, currency: 'TRY', imageUrl: 'https://img.test/a.jpg', url: 'https://shop.test/a1', cartCode: 'A1-cart' },
      reasons: [{ kind: 'match', type: 'size', question: 'size', facet: 'size', label: 'Your size?', value: 'eu_42', valueLabel: '42' }, { kind: 'inferred', type: 'facet', question: 'material', facet: 'material', label: 'Material', value: 'Suede' }],
      size: { value: 'eu_42', label: '42', variantCode: 'A1-42' },
    },
  ],
};

let calls: Array<{ url: string; body: Record<string, any> | null }> = [];
let finders: unknown = [{ id: 'f1', version: 1, title: 'Find shoes', placements: [] }];
let script: Array<FinderStepResponse | { status: number }> = [];

function installFetch() {
  calls = [];
  (globalThis as { fetch?: unknown }).fetch = jest.fn(async (url: unknown, init?: { body?: unknown }) => {
    const href = String(url);
    const body = init && init.body ? (JSON.parse(String(init.body)) as Record<string, any>) : null;
    calls.push({ url: href, body });
    if (href.includes('/finders/')) {
      const next = script.shift();
      if (!next) return { ok: false, status: 500, text: async () => '' } as unknown as Response;
      if ('status' in next) return { ok: false, status: next.status, text: async () => '' } as unknown as Response;
      return { ok: true, status: 200, text: async () => JSON.stringify(next) } as unknown as Response;
    }
    const payload = href.includes('/config') ? { campaigns: [], widgets: [], finders, theme: {} } : {};
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) } as unknown as Response;
  });
}

const el = (name: string) => name as unknown as ElementType;
const live: Selwise[] = [];
const renderers: ReactTestRenderer[] = [];

async function startClient(): Promise<Selwise> {
  const selwise = new Selwise();
  live.push(selwise);
  await selwise.init({ siteKey: 'site-key', apiKey: 'api-key', apiUrl: 'https://api.test/api/v1', storage: new MemoryStorage(), flushIntervalMs: 0, reportIntegration: false });
  return selwise;
}

async function mount(client: Selwise, host: SelwiseHost, ...children: ReactNode[]): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(h(SelwiseProvider, { client, host }, ...children) as ReactElement);
  });
  renderers.push(renderer);
  await act(async () => {
    for (let i = 0; i < 40; i += 1) await Promise.resolve();
  });
  return renderer;
}

const textOf = (node: ReactTestInstance): string => node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
const texts = (renderer: ReactTestRenderer) => renderer.root.findAllByType(el('Text')).map(textOf);
const press = async (node: ReactTestInstance) => {
  await act(async () => {
    (node.props as { onPress: () => void }).onPress();
    for (let i = 0; i < 40; i += 1) await Promise.resolve();
  });
};
const pressable = (renderer: ReactTestRenderer, label: string, pick: 'first' | 'last' = 'last') => {
  const all = renderer.root.findAllByType(el('Pressable')).filter((node) => textOf(node).includes(label));
  const target = pick === 'first' ? all[0] : all[all.length - 1];
  if (!target) throw new Error(`no button "${label}" among ${texts(renderer).join(' | ')}`);
  return target;
};
const pressByText = (renderer: ReactTestRenderer, label: string, pick: 'first' | 'last' = 'last') => press(pressable(renderer, label, pick));
const steps = (): FinderStepRequest[] => calls.filter((call) => call.url.includes('/finders/')).map((call) => call.body as FinderStepRequest);
const eventsOf = (name: string) =>
  calls
    .filter((call) => call.url.includes('/events/batch'))
    .flatMap((call) => (call.body as { events: Array<Record<string, any>> }).events)
    .filter((event) => event['name'] === name);

beforeEach(() => {
  finders = [{ id: 'f1', version: 1, title: 'Find shoes', placements: [] }];
  script = [];
  controls.reset();
  resetSaid();
  installFetch();
});

afterEach(async () => {
  for (const renderer of renderers.splice(0)) await act(async () => renderer.unmount());
  await Promise.all(live.splice(0).map((selwise) => selwise.destroy().catch(() => undefined)));
  delete (globalThis as { fetch?: unknown }).fetch;
});

describe('SelwiseFinder', () => {
  it('draws nothing, and asks for nothing, when the channel has no live finder', async () => {
    finders = [];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder));
    expect(texts(renderer)).toEqual([]);
    expect(steps()).toEqual([]);
  });

  it('draws the starter card, and starts no session until it is pressed', async () => {
    script = [OPENING];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder));
    expect(texts(renderer)).toEqual(['Find shoes', 'Answer a few questions and we’ll pick products for you.', 'Start']);
    expect(steps()).toEqual([]);
    await pressByText(renderer, 'Start');
    expect(steps()).toEqual([{ action: 'start' }]);
    expect(texts(renderer)).toContain('Men');
  });

  it('draws the merchant\'s welcome line, reworded phrases and accent colour', async () => {
    finders = [{ id: 'f1', version: 1, title: 'Find shoes', welcome: 'Three questions.', ui: { start: 'Hadi' }, look: { colors: { brand: '#c2410c' } }, placements: [] }];
    script = [OPENING];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder));
    expect(texts(renderer)).toEqual(['Find shoes', 'Three questions.', 'Hadi']);
    const start = pressable(renderer, 'Hadi');
    expect(JSON.stringify(start.props.style)).toContain('#c2410c');
    await press(start);
    expect(texts(renderer)).toContain('Three questions.');
  });

  it('a floating launcher waits for its delay, keeps its icon, and is an icon alone when the phone\'s layer says so', async () => {
    jest.useFakeTimers();
    try {
      finders = [{ id: 'f1', version: 1, title: 'T', look: { launcher: { iconOnly: true } }, placements: [{ id: 'l', kind: 'floating', label: 'Pick', icon: 'gift', corner: 'bottom_left', delaySeconds: 3 }] }];
      const renderer = await mount(await startClient(), {}, h(SelwiseFinder, { variant: 'floating' }));
      expect(renderer.root.findAllByType(el('Pressable'))).toHaveLength(0);
      await act(async () => {
        jest.advanceTimersByTime(3100);
      });
      const launcher = renderer.root.findAllByType(el('Pressable'))[0]!;
      expect(texts(renderer)).toEqual(['❖']);
      expect(launcher.props.accessibilityLabel).toBe('Pick');
    } finally {
      jest.useRealTimers();
    }
  });

  it('says it was drawn once, as an impression on the finder', async () => {
    const client = await startClient();
    await mount(client, {}, h(SelwiseFinder, { variant: 'button' }));
    await client.flush();
    const impressions = eventsOf('impression').filter((event) => event['entityType'] === 'finder');
    expect(impressions).toHaveLength(1);
    expect(impressions[0]).toMatchObject({ entityId: 'f1', metadata: { impressionBasis: 'drawn', surface: 'button' } });
  });

  it('runs the questions: opening, a size answers at once, a multiple choice by Continue, with the progress and the count', async () => {
    script = [OPENING, SIZE, COLOR, RESULTS];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder));
    await pressByText(renderer, 'Start');
    await pressByText(renderer, 'Men');
    expect(texts(renderer)).toEqual(expect.arrayContaining(['Your size?', 'Question 1 of 2 · 60 matching products']));
    await pressByText(renderer, '42');
    expect(steps()[2]).toEqual({ action: 'answer', question: 'size', values: ['eu_42'], sessionId: 'sess-1' });
    expect(texts(renderer)).toContain('42 ×');
    await pressByText(renderer, 'Black');
    await pressByText(renderer, 'Continue');
    expect(steps()[3]).toEqual({ action: 'answer', question: 'color', values: ['black'], sessionId: 'sess-1' });
    expect(texts(renderer)).toContain('Picked for you');
  });

  it('"Back" to a size answered at once draws the answer the server recalls as picked', async () => {
    const recalled: FinderStepResponse = { ...SIZE, step: 4, question: { ...SIZE.question!, options: [{ value: 'eu_42', label: '42', count: 30, selected: true }] } };
    script = [OPENING, SIZE, COLOR, recalled];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder));
    await pressByText(renderer, 'Start');
    await pressByText(renderer, 'Men');
    await pressByText(renderer, '42');
    await pressByText(renderer, 'Back');
    expect(steps()[3]).toEqual({ action: 'back', sessionId: 'sess-1' });
    expect((pressable(renderer, '42').props as { accessibilityState: { selected: boolean } }).accessibilityState.selected).toBe(true);
  });

  it('draws the merchant\'s own picture on an option that has one, and leaves the others as they were', async () => {
    const pictured: FinderStepResponse = {
      ...COLOR,
      question: { ...COLOR.question!, options: [{ value: 'black', label: 'Okyanus', count: 10, selected: false, image: 'https://img.test/black.png' }, { value: 'white', label: 'White', count: 8, selected: false }] },
    };
    script = [OPENING, SIZE, pictured];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder));
    await pressByText(renderer, 'Start');
    await pressByText(renderer, 'Men');
    await pressByText(renderer, '42');
    const uris = renderer.root.findAllByType(el('Image')).map((node) => (node.props as { source?: { uri?: string } }).source?.uri);
    expect(uris).toContain('https://img.test/black.png');
    expect(pressable(renderer, 'Okyanus').findAllByType(el('Image'))).toHaveLength(1);
    expect(pressable(renderer, 'White').findAllByType(el('Image'))).toHaveLength(0);
  });

  it('words the reasons in the shopper’s language and shows a card for each product', async () => {
    script = [RESULTS];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder, { finderId: 'f1' }));
    await pressByText(renderer, 'Start');
    const all = texts(renderer);
    expect(all).toContain('✓ Size 42 is in stock');
    expect(all).toContain('≈ Suede (from the product information)');
    expect(all.join(' ')).toContain('Leather sneaker');
  });

  it('draws "See all in the store" only when the dashboard named the store\'s list page, and hands it to the host\'s router', async () => {
    script = [RESULTS];
    const without = await mount(await startClient(), {}, h(SelwiseFinder, { finderId: 'f1' }));
    await pressByText(without, 'Start');
    expect(texts(without)).not.toContain('See all in the store');

    script = [{ ...RESULTS, listUrl: 'https://shop.test/erkek-ayakkabi?renk=siyah' }];
    const opened: Array<{ url: string; source?: string }> = [];
    const named = await mount(await startClient(), { navigate: async (target) => void opened.push({ url: target.url, source: target.source }) }, h(SelwiseFinder, { finderId: 'f1' }));
    await pressByText(named, 'Start');
    expect(texts(named)).toContain('See all in the store');
    await pressByText(named, 'See all in the store');
    expect(opened).toEqual([{ url: 'https://shop.test/erkek-ayakkabi?renk=siyah', source: 'finder' }]);
  });

  it('adds the size the shopper picked by that row’s own code, tells the app it was the finder, and reports it', async () => {
    script = [RESULTS];
    const added: SelwiseCartItem[] = [];
    const client = await startClient();
    const renderer = await mount(
      client,
      {
        addToCart: async (item) => {
          added.push(item);
          return { success: true };
        },
      },
      h(SelwiseFinder)
    );
    await pressByText(renderer, 'Start');
    await pressByText(renderer, 'Add to cart', 'last');
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ code: 'A1-42', quantity: 1, source: 'finder' });
    await client.flush();
    expect(eventsOf('add_to_cart').filter((event) => event['entityType'] === 'finder')[0]).toMatchObject({
      entityId: 'f1',
      metadata: { productItemCode: 'A1', position: 0, size: 'eu_42', variantCode: 'A1-42' },
    });
  });

  it('writes the funnel by name and never the answer', async () => {
    script = [OPENING, SIZE, COLOR, RESULTS];
    const client = await startClient();
    const renderer = await mount(client, {}, h(SelwiseFinder));
    await pressByText(renderer, 'Start');
    await pressByText(renderer, 'Men');
    await pressByText(renderer, '42');
    await pressByText(renderer, 'Skip');
    await client.flush();
    const names = calls
      .filter((call) => call.url.includes('/events/batch'))
      .flatMap((call) => (call.body as { events: Array<Record<string, any>> }).events)
      .filter((event) => event['entityType'] === 'finder')
      .map((event) => event['name']);
    expect(names).toEqual(expect.arrayContaining(['finder_started', 'finder_answered', 'finder_results']));
    const answered = eventsOf('finder_answered')[0];
    expect(answered?.metadata).toMatchObject({ question: 'size', kind: 'answer' });
    expect(JSON.stringify(answered)).not.toContain('eu_42');
  });

  it('says it could not load, and the retry repeats the step', async () => {
    script = [{ status: 503 }, OPENING];
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder));
    await pressByText(renderer, 'Start');
    expect(texts(renderer)).toContain('We couldn’t load the products right now');
    await pressByText(renderer, 'Try again');
    expect(texts(renderer)).toContain('Men');
  });

  it('is opened by the host’s own button when it draws nothing itself, and tells it when it was closed', async () => {
    script = [OPENING];
    const onClose = jest.fn();
    const renderer = await mount(await startClient(), {}, h(SelwiseFinder, { variant: 'none', open: true, onClose }));
    expect(texts(renderer)).toContain('Men');
    await press(renderer.root.findAllByType(el('Pressable')).find((node) => node.props.accessibilityLabel === 'Close') as ReactTestInstance);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('draws only a finder the dashboard offers on this screen, unless the host named one', async () => {
    finders = [{ id: 'f1', version: 1, title: 'Find shoes', placements: [{ id: 'p', kind: 'inline', pageTypes: ['product'] }] }];
    const client = await startClient();
    client.setScreen('app://home', { pageType: 'home' });
    expect(texts(await mount(client, {}, h(SelwiseFinder)))).toEqual([]);
    expect(texts(await mount(client, {}, h(SelwiseFinder, { finderId: 'f1' })))).toContain('Find shoes');
    client.setScreen('app://product', { pageType: 'product' });
    expect(texts(await mount(client, {}, h(SelwiseFinder)))).toContain('Find shoes');
  });
});
