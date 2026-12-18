import React from 'react';
import { Link } from 'react-router-dom';
import { products } from '../api.js';
import { useRequest } from '../useRequest.js';
import { useCart } from '../CartContext.jsx';
import { estimate, money } from '../cart.js';

export default function Cart() {
  const { cart, change, count } = useCart();
  const { data, loading, error } = useRequest(signal => products({ signal }), []);
  if (!count) return <section><h1>Your bag</h1><p>Your bag is empty.</p><Link className="button" to="/search">Continue shopping</Link></section>;
  if (loading) return <p role="status">Loading bag…</p>;
  if (error) return <p role="alert">{error}</p>;
  const unavailable = Object.keys(cart).some(id => !data.some(p => p.id === id && p.stock >= cart[id]));
  return <section><h1>Your bag</h1><div className="bag-grid"><div className="panel">
    {Object.entries(cart).map(([id, qty]) => {
      const product = data.find(p => p.id === id);
      return <div className="cart-line" key={id}><div><strong>{product?.name || 'Unavailable product'}</strong><p>{product ? money(product.price) : 'No longer available'}</p></div>
        <div className="quantity"><button aria-label={'Remove one ' + id} onClick={() => change(id, -1)}>-</button><span>{qty}</span><button aria-label={'Add one ' + id} disabled={!product || qty >= product.stock} onClick={() => change(id, 1, product.stock)}>+</button></div></div>;
    })}</div><div className="panel"><h2>Summary</h2><p>Estimated subtotal</p><p className="price">{money(estimate(cart, data))}</p>{unavailable ? <p role="alert">Adjust unavailable quantities before checkout.</p> : <Link className="button" to="/checkout">Demo checkout</Link>}<p className="muted">No real payment is accepted.</p></div></div></section>;
}
