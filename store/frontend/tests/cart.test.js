import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeCart, changeQuantity, estimate, orderLines } from '../src/cart.js';

test('invalid stored entries are discarded', () => {
  assert.deepEqual(sanitizeCart({ 'demo-1': 2, 'demo-2': -1, unknown: 5, 'demo-3': '3' }), { 'demo-1': 2 });
});
test('quantity follows stock and removes zero quantities', () => {
  assert.deepEqual(changeQuantity({}, 'demo-1', 7, 3), { 'demo-1': 3 });
  assert.deepEqual(changeQuantity({ 'demo-1': 1 }, 'demo-1', -1), {});
});
test('cart order payload does not send prices', () => {
  assert.deepEqual(orderLines({ 'demo-1': 2 }), [{ product_id: 'demo-1', quantity: 2 }]);
  assert.equal(estimate({ 'demo-1': 2 }, [{ id: 'demo-1', price: 8500 }]), 17000);
});
