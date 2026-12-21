import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listProducts, categoriesFromProducts, CATEGORY_ICONS } from "../api";
import { ProductCard } from "../components/ProductCard";

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const c = new AbortController();
    listProducts({signal:c.signal}).then(p => { setCategories(categoriesFromProducts(p)); setFeatured(p.slice(0,4)); })
      .catch(e => { if(!c.signal.aborted) setError(e.message); })
      .finally(() => { if(!c.signal.aborted) setLoading(false); });
    return () => c.abort();
  }, []);

  return (
    <div data-testid="home-page">
      {/* HERO */}
      <section className="relative bg-navy-deep text-white pt-16 md:pt-24 pb-20 overflow-hidden bg-dot-grid">
        <div className="max-w-[1240px] mx-auto px-6 grid lg:grid-cols-[1.2fr_1fr] gap-10 items-center relative z-10">
          <div className="animate-fadeUp">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal/10 border border-teal/30 text-teal-bright font-mono text-xs tracking-widest uppercase mb-5" data-testid="hero-badge">
              <i className="fas fa-circle text-[6px]" /> Vision Meets Venture
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-head font-extrabold leading-[1.05] tracking-tight mb-5 text-white">
              Your Complete <span className="text-teal-bright">Technology</span> Store.
            </h1>
            <p className="text-white/75 text-lg leading-relaxed max-w-xl mb-8">
              From workstations and routers to office equipment and software licences — explore the sample catalogue as we develop the Neczux technology store.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/search" className="ngg-btn ngg-btn-teal" data-testid="hero-cta-shop">
                Browse the Store <i className="fas fa-arrow-right" />
              </Link>
              <Link to="/track" className="ngg-btn !text-white !border-white/30 hover:!bg-white/10" data-testid="hero-cta-track">
                <i className="fas fa-truck" /> Track an Order
              </Link>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 mt-8 text-sm text-white/60 font-head font-medium">
              {[
                ["fa-shield-halved", "Development preview"],
                ["fa-box", "Sample catalogue"],
                ["fa-lock", "Purchases disabled"],
              ].map(([i, t]) => (
                <span key={t} className="flex items-center gap-2"><i className={`fas ${i} text-teal text-xs`} />{t}</span>
              ))}
            </div>
          </div>

          <div className="hidden lg:block relative w-[360px] h-[360px] mx-auto">
            <div className="absolute inset-0 rounded-full border border-teal/20 animate-pulse-ring" />
            <div className="absolute top-1/2 left-1/2 w-[75%] h-[75%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-teal/30 animate-pulse-ring" style={{ animationDelay: "0.8s" }} />
            <div className="absolute top-1/2 left-1/2 w-[50%] h-[50%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-teal/50 animate-pulse-ring" style={{ animationDelay: "1.6s" }} />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full bg-gradient-to-br from-navy to-teal-dim flex flex-col items-center justify-center border-2 border-teal/50 shadow-[0_0_40px_rgba(46,207,190,0.3)]">
              <i className="fas fa-store text-3xl text-teal-bright" />
              <span className="font-mono text-[10px] tracking-widest text-white/80 mt-1">SHOP NOW</span>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-navy-deep to-transparent" />
      </section>

      {/* CATEGORIES */}
      <section className="py-20 bg-white" data-testid="categories-section">
        <div className="max-w-[1240px] mx-auto px-6">
          <div className="text-center mb-12">
            <span className="font-mono text-xs uppercase tracking-widest text-teal block mb-3">Shop by Category</span>
            <h2 className="text-3xl md:text-4xl font-head font-bold text-navy">Explore Our Catalogue</h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((c, idx) => (
              <Link
                key={c.slug}
                to={`/category/${c.slug}`}
                className="ngg-card p-7 flex flex-col group animate-fadeUp"
                style={{ animationDelay: `${idx * 60}ms` }}
                data-testid={`category-card-${c.slug}`}
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-navy to-teal-dim flex items-center justify-center text-white text-xl shrink-0">
                    <i className={`fas ${CATEGORY_ICONS[c.slug] || "fa-box"}`} />
                  </div>
                  <div>
                    <h3 className="font-head font-bold text-navy text-[1.05rem] leading-snug">{c.name}</h3>
                    <span className="text-xs text-teal-dim font-semibold mt-0.5 block">{c.product_count} sample listing{c.product_count === 1 ? "" : "s"}</span>
                  </div>
                </div>
                <p className="text-sm text-ink-muted leading-relaxed flex-1">{c.description}</p>
                <span className="mt-5 inline-flex items-center gap-1 text-teal-dim font-head font-semibold text-sm group-hover:gap-2 transition-all">
                  Browse {c.name} <i className="fas fa-arrow-right text-xs" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED */}
      <section className="py-20 bg-warm-50" data-testid="featured-section">
        <div className="max-w-[1240px] mx-auto px-6">
          <div className="flex items-end justify-between mb-10 gap-4">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest text-teal block mb-2">Sample products</span>
              <h2 className="text-2xl md:text-3xl font-head font-bold text-navy">Discover products</h2>
            </div>
            <Link to="/search" className="hidden sm:inline-flex items-center gap-1.5 text-sm font-head font-semibold text-teal-dim hover:text-navy transition">
              View all <i className="fas fa-arrow-right text-xs" />
            </Link>
          </div>
          {error && <p role="alert" className="text-red-700 mb-4">{error} — refresh to retry.</p>}
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[0,1,2,3].map(i => (<div key={i} className="aspect-[3/4] bg-warm-100 rounded-lg animate-pulse" />))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featured.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
        </div>
      </section>

    </div>
  );
}
