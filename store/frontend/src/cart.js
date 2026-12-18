export const CART_KEY = 'neczux-store-demo-cart-v1';

export function sanitizeCart(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([id, quantity]) =>
    /^demo-[a-z0-9-]{1,70}$/.test(id) && Number.isInteger(quantity) && quantity >= 1 && quantity <= 99));
}

export function changeQuantity(cart, productId, delta, max = 99) {
  const next = sanitizeCart(cart);
  if (!/^demo-[a-z0-9-]{1,70}$/.test(productId) || !Number.isInteger(delta) ||
      !Number.isInteger(max) || max < 0) return next;
  const quantity = Math.max(0, Math.min(99, max, (next[productId] || 0) + delta));
  if (quantity) next[productId] = quantity;
  else delete next[productId];
  return next;
}

export function orderLines(cart) {
  return Object.entries(sanitizeCart(cart)).map(([product_id, quantity]) => ({ product_id, quantity }));
}

export function estimate(cart, products) {
  const clean = sanitizeCart(cart);
  return products.reduce((sum, product) => sum + (clean[product.id] || 0) * product.price, 0);
}

export function money(pesewas) {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS' }).format(pesewas / 100);
}
