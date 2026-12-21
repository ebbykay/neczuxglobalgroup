import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { listProducts, CATEGORY_ICONS } from "../api";
import { ProductCard } from "../components/ProductCard";

const CATEGORY_NAMES = { technology:"Technology", digital:"Digital", lifestyle:"Lifestyle", software:"Software" };

export default function Category() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = searchParams.get("sort") || "featured";
  const inStock = searchParams.get("in_stock") === "1";
  const search = searchParams.get("q") || "";

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true); setError("");
    const c = new AbortController();
    listProducts({category:slug, sort, inStock, q:search, signal:c.signal})
      .then(setProducts).catch(e=>{ if(!c.signal.aborted) {setError(e.message);setProducts([]);} })
      .finally(()=>{if(!c.signal.aborted) setLoading(false);});
    return ()=>c.abort();
  }, [slug, sort, inStock, search]);

  const brands = useMemo(() => {
    const set = new Set(products.map((p) => p.brand).filter(Boolean));
    return [...set].sort();
  }, [products]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "" || value == null || value === false) next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const title = CATEGORY_NAMES[slug] || slug?.replace(/-/g," ") || "All Products";

  return (
    <div data-testid="category-page">
      {/* Hero */}
      <section className="bg-navy-deep text-white py-12 md:py-16 bg-dot-grid">
        <div className="max-w-[1240px] mx-auto px-6 text-center relative z-10">
          <nav className="text-sm text-white/60 mb-3 flex justify-center items-center gap-2" data-testid="breadcrumb">
            <Link to="/" className="hover:text-teal">Home</Link>
            <i className="fas fa-chevron-right text-[10px]" />
            <span className="text-teal-bright">{title}</span>
          </nav>
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-teal/15 text-teal-bright mb-4">
            <i className={`fas ${CATEGORY_ICONS[slug] || "fa-box"} text-xl`} />
          </div>
          <h1 className="text-3xl md:text-4xl font-head font-bold tracking-tight mb-3 text-white">{title}</h1>
          <p className="text-white/70 max-w-2xl mx-auto">
            Sample catalogue for development testing. Delivery and purchasing are not available.
          </p>
        </div>
      </section>

      <div className="max-w-[1240px] mx-auto px-6 py-12 grid lg:grid-cols-[260px_1fr] gap-10">
        {/* Sidebar filters */}
        <aside className="space-y-6" data-testid="filter-sidebar">
          <div>
            <h3 className="font-head font-semibold text-navy mb-3 text-sm">Sort by</h3>
            <select
              value={sort}
              onChange={(e) => setParam("sort", e.target.value)}
              className="w-full p-2.5 rounded-md border border-navy/15 bg-white text-sm focus:outline-none focus:border-teal"
              data-testid="sort-select"
            >
              <option value="featured">Default</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
            </select>
          </div>

          <div>
            <h3 className="font-head font-semibold text-navy mb-3 text-sm">Availability</h3>
            <label className="flex items-center gap-2 cursor-pointer text-sm" data-testid="filter-instock">
              <input type="checkbox" checked={inStock} onChange={(e) => setParam("in_stock", e.target.checked ? "1" : "")} className="accent-teal-dim" />
              <span>In stock only</span>
            </label>
          </div>

          {brands.length > 0 && (
            <div>
              <h3 className="font-head font-semibold text-navy mb-3 text-sm">Brands</h3>
              <div className="space-y-1 text-sm text-ink-muted">
                {brands.map((b) => (<div key={b} className="flex items-center gap-2"><i className="fas fa-circle text-[5px] text-teal" />{b}</div>))}
              </div>
            </div>
          )}

          <Link to={`/category/${slug}`} onClick={() => setSearchParams({})} className="text-xs font-head font-semibold text-teal-dim hover:text-navy" data-testid="reset-filters">
            <i className="fas fa-rotate-right mr-1" /> Reset filters
          </Link>
        </aside>

        {/* Products grid */}
        <div>
          <div className="flex justify-between items-center mb-6">
            <p className="text-sm text-ink-muted" data-testid="results-count">{loading ? "Loading…" : `${products.length} product${products.length === 1 ? "" : "s"} found`}</p>
          </div>

          {error && <p role="alert" className="text-red-700 mb-4">{error} — refresh to retry.</p>}
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0,1,2,3,4,5].map(i => (<div key={i} className="aspect-[3/4] bg-warm-100 rounded-lg animate-pulse" />))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 ngg-card p-10" data-testid="no-results">
              <i className="fas fa-box-open text-4xl text-ink-soft mb-4" />
              <h3 className="font-head font-semibold text-navy mb-2">No products match your filters</h3>
              <p className="text-sm text-ink-muted mb-4">Try resetting the filters or browse another category.</p>
              <Link to="/" className="ngg-btn ngg-btn-navy text-sm">Back to home</Link>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
