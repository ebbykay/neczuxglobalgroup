import React from 'react';
import { ProductCard } from './ProductCard.jsx';

export default function ProductGrid({ state }) {
  if (state.loading) return <p role="status">Loading catalogue…</p>;
  if (state.error) return <p role="alert" className="notice">Catalogue unavailable: {state.error}. Start the demo API and retry.</p>;
  if (!state.data.length) return <p>No matching products.</p>;
  return <div className="product-grid">{state.data.map(product => <ProductCard key={product.id} product={product}/>)}</div>;
}
