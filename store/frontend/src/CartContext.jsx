import React, { createContext, useContext, useEffect, useState } from 'react';
import { CART_KEY, changeQuantity, sanitizeCart } from './cart.js';

const CartContext = createContext(null);
function readCart() {
  try { return sanitizeCart(JSON.parse(localStorage.getItem(CART_KEY))); }
  catch { return {}; }
}
export function CartProvider({ children }) {
  const [cart, setCart] = useState(readCart);
  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* storage unavailable */ }
  }, [cart]);
  return <CartContext.Provider value={{
    cart,
    count: Object.values(cart).reduce((sum, quantity) => sum + quantity, 0),
    change: (id, delta, max) => setCart(previous => changeQuantity(previous, id, delta, max)),
    clear: () => setCart({}),
  }}>{children}</CartContext.Provider>;
}
export const useCart = () => useContext(CartContext);
