import { money } from './cart.js';

const base = (import.meta.env?.VITE_API_BASE || '/api').replace(/\/$/, '');
export async function request(path, { method = 'GET', body, token, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(base + path, { method, headers, signal, cache: 'no-store',
    body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.detail === 'string' ? data.detail : 'Request failed (' + response.status + ')');
  }
  return response.json();
}

export const fmtGHS = money; // The API and cart store integer pesewas, not cedis.
export const categorySlug = (name) => name.toLowerCase().replace(/\s+/g, '-');
export const normalizeProduct = (row) => ({
  id: row.id, slug: row.id, name: row.name, category: categorySlug(row.category),
  categoryName: row.category, brand: 'Sample catalogue', description: row.description,
  price: row.price, selling_price: row.price, stock: row.stock,
  stock_status: row.stock > 0 ? 'in_stock' : 'out_of_stock',
  delivery_type: 'preview', delivery_estimate: 'Sample only',
  images: [], specs: {}, rating: 0, reviews_count: 0, is_featured: false,
});
export function categoriesFromProducts(products) {
  const groups = new Map();
  for (const p of products) {
    if (!groups.has(p.category)) groups.set(p.category, {slug:p.category, name:p.categoryName,
      product_count:0, description:'Explore sample listings.'});
    groups.get(p.category).product_count++;
  }
  return [...groups.values()].sort((a,b) => a.name.localeCompare(b.name));
}
export async function listProducts({ q = '', category = '', sort = '', inStock = false, limit, signal } = {}) {
  const params = new URLSearchParams({q, category: category.replace(/-/g,' ')});
  let products = (await request('/products?' + params, {signal})).map(normalizeProduct);
  if (inStock) products = products.filter(p => p.stock > 0);
  if (sort === 'price-asc') products.sort((a,b) => a.price-b.price);
  if (sort === 'price-desc') products.sort((a,b) => b.price-a.price);
  return limit ? products.slice(0,limit) : products;
}
export async function productDetails(id, signal) {
  const product = normalizeProduct(await request('/products/' + encodeURIComponent(id), {signal}));
  const related = await listProducts({category:product.category,signal});
  return {product, related:related.filter(p => p.id !== id), reviews:[]};
}
export const CATEGORY_ICONS = { technology:'fa-laptop', digital:'fa-code', lifestyle:'fa-box', software:'fa-code' };
export const COMPANY = { website:'https://ebbykay.github.io/neczuxglobalgroup/' };
