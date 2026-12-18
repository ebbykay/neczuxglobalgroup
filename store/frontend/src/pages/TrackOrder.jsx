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
  return <section className="narrow"><h1>Track order</h1><form onSubmit={e => { e.preventDefault(); setParams({ code: code.trim() }); }}><label className="field">Private tracking code<input required maxLength={100} value={code} onChange={e => setCode(e.target.value)}/></label><button type="submit">Track</button></form>
    {submitted && result.loading && <p role="status">Checking order…</p>}{result.error && <p role="alert">{result.error}</p>}
    {result.data && <div className="panel"><p>Simulated order status: <strong>{result.data.status}</strong></p><p>Total: {money(result.data.total)}</p></div>}</section>;
}
