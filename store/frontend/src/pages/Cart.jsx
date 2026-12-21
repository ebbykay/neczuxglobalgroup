import React from "react";
import { Link } from "react-router-dom";
import { fmtGHS } from "../api";
import { useCart } from "../cart";

export default function Cart() {
  const { items, update, remove, subtotal, hasLocal, hasInternational } = useCart();

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center" data-testid="empty-cart">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-warm-100 flex items-center justify-center">
          <i className="fas fa-bag-shopping text-3xl text-ink-soft" />
        </div>
        <h1 className="text-2xl md:text-3xl font-head font-bold text-navy mb-3">Your cart is empty</h1>
        <p className="text-ink-muted mb-7">Discover our hand-picked tech products — from same-day Accra deliveries to international essentials.</p>
        <Link to="/" className="ngg-btn ngg-btn-navy" data-testid="continue-shopping-empty">
          <i className="fas fa-arrow-left" /> Start shopping
        </Link>
      </div>
    );
  }

  const deliveryFee = hasLocal ? 35 : 0;
  const total = subtotal + deliveryFee;

  return (
    <div className="max-w-[1240px] mx-auto px-6 py-12" data-testid="cart-page">
      <h1 className="text-3xl font-head font-bold text-navy mb-8">Your Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-10 items-start">
        {/* Items */}
        <div className="space-y-4 min-w-0" data-testid="cart-items">
          {items.map((item) => (
            <div key={item.id} className="ngg-card !shadow-sm p-4 flex gap-3 sm:gap-4 items-start" data-testid={`cart-item-${item.id}`}>
              <Link to={`/product/${item.slug}`} className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-md bg-warm-100 overflow-hidden">
                {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" /> : <i className="fas fa-image flex items-center justify-center w-full h-full text-ink-soft" />}
              </Link>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono text-teal-dim uppercase tracking-wider mb-0.5">{item.brand}</p>
                <Link to={`/product/${item.slug}`} className="font-head font-semibold text-navy text-sm hover:text-teal-dim transition line-clamp-2">{item.name}</Link>
                <p className="text-xs text-ink-muted mt-1">
                  <i className={`fas ${item.delivery_type === "local_same_day" ? "fa-bolt text-emerald-500" : "fa-globe text-teal-dim"} mr-1`} />
                  {item.delivery_type === "local_same_day" ? "Same-day" : item.delivery_estimate}
                </p>
                <p className="sm:hidden font-head font-bold text-navy text-sm mt-1" data-testid={`item-subtotal-mobile-${item.id}`}>{fmtGHS(item.price * item.qty)}</p>
                <div className="flex items-center justify-between mt-3 gap-3">
                  <div className="flex items-center border border-navy/15 rounded-md overflow-hidden">
                    <button onClick={() => update(item.id, item.qty - 1)} className="w-8 h-8 hover:bg-warm-100 transition text-xs" aria-label="Decrease" data-testid={`qty-dec-${item.id}`}><i className="fas fa-minus" /></button>
                    <span className="w-8 text-center text-sm font-semibold" data-testid={`qty-${item.id}`}>{item.qty}</span>
                    <button onClick={() => update(item.id, item.qty + 1)} className="w-8 h-8 hover:bg-warm-100 transition text-xs" aria-label="Increase" data-testid={`qty-inc-${item.id}`}><i className="fas fa-plus" /></button>
                  </div>
                  <button onClick={() => remove(item.id)} className="text-xs text-red-500 hover:text-red-700 font-medium" data-testid={`remove-${item.id}`}><i className="fas fa-trash mr-1" />Remove</button>
                </div>
              </div>
              <div className="hidden sm:block text-right shrink-0">
                <p className="font-head font-bold text-navy" data-testid={`item-subtotal-${item.id}`}>{fmtGHS(item.price * item.qty)}</p>
                <p className="text-xs text-ink-muted">{fmtGHS(item.price)} each</p>
              </div>
            </div>
          ))}

          <Link to="/" className="inline-flex items-center gap-2 text-sm font-head font-semibold text-teal-dim hover:text-navy transition mt-4" data-testid="continue-shopping-link">
            <i className="fas fa-arrow-left text-xs" /> Continue shopping
          </Link>
        </div>

        {/* Summary */}
        <aside className="ngg-card p-6 sticky top-24" data-testid="cart-summary">
          <h2 className="font-head font-bold text-navy text-lg mb-4">Order Summary</h2>

          <div className="space-y-3 text-sm border-b border-navy/8 pb-4">
            <div className="flex justify-between"><span className="text-ink-muted">Subtotal</span><span className="font-semibold text-navy" data-testid="summary-subtotal">{fmtGHS(subtotal)}</span></div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Delivery</span>
              <span className="font-semibold text-navy" data-testid="summary-delivery">
                {hasLocal ? fmtGHS(deliveryFee) : "Included"}
              </span>
            </div>
          </div>

          <div className="flex justify-between items-baseline pt-4 mb-5">
            <span className="font-head font-semibold text-navy">Total</span>
            <span className="font-head font-extrabold text-navy text-2xl" data-testid="summary-total">{fmtGHS(total)}</span>
          </div>

          <Link to="/checkout" className="ngg-btn ngg-btn-teal w-full" data-testid="proceed-checkout">
            Proceed to Checkout <i className="fas fa-arrow-right" />
          </Link>

          <p className="text-[11px] text-ink-muted text-center mt-4">
            Secure payment via <span className="font-semibold">Paystack</span> · Card · Mobile Money · Bank
          </p>

          {hasLocal && (
            <p className="mt-4 text-xs bg-emerald-50 text-emerald-800 rounded-md px-3 py-2 leading-relaxed">
              <i className="fas fa-bolt mr-1" /> <strong>Same-day delivery</strong> available — order before 2pm.
            </p>
          )}
          {hasInternational && (
            <p className="mt-2 text-xs bg-teal/10 text-teal-dim rounded-md px-3 py-2 leading-relaxed">
              <i className="fas fa-globe mr-1" /> Some items ship internationally — estimated 7–14 days.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
