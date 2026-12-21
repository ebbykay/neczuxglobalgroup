import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { API } from "../api";
import { ProductCard } from "../components/ProductCard";

export default function Search() {
  const [params] = useSearchParams();
  const q = params.get("q") || "";
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    API.get(`/products?search=${encodeURIComponent(q)}`)
      .then((r) => setProducts(r.data))
      .finally(() => setLoading(false));
  }, [q]);

  return (
    <div className="max-w-[1240px] mx-auto px-6 py-12" data-testid="search-page">
      <h1 className="text-2xl font-head font-bold text-navy mb-2">Search Results</h1>
      <p className="text-ink-muted mb-8">{loading ? "Searching…" : `${products.length} result${products.length === 1 ? "" : "s"} for "${q}"`}</p>

      {!loading && products.length === 0 ? (
        <div className="text-center py-16 ngg-card p-10" data-testid="search-empty">
          <i className="fas fa-magnifying-glass text-3xl text-ink-soft mb-4" />
          <h3 className="font-head font-semibold text-navy mb-2">No products found</h3>
          <p className="text-sm text-ink-muted">Try a different keyword or browse a category.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      )}
    </div>
  );
}
