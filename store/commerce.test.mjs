import test from 'node:test';import assert from 'node:assert/strict';import {searchProducts,changeQuantity,total} from './commerce.mjs';
test('search ignores case',()=>assert.equal(searchProducts(' TECHNOLOGY ').length,1));
test('cart uses integer pesewas',()=>assert.equal(total(changeQuantity({},'demo-1',2)),17000));
test('invalid products rejected',()=>assert.deepEqual(changeQuantity({},'invalid',1),{}));
test('removal and quantity bounds',()=>{assert.deepEqual(changeQuantity({ 'demo-1':1},'demo-1',-1),{});assert.equal(changeQuantity({},'demo-1',100)['demo-1'],99);});
