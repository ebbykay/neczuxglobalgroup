import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { request } from '../api.js';
import { useRequest } from '../useRequest.js';
import { money } from '../cart.js';
export default function Confirmation() {
  const { code } = useParams();
  const { data, error, loading } = useRequest(signal => request('/orders/' + encodeURIComponent(code), { signal }), [code]);
  return <section className="max-w-xl mx-auto px-6 py-12 space-y-5"><h1 className="text-3xl text-navy font-head font-bold">Simulated order</h1>{loading && <p role="status">Loading order…</p>}{error && <p role="alert">{error}</p>}
    {data && <div className="ngg-card p-6 space-y-4"><p>Status: <strong>{data.status}</strong></p><p>Demo total: {money(data.total)}</p><label className="block font-semibold">Private tracking code<input className="block w-full border border-navy/20 rounded-md px-3 py-2.5 my-2" readOnly value={data.code}/></label><p>Keep this code private. No payment has been collected.</p><Link to={'/track?code=' + encodeURIComponent(code)}>Track simulated order</Link></div>}
    <Link className="inline-block text-teal-dim font-semibold" to="/search">Continue shopping</Link></section>;
}
