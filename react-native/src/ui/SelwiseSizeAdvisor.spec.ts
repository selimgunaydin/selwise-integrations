import { createElement as h, type ElementType, type ReactElement, type ReactNode } from 'react';
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';
import { Selwise } from '../client.js';
import { MemoryStorage } from '../core/storage.js';
import { SelwiseProvider } from '../react/context.js';
import type { SelwiseCartItem, SelwiseHost } from '../react/host.js';
import { controls } from './test/react-native.mock.js';
import { SelwiseSizeAdvisor } from './SelwiseSizeAdvisor.js';
import { resetSaid } from './host-hooks.js';

/**
 * The app's "Find my size": the same advice the storefront's window gives, drawn natively, reported by
 * name and never by measurement. The client under it is the real one; only the network is faked.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CHART = {
  chart: {
    id: 'chart-1',
    name: 'Tee',
    system: 'letter',
    rows: [
      { label: 'S', heightCm: [160, 170], weightKg: [55, 65] },
      { label: 'M', heightCm: [170, 178], weightKg: [65, 75] },
      { label: 'L', heightCm: [178, 186], weightKg: [75, 85] },
    ],
  },
  fit: null,
  sizes: [
    { size: 'S', variantCode: 'v-s', inStock: true },
    { size: 'M', variantCode: 'v-m', inStock: false },
    { size: 'L', variantCode: 'v-l', inStock: true },
  ],
  product: { code: 'TEE', category: 'Giyim > Erkek' },
};

let calls: Array<{ url: string; body: Record<string, unknown> | null }> = [];
let sizeAdvisor: unknown = { enabled: true, selector: null, fallbackSelectors: [], position: 'after' };
let sizeChart: unknown = CHART;

function installFetch() {
  calls = [];
  (globalThis as { fetch?: unknown }).fetch = jest.fn(async (url: unknown, init?: { body?: unknown }) => {
    const href = String(url);
    calls.push({ url: href, body: init && init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : null });
    let payload: unknown = {};
    if (href.includes('/size-chart')) payload = sizeChart;
    else if (href.includes('/config')) payload = { campaigns: [], widgets: [], sizeAdvisor, theme: {} };
    return { ok: true, status: 200, text: async () => JSON.stringify(payload) } as unknown as Response;
  });
}

const el = (name: string) => name as unknown as ElementType;
const live: Selwise[] = [];
const renderers: ReactTestRenderer[] = [];

async function startClient(): Promise<Selwise> {
  const selwise = new Selwise();
  live.push(selwise);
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

async function mount(client: Selwise, host: SelwiseHost, ...children: ReactNode[]): Promise<ReactTestRenderer> {
  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(h(SelwiseProvider, { client, host }, ...children) as ReactElement);
  });
  renderers.push(renderer);
  await act(async () => {
    for (let i = 0; i < 30; i += 1) await Promise.resolve();
  });
  return renderer;
}

const textOf = (node: ReactTestInstance): string =>
  node.children.map((child) => (typeof child === 'string' ? child : textOf(child))).join('');
const texts = (renderer: ReactTestRenderer) => renderer.root.findAllByType(el('Text')).map(textOf);
const press = async (node: ReactTestInstance) => {
  await act(async () => {
    (node.props as { onPress: () => void }).onPress();
  });
};
const pressByText = (renderer: ReactTestRenderer, label: string) => {
  // The window's own submit shares the opener's label; the later one is the one on top.
  const target = renderer.root.findAllByType(el('Pressable')).filter((node) => textOf(node) === label).pop();
  if (!target) throw new Error(`no button "${label}" among ${texts(renderer).join(' | ')}`);
  return press(target);
};
const type = async (renderer: ReactTestRenderer, label: string, value: string) => {
  const input = renderer.root.findAllByType(el('TextInput')).find((node) => node.props.accessibilityLabel === label);
  if (!input) throw new Error(`no field "${label}"`);
  await act(async () => {
    (input.props as { onChangeText: (value: string) => void }).onChangeText(value);
  });
};
const eventsOf = (name: string) =>
  calls
    .filter((call) => call.url.includes('/events/batch'))
    .flatMap((call) => (call.body as { events: Array<Record<string, unknown>> }).events)
    .filter((event) => event['name'] === name);

beforeEach(() => {
  sizeAdvisor = { enabled: true, selector: null, fallbackSelectors: [], position: 'after' };
  sizeChart = CHART;
  controls.reset();
  resetSaid();
  installFetch();
});

afterEach(async () => {
  for (const renderer of renderers.splice(0)) await act(async () => renderer.unmount());
  await Promise.all(live.splice(0).map((selwise) => selwise.destroy().catch(() => undefined)));
  delete (globalThis as { fetch?: unknown }).fetch;
});

describe('SelwiseSizeAdvisor', () => {
  it('draws nothing until the channel switched it on', async () => {
    sizeAdvisor = { enabled: false };
    const client = await startClient();
    const renderer = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'TEE' }));
    expect(texts(renderer)).toEqual([]);
    expect(calls.some((call) => call.url.includes('/size-chart'))).toBe(false);
  });

  it('draws nothing for a product no chart serves, or one with a single size', async () => {
    sizeChart = { chart: null, fit: null, sizes: [], product: null };
    const client = await startClient();
    const none = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'MUG' }));
    expect(texts(none)).toEqual([]);
    sizeChart = { ...CHART, sizes: CHART.sizes.slice(0, 1) };
    const one = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'MUG2' }));
    expect(texts(one)).toEqual([]);
  });

  it('asks for the product’s chart by code, with the button drawn in the shopper’s words', async () => {
    const client = await startClient();
    const renderer = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'TEE 1' }));
    expect(texts(renderer)).toEqual(['Find my size']);
    const request = calls.find((call) => call.url.includes('/size-chart'))!;
    expect(new URL(request.url).searchParams.get('code')).toBe('TEE 1');
  });

  it('advises, offers the closest size in stock when the advised one is sold out, adds it and reports names only', async () => {
    const client = await startClient();
    const added: SelwiseCartItem[] = [];
    const onAdded = jest.fn();
    const host: SelwiseHost = {
      addToCart: (item) => {
        added.push(item);
        return { success: true };
      },
    };
    const renderer = await mount(client, host, h(SelwiseSizeAdvisor, { sku: 'TEE', onAdded }));
    await pressByText(renderer, 'Find my size');
    await type(renderer, 'Height (cm)', '174');
    await type(renderer, 'Weight (kg)', '70');
    await pressByText(renderer, 'Suggest a size');
    const said = texts(renderer);
    expect(said).toEqual(expect.arrayContaining(['Size M fits you best', 'Size M is sold out.']));
    expect(said.join(' ')).toContain('The closest size in stock is L');

    await pressByText(renderer, 'Add size L to cart');
    expect(added).toEqual([{ code: 'v-l', quantity: 1, source: 'size_advisor' }]);
    expect(onAdded).toHaveBeenCalledWith('L');

    await client.flush();
    // The press is counted when the window opens (once), then the advice, then the add.
    expect(eventsOf('size_advice_opened')).toHaveLength(1);
    expect(eventsOf('size_advice_opened')[0]).toMatchObject({ entityId: 'chart-1', metadata: { productItemCode: 'TEE' } });
    expect(eventsOf('size_advice_shown')).toHaveLength(1);
    expect(eventsOf('size_advice_added')[0]).toMatchObject({
      entityId: 'chart-1',
      metadata: { size: 'M', inStock: false, addedSize: 'L', productItemCode: 'TEE', category: 'Giyim > Erkek' },
    });
    const wire = JSON.stringify(calls.filter((call) => call.url.includes('/events/batch')).map((call) => call.body));
    // The height as a number of its own: a bare "174" is also, by chance, a run of hex digits inside a random request id.
    expect(wire).not.toMatch(/\b174\b|"weightKg"|"heightCm"/);
  });

  it('asks for the missing measurement instead of guessing, and offers no add without a basket', async () => {
    const client = await startClient();
    const renderer = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'TEE' }));
    await pressByText(renderer, 'Find my size');
    await type(renderer, 'Height (cm)', '174');
    await pressByText(renderer, 'Suggest a size');
    expect(texts(renderer)).toContain('Still missing: Weight');
    await type(renderer, 'Weight (kg)', '70');
    await pressByText(renderer, 'Suggest a size');
    expect(texts(renderer).some((line) => line.startsWith('Add size'))).toBe(false);
  });

  it('tells a number past the bounds and text that is no number from a blank field, as the storefront does', async () => {
    const client = await startClient();
    const renderer = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'TEE' }));
    await pressByText(renderer, 'Find my size');
    await type(renderer, 'Height (cm)', '250');
    await type(renderer, 'Weight (kg)', 'abc');
    await pressByText(renderer, 'Suggest a size');
    const said = texts(renderer);
    expect(said).toContain('Height must be between 40 and 230.');
    expect(said).toContain('Weight: please type a number (for example 65).');
    expect(said.some((line) => line.startsWith('Still missing'))).toBe(false);
  });

  describe('what the merchant set in the dashboard', () => {
    it('draws the merchant’s words and the button’s look (kind, colours, radius, full width)', async () => {
      sizeAdvisor = {
        enabled: true,
        texts: { button: 'Bedenim hangisi?', title: 'Doğru bedeni bulalım', submit: 'Hesapla' },
        look: { button: { kind: 'solid', fullWidth: true, radius: 14, backgroundColor: '#aa3300', textColor: '#ffffff', icon: 'ruler' } },
      };
      const client = await startClient();
      const renderer = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'TEE' }));
      expect(texts(renderer)).toEqual(['\u{1F4CF} Bedenim hangisi?']);
      const opener = renderer.root.findAllByType(el('Pressable'))[0]!;
      const style = ([] as Array<Record<string, unknown>>).concat(...[opener.props.style as Array<Record<string, unknown>>]);
      const flat = Object.assign({}, ...style);
      expect(flat).toMatchObject({ backgroundColor: '#aa3300', borderRadius: 14, alignSelf: 'stretch' });
      await pressByText(renderer, '\u{1F4CF} Bedenim hangisi?');
      expect(texts(renderer)).toEqual(expect.arrayContaining(['Doğru bedeni bulalım', 'Hesapla']));
    });

    it('draws a bottom sheet and the merchant’s transition for the window', async () => {
      sizeAdvisor = { enabled: true, look: { dialog: { mobilePresentation: 'sheet', animation: 'slide', backgroundColor: '#101820', textColor: '#ffffff' } } };
      const client = await startClient();
      const renderer = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'TEE' }));
      await pressByText(renderer, 'Find my size');
      const modal = renderer.root.findByType(el('Modal'));
      expect(modal.props.animationType).toBe('slide');
      const card = renderer.root.findAll((node) => node.props.accessibilityViewIsModal === true)[0]!;
      const flat = Object.assign({}, ...(card.props.style as Array<Record<string, unknown> | null>).filter(Boolean));
      expect(flat).toMatchObject({ backgroundColor: '#101820', borderBottomLeftRadius: 0 });
    });

    it('uses the phone layer of the look (an app is always a phone)', async () => {
      sizeAdvisor = { enabled: true, look: { button: { radius: 4 } }, devices: { mobile: { button: { radius: 20 } } } };
      const client = await startClient();
      const renderer = await mount(client, {}, h(SelwiseSizeAdvisor, { sku: 'TEE' }));
      const opener = renderer.root.findAllByType(el('Pressable'))[0]!;
      const flat = Object.assign({}, ...(opener.props.style as Array<Record<string, unknown> | null>).filter(Boolean));
      expect(flat.borderRadius).toBe(20);
    });
  });
});
