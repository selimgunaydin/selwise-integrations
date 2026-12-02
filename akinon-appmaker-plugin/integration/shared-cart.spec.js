'use strict';

/**
 * A shared basket in an App Maker app: a link that opens the app puts its lines into the app's OWN
 * basket (the same door a widget's button uses) and the shopper is told what came of it; the
 * `share_cart` button gets the app's basket lines.
 */

const mockAlert = { alert: jest.fn() };
jest.mock('react-native', () => ({ Alert: mockAlert, Linking: { getInitialURL: () => Promise.resolve(null), addEventListener: () => ({ remove() {} }) } }), { virtual: true });
jest.mock('@core/store', () => ({ default: { getState: () => ({ basket: { basket: { products: [{ pk: 7, quantity: 2 }, { pk: 8, quantity: 1 }] } } }), dispatch: jest.fn() } }), { virtual: true });
jest.mock('@selwise/react-native', () => ({ sharedCartSummary: (result) => ({ title: 'Paylaşılan sepet', summary: result.added + '/' + result.requested, lines: [] }) }), { virtual: true });

const { SelwisePlugin } = require('./index.js');

function plugin(selwise) {
  const instance = new SelwisePlugin();
  instance.config = { locale: 'tr' };
  instance.selwise = selwise;
  instance.ready = Promise.resolve(true);
  return instance;
}

beforeEach(() => mockAlert.alert.mockClear());

describe('the basket a share_cart button shares', () => {
  it('is the app\'s own lines', () => {
    expect(plugin({}).sharedCartLines()).toEqual([
      { code: '7', quantity: 2 },
      { code: '8', quantity: 1 },
    ]);
  });
});

describe('a shared basket\'s link', () => {
  it('puts the lines into the app\'s basket through the widget door, and shows the result', async () => {
    const openSharedCart = jest.fn(async (url, host) => {
      await host.addToCart({ code: '7', quantity: 2, source: 'shared_cart' });
      return { status: 'opened', requested: 1, added: 1, soldOut: 0, needsSize: 0, failed: 0, lines: [] };
    });
    const instance = plugin({ openSharedCart });
    instance.addToCartDetailed = jest.fn(async () => ({ success: true }));
    instance.openSharedCart('https://shop.test/?sw_cart=abcdefghjk');
    await new Promise((resolve) => setImmediate(resolve));
    expect(openSharedCart.mock.calls[0][0]).toBe('https://shop.test/?sw_cart=abcdefghjk');
    expect(instance.addToCartDetailed).toHaveBeenCalledWith({ id: undefined }, '7', 2, 'shared_cart');
    expect(mockAlert.alert).toHaveBeenCalledWith('Paylaşılan sepet', '1/1');
  });

  it('says nothing for a link that names no basket (the SDK answers null), and never throws for an SDK without it', async () => {
    const instance = plugin({ openSharedCart: jest.fn(async () => null) });
    instance.openSharedCart('myshop://home');
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockAlert.alert).not.toHaveBeenCalled();
    const old = plugin({});
    expect(() => old.openSharedCart('myshop://home?sw_cart=abcdefghjk')).not.toThrow();
  });
});
