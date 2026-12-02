import { createElement as h } from 'react';
import { SelwiseSlot } from './SelwiseSlot.js';
import { SelwiseSurfaces } from './SelwiseSurfaces.js';
import { campaign, eventsOf, goTo, mount, press, recordingHost, resetWorld, settle, startClient, teardown, texts, world } from './test/campaign-harness.js';
import { Share, controls } from './test/react-native.mock.js';
import { RENDERED_SURFACE_TYPES } from './visibility.js';
import { appWidgetPlacement } from '../vendor/app-placement.js';

beforeEach(() => {
  resetWorld();
  Share.shared.length = 0;
  Share.answer = 'sharedAction';
  controls.linkingOpened.length = 0;
});
afterEach(teardown);

const BASKET = 'app://basket';
const LINES = [
  { code: '101', quantity: 3 },
  { code: '102', quantity: 1 },
];

async function draw(shareCart: Record<string, unknown> | undefined, content: Record<string, unknown> = { text: 'Aynı ürünler sepetine eklenir' }) {
  world.campaigns = [campaign('share-1', 'share_cart', { content })];
  const client = await startClient();
  const renderer = await mount(
    client,
    recordingHost().host,
    h(SelwiseSurfaces, shareCart ? { shareCart: shareCart as never } : {}),
    h(SelwiseSlot, { screen: BASKET, slot: 'basket-under-items' })
  );
  await goTo(client, BASKET, { pageType: 'cart' });
  await settle();
  return { client, renderer };
}

const buttons = (renderer: Awaited<ReturnType<typeof draw>>['renderer']) => renderer.root.findAll((node) => node.props?.testID === 'selwise-button-buttonText' || String(node.props?.testID ?? '').includes('button'));

describe('the share-basket button in the app', () => {
  it('is a drawn type placed in a point of the basket screen', () => {
    expect(RENDERED_SURFACE_TYPES.has('share_cart')).toBe(true);
    expect(appWidgetPlacement('share_cart')).toMatchObject({ mode: 'slot', slot: 'required', defaultSlot: 'basket-under-items' });
  });

  it('is drawn with the dictionary\'s words when the merchant left the button empty', async () => {
    const { renderer } = await draw({ baseUrl: 'https://m.myshop.com', getLines: () => LINES });
    expect(texts(renderer)).toContain('Share my basket');
  });

  it('is NOT drawn without the app\'s basket, and explain() says why', async () => {
    const { renderer, client } = await draw(undefined);
    expect(texts(renderer)).not.toContain('Share my basket');
    const reasons = (client.explain() as { reasons?: Array<{ reason: string }> } | Array<{ reason: string }>);
    const list = Array.isArray(reasons) ? reasons : (reasons.reasons ?? []);
    expect(JSON.stringify(list)).toContain('platform');
  });

  it('presses through Selwise.shareCart: the app\'s lines, ITS campaign, and the link to the share sheet', async () => {
    const { renderer, client } = await draw({ baseUrl: 'https://m.myshop.com', getLines: () => LINES });
    const flushed = jest.spyOn(client, 'track');
    const [button] = buttons(renderer);
    await press(button!);
    await settle();
    const post = world.calls.find((call) => call.method === 'POST' && call.url.includes('/shared-carts'));
    expect(post?.body).toEqual({ lines: [{ code: '101', quantity: 3 }, { code: '102', quantity: 1 }], campaignId: 'share-1' });
    expect(Share.shared).toEqual([{ message: 'https://m.myshop.com/?sw_cart=abcdefghjk' }]);
    expect(flushed).toHaveBeenCalledWith('cart_shared', expect.objectContaining({ entityType: 'campaign', entityId: 'share-1' }));
  });

  it('hands the link to the app\'s own share when it gives one, and says an empty basket aloud', async () => {
    const shared: string[] = [];
    const lines: Array<{ code: string; quantity: number }> = [];
    const { renderer } = await draw({ baseUrl: 'https://m.myshop.com', getLines: () => lines, share: (url: string) => void shared.push(url) });
    const [button] = buttons(renderer);
    await press(button!);
    expect(texts(renderer)).toContain('Your basket is empty');
    expect(shared).toEqual([]);
    lines.push({ code: '1', quantity: 1 });
    await press(button!);
    await settle();
    expect(shared).toEqual(['https://m.myshop.com/?sw_cart=abcdefghjk']);
    expect(Share.shared).toEqual([]);
  });

  it('a dismissed share sheet is not a share: the link was made, cart_shared was not written', async () => {
    Share.answer = 'dismissedAction';
    const { renderer, client } = await draw({ baseUrl: 'https://m.myshop.com', getLines: () => LINES });
    const flushed = jest.spyOn(client, 'track');
    const [button] = buttons(renderer);
    await press(button!);
    await settle();
    expect(Share.shared).toHaveLength(1);
    expect(flushed).not.toHaveBeenCalledWith('cart_shared', expect.anything());
    // …and nothing is said to the shopper who closed it.
    expect(texts(renderer)).not.toContain('Could not make the link');
  });

  it('hands the merchant\'s share title and message to the sheet', async () => {
    const { renderer } = await draw({ baseUrl: 'https://m.myshop.com', getLines: () => LINES }, { shareText: 'Bak sepetime', shareTitle: 'Sepetim' });
    const [button] = buttons(renderer);
    await press(button!);
    await settle();
    expect(Share.shared).toEqual([{ message: 'Bak sepetime\nhttps://m.myshop.com/?sw_cart=abcdefghjk', title: 'Sepetim' }]);
  });

  it('draws the merchant\'s WhatsApp and e-mail buttons, and each opens its own link with the message', async () => {
    const { renderer } = await draw({ baseUrl: 'https://m.myshop.com', getLines: () => LINES }, { shareText: 'Bak', showWhatsAppButton: true, showEmailButton: true, shareTitle: 'Sepetim' });
    expect(texts(renderer)).toEqual(expect.arrayContaining(['Share on WhatsApp', 'Send by email']));
    const channel = renderer.root.findAll((node) => typeof node.props?.onPress === 'function' && node.props?.accessibilityRole === 'button');
    // Button 0 is the main one, then WhatsApp, then e-mail.
    await press(channel[1]!);
    await settle();
    expect(controls.linkingOpened[0]).toBe(`https://wa.me/?text=${encodeURIComponent('Bak\nhttps://m.myshop.com/?sw_cart=abcdefghjk')}`);
  });

  it('a share is not a click', async () => {
    const { renderer, client } = await draw({ baseUrl: 'https://m.myshop.com', getLines: () => LINES });
    const [button] = buttons(renderer);
    await press(button!);
    await settle();
    await client.flush();
    expect(eventsOf('click')).toHaveLength(0);
  });
});
