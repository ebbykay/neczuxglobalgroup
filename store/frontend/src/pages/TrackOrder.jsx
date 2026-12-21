import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function TrackOrder() {
  const [reference, setReference] = useState("");
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    if (!reference.trim() || !email.trim()) return;
    navigate(`/confirmation/${reference.trim()}?email=${encodeURIComponent(email.trim())}`);
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16" data-testid="track-page">
      <h1 className="text-3xl font-head font-bold text-navy mb-3 text-center">Track your order</h1>
      <p className="text-ink-muted text-center mb-8">Enter your order reference and the email used at checkout.</p>
      <form onSubmit={submit} className="ngg-card p-6 space-y-4" data-testid="track-form">
        <label className="block">
          <span className="block text-xs font-head font-semibold text-navy mb-1.5">Order Reference</span>
          <input value={reference} onChange={(e) => setReference(e.target.value)} required placeholder="NGX-YYYYMMDD-XXXX" className="w-full px-3.5 py-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal" data-testid="track-reference" />
        </label>
        <label className="block">
          <span className="block text-xs font-head font-semibold text-navy mb-1.5">Email Address</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3.5 py-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal" data-testid="track-email" />
        </label>
        <button type="submit" className="ngg-btn ngg-btn-teal w-full" data-testid="track-submit"><i className="fas fa-magnifying-glass" /> Track Order</button>
      </form>
    </div>
  );
}
