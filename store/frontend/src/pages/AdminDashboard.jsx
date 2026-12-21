import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { request } from '../api.js';
import { useRequest } from '../useRequest.js';
import { money } from '../cart.js';
const statusNext = { received: ['processing','cancelled'], processing: ['dispatched','cancelled'], dispatched: ['delivered'], delivered: [], cancelled: [] };
export default function AdminDashboard({ token, logout }) {
  const [revision, setRevision] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const state = useRequest(signal => token ? request('/admin/orders', { token, signal }) : Promise.resolve([]), [token, revision]);
  const navigate = useNavigate();
  if (!token) return <Navigate to="/admin/login" replace/>;
  async function update(code, status) {
    setBusy(true); setError('');
    try { await request('/admin/orders/' + encodeURIComponent(code), { token, method: 'PATCH', body: { status } }); setRevision(n => n + 1); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <section className="max-w-6xl mx-auto p-6 space-y-4"><div className="flex flex-wrap justify-between gap-4"><h1 className="text-3xl text-navy font-head font-bold">Store administration</h1><button className="ngg-btn ngg-btn-outline !py-2" onClick={() => { logout(); navigate('/admin/login'); }}>Sign out</button></div><p className="notice">Development dashboard · Simulated orders only</p>
    {state.loading && <p role="status">Loading orders…</p>}{(state.error || error) && <p role="alert">{state.error || error}</p>}
    {state.data && <div className="overflow-x-auto ngg-card p-4"><table><thead><tr><th>Order</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody>{state.data.map(order => <tr key={order.code}><td>{order.code.slice(0,8)}…</td><td>{money(order.total)}</td><td>{order.status}</td><td>{statusNext[order.status].map(status => <button className="ngg-btn ngg-btn-navy !py-1 !px-2 m-1" key={status} disabled={busy} onClick={() => update(order.code, status)}>{status}</button>)}</td></tr>)}</tbody></table>{!state.data.length && <p>No simulated orders yet.</p>}</div>}</section>;
}
