import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { API, fmtGHS } from "../api";
import { useCart } from "../cart";
import { useToast } from "../toast";

const REGIONS = [
  "Greater Accra", "Ashanti", "Central", "Eastern", "Western", "Volta",
  "Northern", "Upper East", "Upper West", "Bono", "Bono East", "Ahafo",
  "Western North", "Oti", "Savannah", "North East",
];

export default function Checkout() {
  const { items, subtotal, hasLocal, clear } = useCart();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    customer_name: "", customer_email: "", customer_phone: "",
    delivery_address: "", city: "", region: "Greater Accra",
  });

  const setField = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-16 text-center" data-testid="checkout-empty">
        <h1 className="text-2xl font-head font-bold text-navy mb-3">Your cart is empty</h1>
        <Link to="/" className="ngg-btn ngg-btn-navy">Start shopping</Link>
      </div>
    );
  }

  const deliveryFee = hasLocal ? 35 : 0;
  const total = subtotal + deliveryFee;

  const submit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        items: items.map((i) => ({ product_id: i.id, qty: i.qty })),
      };
      const { data } = await API.post("/checkout", payload);

      // If we have a real Paystack URL, redirect there
      if (data.authorization_url) {
        // Save reference in localStorage so we can verify on return
        localStorage.setItem("ngg_pending_ref", data.reference);
        window.location.href = data.authorization_url;
        return;
      }

      // Mock-mode: simulate success
      toast.push("Processing payment (test mode)…", "info");
      const verify = await API.post("/checkout/verify", { reference: data.order_reference });
      if (verify.data.status === "success") {
        clear();
        navigate(`/confirmation/${data.order_reference}?email=${encodeURIComponent(form.customer_email)}`);
      } else {
        toast.push("Payment failed. Please try again.", "error");
      }
    } catch (err) {
      toast.push(err?.response?.data?.detail || "Could not place order. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-6 py-12" data-testid="checkout-page">
      <h1 className="text-3xl font-head font-bold text-navy mb-8">Checkout</h1>

      <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start" data-testid="checkout-form">
        {/* Form */}
        <div className="ngg-card p-5 sm:p-7 space-y-5 min-w-0">
          <h2 className="font-head font-bold text-navy">Delivery Details</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name *" testid="full-name">
              <input required value={form.customer_name} onChange={setField("customer_name")} className={inputCls} data-testid="input-name" />
            </Field>
            <Field label="Email Address *" testid="email">
              <input type="email" required value={form.customer_email} onChange={setField("customer_email")} className={inputCls} data-testid="input-email" />
            </Field>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Phone Number *" testid="phone">
              <input type="tel" required value={form.customer_phone} onChange={setField("customer_phone")} placeholder="+233 24 XXX XXXX" className={inputCls} data-testid="input-phone" />
            </Field>
            <Field label="City *" testid="city">
              <input required value={form.city} onChange={setField("city")} className={inputCls} data-testid="input-city" />
            </Field>
          </div>

          <Field label="Delivery Address *" testid="address">
            <input required value={form.delivery_address} onChange={setField("delivery_address")} placeholder="House number, street, area" className={inputCls} data-testid="input-address" />
          </Field>

          <Field label="Region *" testid="region">
            <select required value={form.region} onChange={setField("region")} className={inputCls} data-testid="select-region">
              {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>

          <div className="text-xs text-ink-muted leading-relaxed bg-warm-50 px-4 py-3 rounded-md border border-navy/8">
            <i className="fas fa-shield-halved text-teal-dim mr-1.5" /> Your information is encrypted and used only for fulfilling this order. Payment is processed securely by Paystack.
          </div>
        </div>

        {/* Summary */}
        <aside className="ngg-card p-6 sticky top-24" data-testid="checkout-summary">
          <h2 className="font-head font-bold text-navy text-lg mb-4">Order Summary</h2>
          <div className="space-y-3 mb-4 max-h-[300px] overflow-y-auto pr-1">
            {items.map((i) => (
              <div key={i.id} className="flex gap-3 text-sm">
                <div className="w-12 h-12 rounded bg-warm-100 overflow-hidden shrink-0">{i.image && <img src={i.image} alt="" className="w-full h-full object-cover" />}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-head font-semibold text-navy text-xs leading-snug line-clamp-2">{i.name}</p>
                  <p className="text-xs text-ink-muted mt-0.5">Qty {i.qty} · {fmtGHS(i.price)}</p>
                </div>
                <p className="font-head font-semibold text-navy text-xs">{fmtGHS(i.price * i.qty)}</p>
              </div>
            ))}
          </div>
          <div className="space-y-2 text-sm border-t border-navy/8 pt-4">
            <div className="flex justify-between"><span className="text-ink-muted">Subtotal</span><span className="font-semibold">{fmtGHS(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Delivery</span><span className="font-semibold">{hasLocal ? fmtGHS(deliveryFee) : "Included"}</span></div>
            <div className="flex justify-between items-baseline pt-3 mt-2 border-t border-navy/8">
              <span className="font-head font-semibold text-navy">Total</span>
              <span className="font-head font-extrabold text-navy text-xl" data-testid="checkout-total">{fmtGHS(total)}</span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="ngg-btn ngg-btn-teal w-full mt-5 disabled:opacity-60 disabled:cursor-not-allowed" data-testid="pay-now-btn">
            {submitting ? <><i className="fas fa-spinner fa-spin" /> Processing…</> : <><i className="fas fa-lock" /> Pay {fmtGHS(total)}</>}
          </button>

          <p className="text-[11px] text-ink-muted text-center mt-4">
            By proceeding you agree to our <a href="https://neczuxglobal.com/terms-of-service.html" className="text-teal-dim underline">terms</a>.
          </p>
        </aside>
      </form>
    </div>
  );
}

const inputCls = "w-full px-3.5 py-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/20 transition";

function Field({ label, children, testid }) {
  return (
    <label className="block" data-testid={`field-${testid}`}>
      <span className="block text-xs font-head font-semibold text-navy mb-1.5">{label}</span>
      {children}
    </label>
  );
}
