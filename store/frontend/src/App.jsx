import React, { useState } from 'react';
import { HashRouter, Routes, Route, Link } from 'react-router-dom';
import { CartProvider } from './CartContext.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Category from './pages/Category.jsx';
import Search from './pages/Search.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Confirmation from './pages/Confirmation.jsx';
import TrackOrder from './pages/TrackOrder.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';

export default function App() {
  const [token, setToken] = useState('');
  return <CartProvider><HashRouter><Routes><Route element={<Layout/>}>
    <Route index element={<Home/>}/>
    <Route path="search" element={<Search/>}/>
    <Route path="category/:category" element={<Category/>}/>
    <Route path="product/:id" element={<ProductDetail/>}/>
    <Route path="cart" element={<Cart/>}/>
    <Route path="checkout" element={<Checkout/>}/>
    <Route path="confirmation/:code" element={<Confirmation/>}/>
    <Route path="track" element={<TrackOrder/>}/>
    <Route path="admin/login" element={<AdminLogin onLogin={setToken}/>}/>
    <Route path="admin" element={<AdminDashboard token={token} logout={() => setToken('')}/>}/>
    <Route path="*" element={<section><h1>Page not found</h1><Link to="/">Return to store</Link></section>}/>
  </Route></Routes></HashRouter></CartProvider>;
}
