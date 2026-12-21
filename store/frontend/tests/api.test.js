import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProduct,categoriesFromProducts,fmtGHS} from '../src/api.js';
test('maps authoritative catalogue values and integer pesewas',()=>{
 const p=normalizeProduct({id:'demo-1',category:'Technology',name:'Sample',price:8500,stock:3,description:'Example'});
 assert.equal(p.slug,'demo-1');
 assert.equal(p.selling_price,8500);
 assert.equal(p.category,'technology');
 assert.match(fmtGHS(p.selling_price),/85\.00/);
 assert.equal(p.stock_status,'in_stock');
 assert.equal(p.delivery_type,'preview');
 assert.deepEqual(categoriesFromProducts([p]),[{slug:'technology',name:'Technology',product_count:1,description:'Explore sample listings.'}]);
});
