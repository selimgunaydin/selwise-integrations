import { createElement as h } from 'react';
import { RecommendationStrip } from './RecommendationStrip.js';
import { resetSaid } from './host-hooks.js';
import {
  el,
  eventsOf,
  flat,
  mount,
  press,
  product,
  recordingHost,
  resetHarness,
  startClient,
  strip,
  teardownHarness,
  textOf,
  texts,
} from './test/strip-harness.js';

/**
 * Shop the Look on a phone: the picture drawn whole, each point at its fraction
 * of it, the product's card in a sheet, and "add all" asking the sizes in one
 * sheet. The client under it is the real one; only the network is faked.
 */

beforeEach(() => {
  resetHarness();
  resetSaid();
});
afterEach(teardownHarness);

const JACKET = product('JK-1', {
  title: 'Wool jacket',
  variants: [
    { variantCode: 'JK-S', size: 'S', inStock: true },
    { variantCode: 'JK-M', size: 'M', inStock: true },
    { variantCode: 'JK-L', size: 'L', inStock: false },
  ],
});
const BAG = product('BG-1', { title: 'Leather bag' });
const SCARF = product('SC-1', { title: 'Scarf', inStock: false, variants: [{ variantCode: 'SC-1', size: 'ONE', inStock: false }] });

const VIEW = {
  boards: [
    {
      id: 'b1',
      imageUrl: 'https://cdn.example.com/look.jpg',
      width: 800,
      height: 1000,
      alt: 'Autumn look',
      hotspots: [
        { id: 'p1', x: 0.4237, y: 0.3, label: 'The jacket', itemCode: 'JK-1' },
        { id: 'p2', x: 0.8, y: 0.8, label: null, itemCode: 'BG-1' },
      ],
    },
    {
      id: 'b2',
      imageUrl: 'https://cdn.example.com/look2.jpg',
      width: 1000,
      height: 1000,
      alt: null,
      hotspots: [{ id: 'q1', x: 0.5, y: 0.5, label: null, itemCode: 'SC-1' }],
    },
  ],
};

const WIDGET = { id: 'w-1', title: 'Shop the look', displayType: 'shop_look', strategy: 'shop_the_look', slidesPerViewMobile: 2, slideGap: 10, ctaMode: 'add_to_cart' };

async function drawn(list = [JACKET, BAG, SCARF], view: unknown = VIEW, host = recordingHost(), card: Record<string, unknown> | null = null) {
  const client = await startClient();
  const renderer = await mount(client, host.host, h(RecommendationStrip, { strip: { ...strip(WIDGET, list, card), shopLook: view as never } }));
  return { client, renderer, ...host };
}

describe('the board', () => {
  it('draws the picture whole at its own ratio and puts each point at its fraction, in percent', async () => {
    const { renderer } = await drawn();
    const box = renderer.root.findByProps({ testID: 'selwise-shop-look-board-b1' });
    expect(flat(box.props.style)).toMatchObject({ aspectRatio: 800 / 1000, position: 'relative' });
    const point = renderer.root.findByProps({ testID: 'selwise-shop-look-point-p1' });
    expect(flat(point.props.style)).toMatchObject({ left: '42.37%', top: '30%', position: 'absolute' });
  });

  it('draws one board at a time and switches with its pager', async () => {
    const { renderer } = await drawn();
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-board-b2' })).toHaveLength(0);
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-pager-1' }));
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-board-b2' })).toHaveLength(1);
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-board-b1' })).toHaveLength(0);
  });

  it('is the plain grid for a strip that is not shop_the_look, or an answer with no boards', async () => {
    const client = await startClient();
    const host = recordingHost();
    const notLook = await mount(client, host.host, h(RecommendationStrip, { strip: { ...strip({ ...WIDGET, strategy: 'trending' }, [JACKET, BAG]), shopLook: VIEW as never } }));
    expect(notLook.root.findAllByProps({ testID: 'selwise-shop-look' })).toHaveLength(0);
    const none = await drawn([JACKET, BAG], null);
    expect(none.renderer.root.findAllByProps({ testID: 'selwise-shop-look' })).toHaveLength(0);
  });
});

describe('a point', () => {
  it('opens the product card in a sheet, reports the click with the board and the point', async () => {
    const { renderer, client } = await drawn();
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-sheet' })).toHaveLength(0);
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-point-p1' }));
    const sheet = renderer.root.findByProps({ testID: 'selwise-shop-look-sheet' });
    expect(textOf(sheet)).toContain('The jacket');
    expect(textOf(sheet)).toContain('Wool jacket');
    await client.flush();
    expect(eventsOf('product_click')[0]).toMatchObject({
      entityId: 'w-1',
      productItemCode: 'JK-1',
      metadata: { widgetId: 'w-1', boardId: 'b1', hotspotId: 'p1' },
    });
  });

  it('closes with the close button', async () => {
    const { renderer } = await drawn();
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-point-p2' }));
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-sheet' }).findAllByProps({ accessibilityRole: 'button', accessibilityLabel: 'Kapat' })[0]!);
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-sheet' })).toHaveLength(0);
  });

  it('keeps a sold-out product on its picture, dimmed, and says so', async () => {
    const { renderer } = await drawn();
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-pager-1' }));
    const dot = renderer.root.findByProps({ testID: 'selwise-shop-look-point-q1' }).findByProps({ testID: 'selwise-shop-look-dot' });
    expect(flat(dot.props.style)).toMatchObject({ opacity: 0.55 });
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-point-q1' }));
    expect(textOf(renderer.root.findByProps({ testID: 'selwise-shop-look-sheet' }))).toContain('Tükendi');
  });
});

describe('add all', () => {
  it('asks every size in one sheet, adds each line with its chosen code in order, and reports each add and the press', async () => {
    const { renderer, added, client } = await drawn();
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-add-all' }));
    const sheet = () => renderer.root.findByProps({ testID: 'selwise-variant-lines-sheet' });
    // The bag has no options and is not asked; the jacket is.
    expect(renderer.root.findAllByProps({ testID: 'selwise-variant-line-BG-1' })).toHaveLength(0);
    const confirm = () => sheet().findAllByType(el('Pressable')).find((node) => textOf(node) === 'Hepsini sepete ekle')!;
    expect(confirm().props.disabled).toBe(true);
    await press(sheet().findByProps({ testID: 'selwise-variant-line-JK-1' }).findAllByProps({ accessibilityRole: 'radio' })[1]!);
    expect(confirm().props.disabled).toBe(false);
    await press(confirm());
    await client.flush();
    expect(added.map((item) => [item.code, item.surfaceId])).toEqual([
      ['JK-M', 'w-1'],
      ['BG-1', 'w-1'],
    ]);
    expect(texts(renderer)).toContain('2/2 ürün sepete eklendi');
    expect(eventsOf('cart_add_all')[0]).toMatchObject({ entityId: 'w-1', metadata: { requested: 2, added: 2, failed: 0, needsSize: 0, boardId: 'b1' } });
    expect(eventsOf('add_to_cart').map((event) => event['productItemCode'])).toEqual(['JK-1', 'BG-1']);
  });

  it('adds nothing and says nothing when the sheet is closed', async () => {
    const { renderer, added } = await drawn();
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-add-all' }));
    await press(renderer.root.findByProps({ testID: 'selwise-variant-lines-sheet' }).findAllByProps({ accessibilityRole: 'button', accessibilityLabel: 'Kapat' })[0]!);
    expect(added).toHaveLength(0);
    expect(eventsOf('cart_add_all')).toHaveLength(0);
  });

  it('is not offered where the host has no basket, or on a board holding one product', async () => {
    const bare = recordingHost();
    delete (bare.host as { addToCart?: unknown }).addToCart;
    const { renderer } = await drawn([JACKET, BAG, SCARF], VIEW, bare);
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-add-all' })).toHaveLength(0);
    const second = await drawn();
    await press(second.renderer.root.findByProps({ testID: 'selwise-shop-look-pager-1' }));
    expect(second.renderer.root.findAllByProps({ testID: 'selwise-shop-look-add-all' })).toHaveLength(0);
  });
});

describe('the look', () => {
  const styled = (style: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({ ...VIEW, boards: VIEW.boards.map((board) => ({ ...board, ...extra })), style });
  const dotOf = (renderer: Awaited<ReturnType<typeof drawn>>['renderer'], id = 'p1') =>
    flat(renderer.root.findByProps({ testID: `selwise-shop-look-point-${id}` }).findByProps({ testID: 'selwise-shop-look-dot' }).props.style);

  it('draws the brand circle at 22pt when the look is empty', async () => {
    const { renderer } = await drawn();
    expect(dotOf(renderer)).toMatchObject({ width: 22, height: 22, borderRadius: 11, borderWidth: 2 });
    // It pulses by default (a still dot on a photograph is not seen as something to press) and has a shadow.
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-pulse' }).length).toBeGreaterThan(0);
    expect(dotOf(renderer)).toMatchObject({ shadowOpacity: 0.35 });
  });

  it('draws the size, colours and shape the merchant chose; a hit area is never under 44pt', async () => {
    const { renderer } = await drawn([JACKET, BAG, SCARF], styled({ hotspotSize: 30, hotspotColor: '#ff0066', hotspotIconColor: '#000000', hotspotShape: 'ring' }));
    expect(dotOf(renderer)).toMatchObject({ width: 30, height: 30, backgroundColor: 'transparent', borderColor: '#ff0066', borderWidth: 3 });
    expect(flat(renderer.root.findByProps({ testID: 'selwise-shop-look-point-p1' }).props.style)).toMatchObject({ width: 44, height: 44 });
    const small = await drawn([JACKET, BAG, SCARF], styled({ hotspotSize: 12 }));
    expect(flat(small.renderer.root.findByProps({ testID: 'selwise-shop-look-point-p1' }).props.style)).toMatchObject({ width: 44, marginLeft: -22 });
  });

  it('numbers the points of the number shape and crosses the plus', async () => {
    const numbered = await drawn([JACKET, BAG, SCARF], styled({ hotspotShape: 'number' }));
    expect(texts(numbered.renderer)).toEqual(expect.arrayContaining(['1', '2']));
    const plus = await drawn([JACKET, BAG, SCARF], styled({ hotspotShape: 'plus' }));
    expect(plus.renderer.root.findByProps({ testID: 'selwise-shop-look-point-p1' }).findAllByType(el('View')).length).toBeGreaterThanOrEqual(3);
  });

  it('pulses an in-stock point, unless the system asks for less motion', async () => {
    const pulsing = await drawn([JACKET, BAG, SCARF], styled({ hotspotAnimation: 'pulse' }));
    expect(pulsing.renderer.root.findAllByProps({ testID: 'selwise-shop-look-pulse' }).length).toBeGreaterThan(0);
    const { controls } = await import('./test/react-native.mock.js');
    controls.reduceMotion = true;
    const still = await drawn([JACKET, BAG, SCARF], styled({ hotspotAnimation: 'pulse' }));
    expect(still.renderer.root.findAllByProps({ testID: 'selwise-shop-look-pulse' })).toHaveLength(0);
  });

  it('reads the phone layer, since an app is always a phone', async () => {
    const { renderer } = await drawn([JACKET, BAG, SCARF], styled({ hotspotSize: 22, mobile: { hotspotSize: 36 } }));
    expect(dotOf(renderer)).toMatchObject({ width: 36 });
  });

  it('sizes and aligns the board, rounds its picture and draws its title on the chosen side', async () => {
    const { renderer } = await drawn([JACKET, BAG, SCARF], styled({ boardMaxWidth: 300, boardAlign: 'end', boardRadius: 16, boardTitlePosition: 'above' }, { title: 'Autumn' }));
    const box = renderer.root.findByProps({ testID: 'selwise-shop-look-board-b1' });
    expect(flat(box.props.style)).toMatchObject({ maxWidth: 300, alignSelf: 'flex-end' });
    expect(texts(renderer)).toContain('Autumn');
    expect(box.props.accessibilityLabel).toBe('Autumn, 1 / 2');
    const shop = renderer.root.findByProps({ testID: 'selwise-shop-look' });
    const order = shop.children.map((child) => (typeof child === 'string' ? '' : String((child.props as { testID?: string }).testID ?? '')));
    expect(order.indexOf('selwise-shop-look-title')).toBeLessThan(order.indexOf('selwise-shop-look-board-b1'));
  });

  it('turns the board with arrows and a counter, or both, as the look asks', async () => {
    const arrows = await drawn([JACKET, BAG, SCARF], styled({ pagerStyle: 'arrows' }));
    expect(arrows.renderer.root.findAllByProps({ testID: 'selwise-shop-look-pager-0' })).toHaveLength(0);
    expect(textOf(arrows.renderer.root.findByProps({ testID: 'selwise-shop-look-counter' }))).toBe('1 / 2');
    await press(arrows.renderer.root.findByProps({ testID: 'selwise-shop-look-next' }));
    expect(arrows.renderer.root.findAllByProps({ testID: 'selwise-shop-look-board-b2' })).toHaveLength(1);
    expect(textOf(arrows.renderer.root.findByProps({ testID: 'selwise-shop-look-counter' }))).toBe('2 / 2');
    await press(arrows.renderer.root.findByProps({ testID: 'selwise-shop-look-next' }));
    expect(arrows.renderer.root.findAllByProps({ testID: 'selwise-shop-look-board-b1' })).toHaveLength(1);
    const both = await drawn([JACKET, BAG, SCARF], styled({ pagerStyle: 'both' }));
    expect(both.renderer.root.findAllByProps({ testID: 'selwise-shop-look-pager-1' })).toHaveLength(1);
    expect(both.renderer.root.findAllByProps({ testID: 'selwise-shop-look-prev' })).toHaveLength(1);
  });

  it('says "tap the dots" until a point is opened, only when asked', async () => {
    expect((await drawn()).renderer.root.findAllByProps({ testID: 'selwise-shop-look-hint' })).toHaveLength(0);
    const { renderer } = await drawn([JACKET, BAG, SCARF], styled({ hotspotHint: true }));
    expect(textOf(renderer.root.findByProps({ testID: 'selwise-shop-look-hint' }))).toContain('dokunun');
    await press(renderer.root.findByProps({ testID: 'selwise-shop-look-point-p1' }));
    expect(renderer.root.findAllByProps({ testID: 'selwise-shop-look-hint' })).toHaveLength(0);
  });
});
