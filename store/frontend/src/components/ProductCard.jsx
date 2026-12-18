import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../CartContext.jsx';
import { money } from '../cart.js';

export default function ProductCard({ product }) {
  const { cart, change } = useCart();
  const quantity = cart[product.id] || 0;
  return <article className="product-card">
    <Link className="product-image" to={'/product/' + product.id} aria-label={'View ' + product.name}>
      <span>Sample listing</span><strong>{product.category}</strong>
    </Link>
    <div className="product-body">
      <p className="muted">{product.category}</p>
      <Link className="product-title" to={'/product/' + product.id}>{product.name}</Link>
      <p className="price">{money(product.price)}</p>
      <button disabled={quantity >= product.stock} onClick={() => change(product.id, 1, product.stock)}>
        {product.stock === 0 ? 'Out of stock' : quantity >= product.stock ? 'Stock limit reached' : 'Add to bag'}
      </button>
    </div>
  </article>;
}
