import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API } from "../api";
import { useToast } from "../toast";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await API.post("/auth/login", { email: email.trim().toLowerCase(), password });
      localStorage.setItem("ngg_admin_token", data.access_token);
      localStorage.setItem("ngg_admin_user", JSON.stringify(data.user));
      navigate("/admin");
    } catch (err) {
      toast.push(err?.response?.data?.detail || "Invalid credentials", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-deep bg-dot-grid flex items-center justify-center px-6 py-10" data-testid="admin-login-page">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8">
        <Link to="/" className="flex items-center gap-2 mb-7">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy to-teal-dim flex items-center justify-center text-white font-head font-bold text-sm">N</div>
          <span className="font-head font-bold text-navy">NECZUX GLOBAL · Admin</span>
        </Link>
        <h1 className="font-head font-bold text-2xl text-navy mb-1">Welcome back</h1>
        <p className="text-sm text-ink-muted mb-6">Sign in to manage orders, products, and fulfilment.</p>

        <form onSubmit={submit} className="space-y-4" data-testid="admin-login-form">
          <label className="block">
            <span className="block text-xs font-head font-semibold text-navy mb-1.5">Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal" data-testid="admin-email" />
          </label>
          <label className="block">
            <span className="block text-xs font-head font-semibold text-navy mb-1.5">Password</span>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal" data-testid="admin-password" />
          </label>
          <button type="submit" disabled={submitting} className="ngg-btn ngg-btn-navy w-full disabled:opacity-60" data-testid="admin-login-submit">
            {submitting ? <><i className="fas fa-spinner fa-spin" /> Signing in…</> : "Sign in"}
          </button>
        </form>
        <Link to="/" className="text-xs text-teal-dim mt-4 inline-block hover:text-navy">← Back to store</Link>
      </div>
    </div>
  );
}
