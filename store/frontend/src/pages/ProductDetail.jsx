import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { API, fmtGHS, COMPANY } from "../api";
import { useCart } from "../cart";
import { useToast } from "../toast";
import { ProductCard } from "../components/ProductCard";

export default function ProductDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [activeTab, setActiveTab] = useState("description");
  const [qty, setQty] = useState(1);
  const { add } = useCart();
  const toast = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    setActiveImage(0);
    setActiveTab("description");
    setQty(1);
    window.scrollTo({ top: 0 });
    API.get(`/products/${slug}`)
      .then((r) => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="max-w-[1240px] mx-auto px-6 py-20 text-center text-ink-muted">Loading…</div>;
  if (!data) return (
    <div className="max-w-[1240px] mx-auto px-6 py-20 text-center" data-testid="product-not-found">
      <h1 className="text-2xl font-head font-bold text-navy mb-2">Product not found</h1>
      <Link to="/" className="ngg-btn ngg-btn-navy text-sm">Back to store</Link>
    </div>
  );

  const { product, related, reviews } = data;
  const isLocal = product.delivery_type === "local_same_day";

  const handleBuyNow = () => {
    add(product, qty);
    navigate("/checkout");
  };

  const whatsappMsg = `Hi Neczux, I'd like to ask about: ${product.name}`;
  const whatsappUrl = `${COMPANY.whatsappBase}?text=${encodeURIComponent(whatsappMsg)}`;

  return (
    <div data-testid="product-page">
      <div className="max-w-[1240px] mx-auto px-6 pt-8 pb-12">
        <nav className="text-sm text-ink-muted mb-6 flex items-center gap-2" data-testid="breadcrumb">
          <Link to="/" className="hover:text-navy">Home</Link>
          <i className="fas fa-chevron-right text-[9px]" />
          <Link to={`/category/${product.category}`} className="hover:text-navy capitalize">{product.category.replace("-", " ")}</Link>
          <i className="fas fa-chevron-right text-[9px]" />
          <span className="text-navy font-medium truncate">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-[1.1fr_1fr] gap-10">
          {/* Image gallery */}
          <div>
            <div className="relative aspect-square bg-warm-100 rounded-lg overflow-hidden ngg-card !shadow-sm" data-testid="main-image">
              {product.images?.[activeImage] ? (
                <img src={product.images[activeImage]} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-ink-soft"><i className="fas fa-image text-6xl" /></div>
              )}
              <span
                className={`absolute top-4 left-4 text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${
                  isLocal ? "bg-emerald-500 text-white" : "bg-teal text-ink"
                }`}
                data-testid="delivery-badge"
              >
                <i className={`fas ${isLocal ? "fa-bolt" : "fa-globe"} mr-1.5`} />
                {isLocal ? "Same-Day Delivery" : product.delivery_estimate}
              </span>
            </div>
            {product.images?.length > 1 && (
              <div className="grid grid-cols-5 gap-2 mt-3" data-testid="thumbnail-strip">
                {product.images.slice(0, 5).map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    className={`aspect-square rounded-md overflow-hidden border-2 transition ${activeImage === i ? "border-teal" : "border-transparent"}`}
                    data-testid={`thumb-${i}`}
                  >
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <p className="text-xs font-mono text-teal-dim uppercase tracking-wider mb-2">{product.brand}</p>
            <h1 className="text-3xl md:text-4xl font-head font-bold text-navy mb-3 tracking-tight" data-testid="product-name">{product.name}</h1>

            {product.rating > 0 && (
              <div className="flex items-center gap-2 mb-4 text-sm">
                <span className="text-amber-400">{"★".repeat(Math.round(product.rating))}<span className="text-ink-soft">{"★".repeat(5 - Math.round(product.rating))}</span></span>
                <span className="text-ink-muted">{product.rating} · {product.reviews_count} review{product.reviews_count !== 1 && "s"}</span>
              </div>
            )}

            <div className="text-4xl font-head font-extrabold text-navy mb-4" data-testid="product-price">{fmtGHS(product.selling_price)}</div>

            <div className="ngg-card !shadow-sm p-4 mb-5 flex items-start gap-3">
              <i className={`fas ${isLocal ? "fa-bolt text-emerald-500" : "fa-truck text-teal-dim"} text-lg mt-0.5`} />
              <div>
                <p className="font-head font-semibold text-navy text-sm">{isLocal ? "Same-Day Delivery in Ghana" : `Delivers in ${product.delivery_estimate}`}</p>
                <p className="text-xs text-ink-muted leading-relaxed mt-0.5">
                  {isLocal
                    ? "Order before 2pm — get it the same day, anywhere in Greater Accra."
                    : "International order — we coordinate everything; tracking sent on dispatch."}
                </p>
              </div>
            </div>

            <div className={`mb-5 inline-flex items-center gap-2 text-xs font-head font-semibold ${product.stock_status === "in_stock" ? "text-emerald-500" : "text-amber-500"}`}>
              <span className={`w-2 h-2 rounded-full ${product.stock_status === "in_stock" ? "bg-emerald-500" : "bg-amber-500"}`} />
              {product.stock_status === "in_stock" ? "In Stock — ready to dispatch" : "On Order"}
            </div>

            {/* Quantity + actions */}
            <div className="flex flex-wrap gap-3 items-center mb-4">
              <div className="flex items-center border border-navy/15 rounded-md overflow-hidden" data-testid="qty-selector">
                <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-10 h-10 hover:bg-warm-100 transition" aria-label="Decrease">
                  <i className="fas fa-minus text-xs" />
                </button>
                <span className="w-12 text-center font-head font-semibold" data-testid="qty-value">{qty}</span>
                <button onClick={() => setQty((q) => Math.min(20, q + 1))} className="w-10 h-10 hover:bg-warm-100 transition" aria-label="Increase">
                  <i className="fas fa-plus text-xs" />
                </button>
              </div>
              <button
                onClick={() => { add(product, qty); toast.push(`Added ${qty} × ${product.name} to cart`, "success"); }}
                className="ngg-btn ngg-btn-teal flex-1 min-w-[140px]"
                data-testid="add-to-cart-btn"
              >
                <i className="fas fa-bag-shopping" /> Add to Cart
              </button>
              <button onClick={handleBuyNow} className="ngg-btn ngg-btn-navy flex-1 min-w-[140px]" data-testid="buy-now-btn">
                <i className="fas fa-bolt" /> Buy Now
              </button>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="ngg-btn !bg-emerald-500 !border-emerald-500 text-white !py-2.5 hover:!bg-emerald-600 w-full"
              data-testid="whatsapp-inquiry"
            >
              <i className="fab fa-whatsapp text-base" /> Inquire on WhatsApp
            </a>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-14" data-testid="product-tabs">
          <div className="flex gap-1 border-b border-navy/10 overflow-x-auto">
            {[
              ["description", "Description"],
              ["specifications", "Specifications"],
              ["reviews", `Reviews (${reviews.length})`],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`px-3 sm:px-5 py-3 font-head text-sm font-semibold border-b-2 transition whitespace-nowrap ${activeTab === key ? "border-teal text-navy" : "border-transparent text-ink-muted hover:text-navy"}`}
                data-testid={`tab-${key}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="py-7">
            {activeTab === "description" && (
              <div className="max-w-3xl text-ink-muted leading-relaxed text-[0.95rem]" data-testid="tab-description-content">
                <p>{product.description || "No description available."}</p>
              </div>
            )}
            {activeTab === "specifications" && (
              <div className="max-w-3xl ngg-card !shadow-sm overflow-hidden" data-testid="tab-spec-content">
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(product.specs || {}).map(([k, v]) => (
                      <tr key={k} className="border-b border-navy/5 last:border-0">
                        <td className="py-3 px-5 font-head font-semibold text-navy w-1/3">{k}</td>
                        <td className="py-3 px-5 text-ink-muted">{String(v)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {activeTab === "reviews" && (
              <div className="max-w-3xl space-y-4" data-testid="tab-reviews-content">
                {reviews.length === 0 ? (
                  <p className="text-ink-muted">No reviews yet — be the first to share your thoughts.</p>
                ) : reviews.map((r) => (
                  <div key={r.id} className="ngg-card !shadow-sm p-5">
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="font-head font-semibold text-navy">{r.customer_name}</p>
                      <span className="text-amber-400">{"★".repeat(r.rating)}</span>
                    </div>
                    {r.verified_purchase && <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-500 mb-2"><i className="fas fa-circle-check" /> Verified Purchase</span>}
                    <p className="text-sm text-ink-muted leading-relaxed">{r.review_text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-14" data-testid="related-products">
            <h2 className="text-2xl font-head font-bold text-navy mb-6">Related products</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.slice(0, 4).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
