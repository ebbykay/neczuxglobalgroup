import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { request } from '../api.js';
import { useRequest } from '../useRequest.js';
import { money } from '../cart.js';

export default function TrackOrder() {
  const [params, setParams] = useSearchParams();
  const submitted = params.get('code') || '';
  const [code, setCode] = useState(submitted);
  const result = useRequest(signal => submitted ? request('/orders/' + encodeURIComponent(submitted), { signal }) : Promise.resolve(null), [submitted]);
  return <section className="max-w-xl mx-auto px-6 py-12 space-y-5"><h1 className="text-3xl text-navy font-head font-bold">Track order</h1><form onSubmit={e => { e.preventDefault(); setParams({ code: code.trim() }); }}><label className="block font-semibold">Private tracking code<input className="block w-full border border-navy/20 rounded-md px-3 py-2.5 my-2" required maxLength={100} value={code} onChange={e => setCode(e.target.value)}/></label><button className="ngg-btn ngg-btn-teal" type="submit">Track</button></form>
    {submitted && result.loading && <p role="status">Checking order…</p>}{result.error && <p role="alert">{result.error}</p>}
    {result.data && <div className="ngg-card p-6 space-y-4"><p>Simulated order status: <strong>{result.data.status}</strong></p><p>Total: {money(result.data.total)}</p></div>}</section>;
}
