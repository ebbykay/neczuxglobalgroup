import React, { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { API, fmtGHS, COMPANY } from "../api";

const STAGES = [
  { key: "pending", icon: "fa-clock", label: "Payment Received" },
  { key: "processing", icon: "fa-cog", label: "Processing" },
  { key: "assigned", icon: "fa-user-check", label: "Courier Assigned" },
  { key: "in_transit", icon: "fa-truck", label: "In Transit" },
  { key: "delivered", icon: "fa-circle-check", label: "Delivered" },
];

const HEADS = {
  paid: { icon: "fa-check", bg: "bg-emerald-500", title: "Order confirmed", text: (n) => `Thank you, ${n}. We've received your order.` },
  pending: { icon: "fa-hourglass-half", bg: "bg-amber-500", title: "Awaiting payment", text: (n) => `Hi ${n}, we haven't received payment for this order yet.` },
  failed: { icon: "fa-xmark", bg: "bg-red-500", title: "Payment unsuccessful", text: (n) => `Sorry ${n}, this payment didn't go through. Please try again or contact us.` },
  cancelled: { icon: "fa-ban", bg: "bg-red-500", title: "Order cancelled", text: (n) => `Hi ${n}, this order has been cancelled. Contact us if this is unexpected.` },
};

function stageIndex(status) {
  const order = ["pending", "processing", "assigned", "in_transit", "delivered"];
  return Math.max(0, order.indexOf(status));
}

export default function Confirmation() {
  const { reference } = useParams();
  const [params] = useSearchParams();
  const email = params.get("email");
  const fromPaystack = Boolean(params.get("trxref") || params.get("reference"));
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!reference) return;
    if (!email) { setError("Missing email"); return; }
    API.get(`/orders/lookup?reference=${reference}&email=${encodeURIComponent(email)}`)
      .then(async (r) => {
        if (r.data.payment_status !== "pending" || !fromPaystack) return setOrder(r.data);
        const v = await API.post("/checkout/verify", { reference });
        setOrder(v.data.status === "success" ? v.data.order : { ...r.data, payment_status: v.data.status });
      })
      .catch(() => setError("We couldn't locate this order"));
  }, [reference, email, fromPaystack]);

  if (error) return (
    <div className="max-w-2xl mx-auto px-6 py-20 text-center" data-testid="confirmation-error">
      <h1 className="text-2xl font-head font-bold text-navy mb-3">{error}</h1>
      <Link to="/" className="ngg-btn ngg-btn-navy">Back to store</Link>
    </div>
  );
  if (!order) return <div className="max-w-2xl mx-auto px-6 py-20 text-center text-ink-muted">Loading order…</div>;

  const idx = stageIndex(order.fulfilment_status);
  const whatsappMsg = `Hi Neczux, I'd like to follow up on my order ${order.order_reference}.`;
  const whatsappUrl = `${COMPANY.whatsappBase}?text=${encodeURIComponent(whatsappMsg)}`;
  const view = order.fulfilment_status === "cancelled" ? HEADS.cancelled : HEADS[order.payment_status] || HEADS.pending;
  const isPaid = order.payment_status === "paid" && order.fulfilment_status !== "cancelled";

  return (
    <div className="max-w-3xl mx-auto px-6 py-12" data-testid="confirmation-page">
      <div className="text-center mb-10">
        <div className={`w-20 h-20 mx-auto mb-5 rounded-full ${view.bg} flex items-center justify-center text-white`}>
          <i className={`fas ${view.icon} text-3xl`} />
        </div>
        <h1 className="text-3xl md:text-4xl font-head font-bold text-navy mb-2" data-testid="confirmation-heading">{view.title}</h1>
        <p className="text-ink-muted" data-testid="confirmation-subtext">{view.text(order.customer_name.split(" ")[0])}</p>
        <p className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-warm-100 text-navy font-mono text-sm font-semibold" data-testid="order-reference">
          <i className="fas fa-receipt text-teal-dim text-xs" /> {order.order_reference}
        </p>
      </div>

      {/* Status tracker */}
      {isPaid && <div className="ngg-card p-6 mb-6" data-testid="status-tracker">
        <h2 className="font-head font-bold text-navy mb-5">Tracking</h2>
        <ol className="grid grid-cols-5 gap-2 relative">
          <span className="absolute top-5 left-[10%] right-[10%] h-0.5 bg-navy/10" />
          <span className="absolute top-5 left-[10%] h-0.5 bg-teal transition-all" style={{ width: `${(idx / 4) * 80}%` }} />
          {STAGES.map((s, i) => (
            <li key={s.key} className="text-center relative z-10" data-testid={`stage-${s.key}`}>
              <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center transition ${i <= idx ? "bg-teal text-ink" : "bg-white border border-navy/10 text-ink-soft"}`}>
                <i className={`fas ${s.icon} text-sm`} />
              </div>
              <p className={`text-[10px] md:text-xs font-head font-semibold mt-2 ${i <= idx ? "text-navy" : "text-ink-soft"}`}>{s.label}</p>
            </li>
          ))}
        </ol>
        {order.courier_name && (
          <div className="mt-6 bg-warm-50 rounded-md p-4 text-sm">
            <p><strong className="text-navy">Courier:</strong> {order.courier_name} · {order.courier_phone}</p>
          </div>
        )}
      </div>}

      {/* Items + Delivery info */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div className="ngg-card p-6" data-testid="items-card">
          <h3 className="font-head font-bold text-navy mb-3">Items</h3>
          <ul className="space-y-2 text-sm text-ink-muted">
            {order.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-3 py-1.5 border-b border-navy/5 last:border-0">
                <span>{it.qty} × {it.name}</span>
                <span className="font-semibold text-navy">{fmtGHS(it.subtotal)}</span>
              </li>
            ))}
            <li className="flex justify-between gap-3 py-1.5" data-testid="confirmation-delivery-fee">
              <span>Delivery</span>
              <span className="font-semibold text-navy">{order.delivery_fee ? fmtGHS(order.delivery_fee) : "Included"}</span>
            </li>
          </ul>
          <div className="mt-4 pt-4 border-t border-navy/8 flex justify-between text-sm">
            <span className="font-head font-semibold text-navy">{isPaid ? "Total Paid" : "Order Total"}</span>
            <span className="font-head font-extrabold text-navy text-lg" data-testid="confirmation-total">{fmtGHS(order.total_amount)}</span>
          </div>
        </div>
        <div className="ngg-card p-6" data-testid="delivery-card">
          <h3 className="font-head font-bold text-navy mb-3">Delivery</h3>
          <p className="text-sm text-ink-muted leading-relaxed">
            <strong className="text-navy block mb-1">{order.customer_name}</strong>
            {order.delivery_address}<br />
            {order.city}, {order.region}<br />
            {order.customer_phone}
          </p>
          <p className="mt-4 text-xs text-teal-dim font-head font-semibold">
            <i className="fas fa-truck mr-1" /> {order.estimated_delivery}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 justify-center">
        <a href={whatsappUrl} target="_blank" rel="noreferrer" className="ngg-btn !bg-emerald-500 !border-emerald-500 text-white hover:!bg-emerald-600" data-testid="whatsapp-followup">
          <i className="fab fa-whatsapp" /> Follow up on WhatsApp
        </a>
        <Link to="/" className="ngg-btn ngg-btn-navy" data-testid="continue-shopping-confirm">
          <i className="fas fa-arrow-left" /> Continue shopping
        </Link>
      </div>
    </div>
  );
}
