import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API, fmtGHS } from "../api";
import { useToast } from "../toast";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState(null);
  const [courierOrder, setCourierOrder] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [s, o, p, sup] = await Promise.all([
        API.get("/admin/stats"),
        API.get("/admin/orders"),
        API.get("/admin/products"),
        API.get("/admin/suppliers"),
      ]);
      setStats(s.data); setOrders(o.data); setProducts(p.data); setSuppliers(sup.data);
    } catch {
      toast.push("Could not load dashboard data", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    const token = localStorage.getItem("ngg_admin_token");
    if (!token) { navigate("/admin/login"); return; }
    API.get("/auth/me")
      .then((r) => setMe(r.data))
      .catch(() => { localStorage.removeItem("ngg_admin_token"); navigate("/admin/login"); });
    refresh();
  }, [navigate, refresh]);

  const logout = () => {
    localStorage.removeItem("ngg_admin_token");
    localStorage.removeItem("ngg_admin_user");
    navigate("/admin/login");
  };

  const updateStatus = async (ref, status) => {
    try {
      await API.post(`/admin/orders/${ref}/status`, { fulfilment_status: status });
      toast.push(`Status updated to ${status.replace("_", " ")}`, "success");
      refresh();
    } catch (err) {
      toast.push("Could not update status", "error");
    }
  };

  const toggleProduct = async (id) => {
    try {
      await API.post(`/admin/products/${id}/toggle-active`);
      refresh();
    } catch {
      toast.push("Could not toggle product", "error");
    }
  };

  return (
    <div className="min-h-screen bg-warm-50" data-testid="admin-dashboard">
      {/* Topbar */}
      <header className="bg-navy-deep text-white">
        <div className="max-w-[1400px] mx-auto px-6 py-4 flex items-center gap-4 justify-between">
          <Link to="/admin" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy to-teal-dim flex items-center justify-center text-white font-head font-bold text-sm">N</div>
            <div>
              <div className="font-head font-bold text-sm">NECZUX GLOBAL</div>
              <div className="font-mono text-[10px] text-teal-bright tracking-widest uppercase">Admin Console</div>
            </div>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link to="/" className="text-white/70 hover:text-teal-bright"><i className="fas fa-arrow-up-right-from-square" /> View Store</Link>
            <span className="text-white/40">|</span>
            <span className="text-white/80"><i className="fas fa-user-circle mr-1" />{me?.email || "admin"}</span>
            <button onClick={logout} className="ngg-btn !text-white !border-white/30 !py-2 !px-3 text-xs hover:!bg-white/10" data-testid="admin-logout">Sign out</button>
          </div>
        </div>
        <div className="max-w-[1400px] mx-auto px-6 flex gap-1 overflow-x-auto">
          {[
            ["overview", "fa-chart-line", "Overview"],
            ["orders", "fa-receipt", "Orders"],
            ["products", "fa-box", "Products"],
            ["suppliers", "fa-truck-ramp-box", "Suppliers"],
            ["revenue", "fa-coins", "Revenue Split"],
          ].map(([k, ic, lbl]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={`px-4 py-2.5 text-sm font-head font-semibold border-b-2 transition whitespace-nowrap ${tab === k ? "border-teal text-teal-bright" : "border-transparent text-white/70 hover:text-white"}`}
              data-testid={`admin-tab-${k}`}
            >
              <i className={`fas ${ic} mr-1.5 text-xs`} /> {lbl}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-6 py-8">
        {loading && <div className="text-center text-ink-muted py-10">Loading…</div>}

        {tab === "overview" && stats && (
          <div data-testid="overview-tab">
            <h1 className="text-2xl font-head font-bold text-navy mb-6">Overview</h1>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard icon="fa-cart-shopping" label="Today's orders" value={stats.today_orders} />
              <StatCard icon="fa-cedi-sign" label="Today's revenue" value={fmtGHS(stats.today_revenue)} />
              <StatCard icon="fa-clock" label="Pending fulfilments" value={stats.pending_fulfilments} accent />
              <StatCard icon="fa-coins" label="Lifetime revenue" value={fmtGHS(stats.total_revenue)} />
            </div>
            <div className="ngg-card p-5">
              <h3 className="font-head font-bold text-navy mb-4">Latest orders</h3>
              <OrdersTable orders={orders.slice(0, 6)} onStatus={updateStatus} onAssign={setCourierOrder} />
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div data-testid="orders-tab">
            <h1 className="text-2xl font-head font-bold text-navy mb-6">All Orders ({orders.length})</h1>
            <div className="ngg-card p-5">
              <OrdersTable orders={orders} onStatus={updateStatus} onAssign={setCourierOrder} />
            </div>
          </div>
        )}

        {tab === "products" && (
          <div data-testid="products-tab">
            <h1 className="text-2xl font-head font-bold text-navy mb-6">Products ({products.length})</h1>
            <div className="ngg-card overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-warm-50 text-left">
                  <tr>
                    <th className="px-4 py-3 font-head text-navy">Product</th>
                    <th className="px-4 py-3 font-head text-navy">Category</th>
                    <th className="px-4 py-3 font-head text-navy">Brand</th>
                    <th className="px-4 py-3 font-head text-navy">Cost (admin)</th>
                    <th className="px-4 py-3 font-head text-navy">Selling</th>
                    <th className="px-4 py-3 font-head text-navy">Margin</th>
                    <th className="px-4 py-3 font-head text-navy">Status</th>
                    <th className="px-4 py-3 font-head text-navy"></th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id} className="border-t border-navy/5" data-testid={`product-row-${p.id}`}>
                      <td className="px-4 py-3 font-head font-semibold text-navy">{p.name}</td>
                      <td className="px-4 py-3 text-ink-muted capitalize">{p.category.replace("-", " ")}</td>
                      <td className="px-4 py-3 text-ink-muted">{p.brand}</td>
                      <td className="px-4 py-3 text-ink-muted">{fmtGHS(p.supplier_cost)}</td>
                      <td className="px-4 py-3 font-semibold text-navy">{fmtGHS(p.selling_price)}</td>
                      <td className="px-4 py-3 text-emerald-500 font-semibold">{fmtGHS(p.selling_price - p.supplier_cost)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-head font-semibold px-2 py-1 rounded ${p.is_active ? "bg-emerald-50 text-emerald-700" : "bg-warm-100 text-ink-muted"}`}>
                          {p.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => toggleProduct(p.id)} className="text-xs font-semibold text-teal-dim hover:text-navy" data-testid={`toggle-${p.id}`}>
                          {p.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "suppliers" && (
          <div data-testid="suppliers-tab">
            <h1 className="text-2xl font-head font-bold text-navy mb-2">Suppliers ({suppliers.length})</h1>
            <p className="text-sm text-ink-muted mb-6"><i className="fas fa-shield-halved text-teal-dim mr-1" /> Internal only — never visible to customers.</p>
            <div className="grid md:grid-cols-2 gap-4">
              {suppliers.map((s) => (
                <div key={s.id} className="ngg-card p-5" data-testid={`supplier-${s.id}`}>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="font-head font-bold text-navy">{s.name}</h4>
                      <p className="text-xs text-ink-muted">{s.country} · {s.is_local ? "Local" : "International"}</p>
                    </div>
                    {s.is_verified && <span className="text-[10px] font-bold uppercase text-emerald-500"><i className="fas fa-circle-check mr-1" />Verified</span>}
                  </div>
                  <p className="text-xs text-ink-muted">URL: <a href={s.source_url} target="_blank" rel="noreferrer" className="text-teal-dim hover:text-navy">{s.source_url}</a></p>
                  <p className="text-xs text-ink-muted">Email: {s.contact_email || "—"}</p>
                  <p className="text-xs text-ink-muted">Phone: {s.contact_phone || "—"}</p>
                  <p className="text-xs text-ink-muted">Payment: {s.payment_method.replace("_", " ")}</p>
                  <p className="text-xs text-ink-muted">Subaccount: <span className="font-mono">{s.paystack_subaccount_code || "—"}</span></p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "revenue" && stats && (
          <div data-testid="revenue-tab">
            <h1 className="text-2xl font-head font-bold text-navy mb-2">Revenue Split</h1>
            <p className="text-sm text-ink-muted mb-6">Suppliers receive their cost price; Neczux keeps the 15% markup on cost. Delivery fees stay with Neczux.</p>
            <div className="grid md:grid-cols-2 gap-4 mb-6">
              <StatCard icon="fa-building" label="Neczux earnings" value={fmtGHS(stats.neczux_earnings)} accent />
              <StatCard icon="fa-truck" label="Supplier payouts" value={fmtGHS(stats.supplier_payouts)} />
            </div>
            <div className="ngg-card p-5">
              <h3 className="font-head font-bold text-navy mb-3">Per-order breakdown</h3>
              <table className="w-full text-sm">
                <thead className="text-left">
                  <tr className="border-b border-navy/5">
                    <th className="py-2 font-head text-navy">Reference</th>
                    <th className="py-2 font-head text-navy">Customer</th>
                    <th className="py-2 font-head text-navy">Total</th>
                    <th className="py-2 font-head text-navy">Neczux margin</th>
                    <th className="py-2 font-head text-navy">Supplier payout</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.filter(o => o.payment_status === "paid").map(o => (
                    <tr key={o.id} className="border-b border-navy/5">
                      <td className="py-2 font-mono text-xs">{o.order_reference}</td>
                      <td className="py-2 text-ink-muted">{o.customer_name}</td>
                      <td className="py-2 font-semibold text-navy">{fmtGHS(o.total_amount)}</td>
                      <td className="py-2 text-emerald-500 font-semibold">{fmtGHS(o.neczux_cut)}</td>
                      <td className="py-2 text-teal-dim font-semibold">{fmtGHS(o.supplier_cut)}</td>
                    </tr>
                  ))}
                  {orders.filter(o => o.payment_status === "paid").length === 0 && (
                    <tr><td colSpan={5} className="py-6 text-center text-ink-muted">No paid orders yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {courierOrder && (
        <CourierAssignModal
          order={courierOrder}
          onClose={() => setCourierOrder(null)}
          onAssigned={() => { setCourierOrder(null); refresh(); }}
        />
      )}
    </div>
  );
}

function StatCard({ icon, label, value, accent }) {
  return (
    <div className={`ngg-card p-5 ${accent ? "border-l-4 border-l-teal" : ""}`} data-testid={`stat-${label}`}>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-warm-100 text-navy flex items-center justify-center"><i className={`fas ${icon}`} /></div>
        <div>
          <p className="text-xs uppercase font-mono text-ink-muted tracking-widest">{label}</p>
          <p className="font-head font-extrabold text-navy text-2xl">{value}</p>
        </div>
      </div>
    </div>
  );
}

function OrdersTable({ orders, onStatus, onAssign }) {
  if (orders.length === 0) return <p className="text-ink-muted text-sm py-6 text-center">No orders yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left">
          <tr className="border-b border-navy/8">
            <th className="py-2 px-2 font-head text-navy">Reference</th>
            <th className="py-2 px-2 font-head text-navy">Customer</th>
            <th className="py-2 px-2 font-head text-navy">Total</th>
            <th className="py-2 px-2 font-head text-navy">Payment</th>
            <th className="py-2 px-2 font-head text-navy">Fulfilment</th>
            <th className="py-2 px-2 font-head text-navy">Type</th>
            <th className="py-2 px-2 font-head text-navy">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map(o => (
            <tr key={o.id} className="border-b border-navy/5" data-testid={`order-row-${o.order_reference}`}>
              <td className="py-2 px-2 font-mono text-xs">{o.order_reference}</td>
              <td className="py-2 px-2">
                <p className="font-head font-semibold text-navy text-xs">{o.customer_name}</p>
                <p className="text-[11px] text-ink-muted">{o.customer_email}</p>
              </td>
              <td className="py-2 px-2 font-semibold text-navy">{fmtGHS(o.total_amount)}</td>
              <td className="py-2 px-2"><Badge value={o.payment_status} /></td>
              <td className="py-2 px-2"><Badge value={o.fulfilment_status} /></td>
              <td className="py-2 px-2 text-ink-muted text-xs capitalize">{o.fulfilment_type.replace("_", " ")}</td>
              <td className="py-2 px-2 space-x-1">
                {o.fulfilment_type !== "international_shipping" && o.payment_status === "paid" && !o.courier_assigned && (
                  <button onClick={() => onAssign(o)} className="text-xs font-semibold text-teal-dim hover:text-navy" data-testid={`assign-courier-${o.order_reference}`}>Assign Courier</button>
                )}
                {o.payment_status === "paid" && o.fulfilment_status !== "delivered" && (
                  <button onClick={() => onStatus(o.order_reference, "delivered")} className="text-xs font-semibold text-emerald-500 hover:text-emerald-700" data-testid={`mark-delivered-${o.order_reference}`}>Mark Delivered</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Badge({ value }) {
  const colors = {
    paid: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    failed: "bg-red-50 text-red-700",
    refunded: "bg-warm-100 text-ink-muted",
    delivered: "bg-emerald-50 text-emerald-700",
    in_transit: "bg-blue-50 text-blue-700",
    assigned: "bg-teal/10 text-teal-dim",
    processing: "bg-amber-50 text-amber-700",
    cancelled: "bg-red-50 text-red-700",
  };
  return <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded ${colors[value] || "bg-warm-100 text-ink-muted"}`}>{value.replace("_", " ")}</span>;
}

function CourierAssignModal({ order, onClose, onAssigned }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const toast = useToast();

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await API.post(`/admin/orders/${order.order_reference}/assign-courier`, { courier_name: name, courier_phone: phone });
      setResult(data);
      toast.push("Courier assigned. WhatsApp link ready.", "success");
    } catch {
      toast.push("Could not assign courier", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-navy-deep/70 flex items-center justify-center z-50 px-4" data-testid="courier-modal">
      <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-lg">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-head font-bold text-navy text-lg">Assign Courier</h3>
            <p className="text-xs text-ink-muted">Order {order.order_reference}</p>
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-navy" aria-label="Close" data-testid="courier-close"><i className="fas fa-xmark text-lg" /></button>
        </div>

        {!result ? (
          <form onSubmit={submit} className="space-y-3" data-testid="courier-form">
            <label className="block">
              <span className="block text-xs font-head font-semibold text-navy mb-1.5">Courier Name *</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal" data-testid="courier-name" />
            </label>
            <label className="block">
              <span className="block text-xs font-head font-semibold text-navy mb-1.5">Courier Phone (WhatsApp) *</span>
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+233..." className="w-full px-3.5 py-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal" data-testid="courier-phone" />
            </label>
            <button type="submit" disabled={submitting} className="ngg-btn ngg-btn-navy w-full disabled:opacity-60" data-testid="courier-submit">
              {submitting ? "Assigning…" : "Generate WhatsApp Brief"}
            </button>
          </form>
        ) : (
          <div className="space-y-3" data-testid="courier-result">
            <p className="text-sm text-ink-muted">Tap below to send the courier their full pickup + delivery brief on WhatsApp.</p>
            <div className="bg-warm-50 border border-navy/8 rounded-md p-3 text-xs whitespace-pre-line text-ink-muted">
              {result.message}
            </div>
            <a href={result.whatsapp_link} target="_blank" rel="noreferrer" className="ngg-btn !bg-emerald-500 !border-emerald-500 text-white hover:!bg-emerald-600 w-full" data-testid="courier-whatsapp">
              <i className="fab fa-whatsapp" /> Send on WhatsApp
            </a>
            <button onClick={onAssigned} className="ngg-btn ngg-btn-navy w-full" data-testid="courier-done">Done</button>
          </div>
        )}
      </div>
    </div>
  );
}
