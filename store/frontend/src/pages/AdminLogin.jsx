import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api.js';

export default function AdminLogin({ onLogin }) {
  const [token, setToken] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function login(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await request('/admin/orders', { token }); onLogin(token); navigate('/admin'); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  return <section className="narrow"><h1>Store administration</h1><p>Local development access. Obtain an administrator token from the configured API environment.</p><form className="panel" onSubmit={login}><label className="field">Admin token<input type="password" autoComplete="off" required value={token} onChange={e => setToken(e.target.value)}/></label><button disabled={busy}>Sign in</button>{error && <p role="alert">{error}</p>}</form></section>;
}
