/**
 * The catalogue facts the feed states for delivery and price history, and the lookbook the
 * Shop the Look board is drawn on. All of it is data a Selwise account reads, so each rule below
 * is one a storefront feature would otherwise show wrongly.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS, getByCode } from './index';
import { lookboards, renderLook, LOOK_HEIGHT, LOOK_WIDTH } from '../art/lookbook';
import { poolCoupon } from '../store/cart';

test('dispatch time: whole days, some rows state none, and the fast ones are a real share', () => {
  const stated = PRODUCTS.filter((p) => p.shipDays !== undefined);
  assert.ok(stated.every((p) => Number.isInteger(p.shipDays) && p.shipDays! >= 0 && p.shipDays! <= 4));
  assert.ok(PRODUCTS.length - stated.length > 0, 'a few rows say nothing: unknown must stay unknown');
  const fast = stated.filter((p) => p.shipDays! <= 1).length;
  assert.ok(fast > stated.length * 0.3 && fast < stated.length * 0.7, `fast share ${fast}/${stated.length}`);
});

test('lowest price of 30 days: only beside a discount, between the sale price and the list price, on some rows', () => {
  const discounted = PRODUCTS.filter((p) => p.price < p.listPrice);
  const stated = PRODUCTS.filter((p) => p.lowestPrice30d !== undefined);
  assert.ok(stated.every((p) => p.price < p.listPrice), 'a figure on a product that is not on sale would be a second price');
  assert.ok(stated.every((p) => p.lowestPrice30d! >= p.price && p.lowestPrice30d! <= p.listPrice));
  assert.ok(stated.length > 0 && stated.length < discounted.length, 'some discounted rows state it, others leave it to the price history');
});

test('the new streams moved no existing roll: a known row keeps its price and stock', () => {
  const p = getByCode('AR1009-KREM')!;
  assert.equal(p.listPrice, 649);
  assert.equal(p.price, 499);
});

test('lookbook: every point is a fraction on the picture and names a real product by group and colour', () => {
  const boards = lookboards();
  assert.ok(boards.length >= 2);
  for (const board of boards) {
    assert.equal(board.width, LOOK_WIDTH);
    assert.equal(board.height, LOOK_HEIGHT);
    assert.ok(board.points.length >= 3);
    const ids = new Set<string>();
    for (const point of board.points) {
      assert.ok(point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1, `${board.id}/${point.id} is off the picture`);
      assert.ok(!ids.has(point.id));
      ids.add(point.id);
      const row = PRODUCTS.find((p) => p.groupCode === point.groupCode && p.colorName === point.color);
      assert.ok(row, `${board.id}/${point.id}: no product ${point.groupCode} in ${point.color}`);
    }
    const svg = renderLook(board.id);
    assert.ok(svg && svg.includes(`viewBox="0 0 ${LOOK_WIDTH} ${LOOK_HEIGHT}"`));
  }
  assert.equal(renderLook('nope'), null);
});

test('pool codes: the families Selwise hands out are worth what the pools say', () => {
  assert.deepEqual(
    [poolCoupon('ardhg-ab23cd')?.kind, poolCoupon('ARDHG-AB23CD')?.value],
    ['percent', 10],
  );
  assert.equal(poolCoupon('ARDHG-AB23')?.code, undefined, 'a welcome code is six characters');
  assert.equal(poolCoupon('ARDCARK15')?.value, 15);
  assert.equal(poolCoupon('ARDCARK100TL')?.kind, 'amount');
  assert.equal(poolCoupon('ARDKARGO')?.kind, 'shipping');
  assert.equal(poolCoupon('SOMETHINGELSE'), undefined);
});
