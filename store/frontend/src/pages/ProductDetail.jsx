import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { request } from '../api.js';
import { useRequest } from '../useRequest.js';
import { useCart } from '../CartContext.jsx';
import { money } from '../cart.js';

export default function ProductDetail() {
  const { id } = useParams();
  const { cart, change } = useCart();
  const { data: product, loading, error } = useRequest(signal => request('/products/' + encodeURIComponent(id), { signal }), [id]);
  if (loading) return <p role="status">Loading product…</p>;
  if (error) return <p role="alert">{error}</p>;
  return <section><Link to="/search">Back to shop</Link><div className="detail">
    <div className="product-image detail-image"><span>Sample listing</span><strong>{product.category}</strong></div>
    <div><p className="muted">{product.category}</p><h1>{product.name}</h1><p className="price">{money(product.price)}</p><p>{product.description}</p>
      <p>{product.stock} sample units available</p>
      <button disabled={(cart[id] || 0) >= product.stock} onClick={() => change(id, 1, product.stock)}>Add to bag</button>
      <Link className="secondary-link" to="/cart">View bag</Link>
    </div></div></section>;
}
