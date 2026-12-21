import React, { createContext, useContext, useEffect, useState, useCallback } from "react";

const CartContext = createContext(null);

const STORAGE_KEY = "ngg_cart_v1";

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const add = useCallback((product, qty = 1) => {
    setItems((curr) => {
      const idx = curr.findIndex((i) => i.id === product.id);
      if (idx >= 0) {
        const next = [...curr];
        next[idx] = { ...next[idx], qty: Math.min(next[idx].qty + qty, 20) };
        return next;
      }
      return [
        ...curr,
        {
          id: product.id,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          image: product.images?.[0] || "",
          price: product.selling_price,
          delivery_type: product.delivery_type,
          delivery_estimate: product.delivery_estimate,
          qty,
        },
      ];
    });
  }, []);

  const update = useCallback((id, qty) => {
    setItems((curr) => curr.map((i) => (i.id === id ? { ...i, qty: Math.max(1, Math.min(qty, 20)) } : i)));
  }, []);

  const remove = useCallback((id) => {
    setItems((curr) => curr.filter((i) => i.id !== id));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const hasLocal = items.some((i) => i.delivery_type === "local_same_day");
  const hasInternational = items.some((i) => i.delivery_type === "international");

  return (
    <CartContext.Provider value={{ items, add, update, remove, clear, subtotal, count, hasLocal, hasInternational }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
