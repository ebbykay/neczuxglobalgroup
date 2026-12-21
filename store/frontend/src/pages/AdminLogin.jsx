import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api.js';
import { useRequest } from '../useRequest.js';
import { Link } from 'react-router-dom';

export default function AdminLogin({ onLogin }) {
  const [token, setToken] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const health = useRequest(signal=>request("/health",{signal}),[]);
  if (health.loading) return <p className="p-10 text-center">Checking admin availability…</p>;
  if (!health.data?.admin_enabled) return <section className="max-w-xl mx-auto p-10 space-y-4"><h1 className="text-3xl text-navy">Store administration</h1><p>Administration is disabled in the public preview.</p><Link className="ngg-btn ngg-btn-navy" to="/">Back to store</Link></section>;
  async function login(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await request('/admin/orders', { token }); onLogin(token); navigate('/admin'); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <section className="max-w-xl mx-auto px-6 py-12 space-y-5"><h1 className="text-3xl text-navy font-head font-bold">Store administration</h1><p>Local development access. Obtain an administrator token from the configured API environment.</p><form className="ngg-card p-6 space-y-4" onSubmit={login}><label className="block font-semibold">Admin token<input className="block w-full border border-navy/20 rounded-md px-3 py-2.5 my-2" type="password" autoComplete="off" required value={token} onChange={e => setToken(e.target.value)}/></label><button className="ngg-btn ngg-btn-teal" disabled={busy}>Sign in</button>{error && <p role="alert">{error}</p>}</form></section>;
}
