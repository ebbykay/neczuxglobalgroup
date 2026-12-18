import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { request } from '../api.js';
import { useRequest } from '../useRequest.js';
import { money } from '../cart.js';
export default function Confirmation() {
  const { code } = useParams();
  const { data, error, loading } = useRequest(signal => request('/orders/' + encodeURIComponent(code), { signal }), [code]);
  return <section className="narrow"><h1>Simulated order</h1>{loading && <p role="status">Loading order…</p>}{error && <p role="alert">{error}</p>}
    {data && <div className="panel"><p>Status: <strong>{data.status}</strong></p><p>Demo total: {money(data.total)}</p><label className="field">Private tracking code<input readOnly value={data.code}/></label><p>Keep this code private. No payment has been collected.</p><Link to={'/track?code=' + encodeURIComponent(code)}>Track simulated order</Link></div>}
    <Link className="secondary-link" to="/search">Continue shopping</Link></section>;
}
