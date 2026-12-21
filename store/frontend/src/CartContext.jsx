import React, { createContext, useContext, useEffect, useState } from 'react';
import { CART_KEY, changeQuantity, sanitizeCart } from './cart.js';
import { listProducts } from './api.js';
const CartContext = createContext(null);
function readCart() {
  try { return sanitizeCart(JSON.parse(localStorage.getItem(CART_KEY))); }
  catch { return {}; }
}
export function CartProvider({children}) {
  const [cart,setCart] = useState(readCart);
  const [products,setProducts] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  useEffect(() => {
    const c = new AbortController();
    listProducts({signal:c.signal}).then(rows => {
      setProducts(rows);
      setCart(previous => Object.fromEntries(rows.filter(p => previous[p.id] && p.stock > 0)
        .map(p => [p.id, Math.min(previous[p.id],p.stock,99)])));
      setLoading(false);
    }).catch(e => { if (!c.signal.aborted) { setError(e.message); setLoading(false); } });
    return () => c.abort();
  },[]);
  useEffect(() => { try { localStorage.setItem(CART_KEY,JSON.stringify(cart)); } catch {} },[cart]);
  const items = products.filter(p=>cart[p.id]).map(p=>({...p,qty:cart[p.id],image:p.images[0]}));
  const count = Object.values(cart).reduce((a,b)=>a+b,0);
  const subtotal = items.reduce((sum,p)=>sum+p.price*p.qty,0);
  return <CartContext.Provider value={{cart,items,count,subtotal,loading,error,
    add:(product,qty=1)=>setCart(c=>changeQuantity(c,product.id,qty,product.stock)),
    update:(id,qty)=>setCart(c=>changeQuantity(c,id,qty-(c[id]||0),products.find(p=>p.id===id)?.stock||0)),
    remove:id=>setCart(c=>changeQuantity(c,id,-99)),
    clear:()=>setCart({}),
  }}>{children}</CartContext.Provider>;
}
export const useCart=()=>useContext(CartContext);
