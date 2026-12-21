import React from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { CartProvider } from "./cart";
import { ToastProvider } from "./toast";
import { StoreLayout } from "./components/Layout";

import Home from "./pages/Home";
import Category from "./pages/Category";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Confirmation from "./pages/Confirmation";
import TrackOrder from "./pages/TrackOrder";
import Search from "./pages/Search";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";

function StoreRoutes() {
  return (
    <StoreLayout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/category/:slug" element={<Category />} />
        <Route path="/product/:slug" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/confirmation/:reference" element={<Confirmation />} />
        <Route path="/track" element={<TrackOrder />} />
        <Route path="/search" element={<Search />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </StoreLayout>
  );
}

function NotFound() {
  return (
    <div className="max-w-xl mx-auto py-20 px-6 text-center" data-testid="not-found">
      <h1 className="text-5xl font-head font-extrabold text-navy mb-3">404</h1>
      <p className="text-ink-muted mb-6">This page doesn't exist.</p>
      <a href="/" className="ngg-btn ngg-btn-navy">Back to store</a>
    </div>
  );
}

export default function App() {
  const { pathname, search } = useLocation();
  if (pathname === "/store" || pathname.startsWith("/store/")) {
    return <Navigate to={(pathname.slice(6) || "/") + search} replace />;
  }
  const isAdmin = pathname.startsWith("/admin");
  return (
    <ToastProvider>
      <CartProvider>
        {isAdmin ? (
          <Routes>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/*" element={<AdminDashboard />} />
          </Routes>
        ) : (
          <StoreRoutes />
        )}
      </CartProvider>
    </ToastProvider>
  );
}
