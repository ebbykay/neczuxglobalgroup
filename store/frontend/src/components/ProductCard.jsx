import React from "react";
import { Link } from "react-router-dom";
import { fmtGHS } from "../api";
import { useCart } from "../CartContext.jsx";
import { useToast } from "../toast.jsx";

export function ProductCard({ product, index = 0 }) {
  const { add } = useCart();
  const toast = useToast();
  const isLocal = product.delivery_type === "local_same_day";

  return (
    <article
      className="ngg-card overflow-hidden flex flex-col group animate-fadeUp"
      style={{ animationDelay: `${index * 50}ms` }}
      data-testid={`product-card-${product.id}`}
    >
      <Link to={`/product/${product.slug}`} className="block relative aspect-square bg-warm-100 overflow-hidden" data-testid={`product-image-${product.id}`}>
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-ink-soft">
            <i className="fas fa-image text-4xl" />
          </div>
        )}
        <span
          className={`absolute top-3 left-3 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
            isLocal ? "bg-emerald-500 text-white" : "bg-teal text-ink"
          }`}
          data-testid={`delivery-badge-${product.id}`}
        >
          <i className={`fas ${isLocal ? "fa-bolt" : "fa-globe"} mr-1`} />
          {isLocal ? "Same Day" : product.delivery_estimate}
        </span>
        {product.is_featured && (
          <span className="absolute top-3 right-3 bg-navy text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
            <i className="fas fa-star mr-1" /> Featured
          </span>
        )}
      </Link>
      <div className="p-4 flex flex-col flex-1">
        <p className="text-xs font-mono text-teal-dim uppercase tracking-wider mb-1.5">{product.brand}</p>
        <Link to={`/product/${product.slug}`} className="font-head font-semibold text-navy text-[0.95rem] leading-snug mb-2 line-clamp-2 hover:text-teal-dim transition" data-testid={`product-name-${product.id}`}>
          {product.name}
        </Link>
        {product.rating > 0 && (
          <div className="flex items-center gap-1.5 mb-3 text-xs text-ink-muted">
            <span className="text-amber-400 tracking-tight">{"★".repeat(Math.round(product.rating))}<span className="text-ink-soft">{"★".repeat(5 - Math.round(product.rating))}</span></span>
            <span>({product.reviews_count})</span>
          </div>
        )}
        <div className="mt-auto flex items-end justify-between gap-2">
          <span className="font-head font-bold text-navy text-lg" data-testid={`product-price-${product.id}`}>{fmtGHS(product.selling_price)}</span>
          <button
            disabled={product.stock <= 0} onClick={() => { add(product, 1); toast.push(`${product.name} added to cart`, "success"); }}
            className="ngg-btn ngg-btn-teal !py-2 !px-3 text-xs"
            data-testid={`add-to-cart-${product.id}`}
            aria-label={`Add ${product.name} to cart`}
          >
            <i className="fas fa-bag-shopping" /> Add
          </button>
        </div>
      </div>
    </article>
  );
}
