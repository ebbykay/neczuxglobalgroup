import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../CartContext.jsx';
import { orderLines } from '../cart.js';
import { request } from '../api.js';
import { useRequest } from '../useRequest.js';

export default function Checkout() {
  const { cart, count, clear } = useCart();
  const health = useRequest(signal => request('/health', { signal }), []);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const enabled = health.data?.demo_orders_enabled === true;
  async function submit(event) {
    event.preventDefault();
    if (!enabled || !count || busy) return;
    setBusy(true); setError('');
    try {
      const order = await request('/orders', { method: 'POST', body: { items: orderLines(cart) } });
      clear(); navigate('/confirmation/' + encodeURIComponent(order.code));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <section className="max-w-xl mx-auto px-6 py-12 space-y-5"><h1 className="text-3xl text-navy font-head font-bold">Demo checkout</h1><p className="notice">This preview creates simulated orders only. No personal details, delivery address or payment information are collected.</p>
    <p>{count} sample item(s)</p>
    {health.error ? <p role="alert">{health.error}</p> : !health.loading && !enabled ? <p>Demo orders are disabled by the server.</p> : null}
    <form onSubmit={submit}><button className="ngg-btn ngg-btn-teal" type="submit" disabled={!enabled || !count || busy}>{busy ? 'Submitting…' : 'Create simulated order'}</button></form>
    {error && <p role="alert">{error}</p>}<Link className="inline-block text-teal-dim font-semibold" to="/cart">Back to bag</Link></section>;
}
