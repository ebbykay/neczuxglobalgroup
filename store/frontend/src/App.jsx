import React, {useState} from 'react';
import {Routes,Route,Link,Navigate} from 'react-router-dom';
import {CartProvider} from './CartContext.jsx';
import {ToastProvider} from './toast.jsx';
import {StoreLayout} from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Category from './pages/Category.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Confirmation from './pages/Confirmation.jsx';
import TrackOrder from './pages/TrackOrder.jsx';
import Search from './pages/Search.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
export default function App() {
  const [token,setToken]=useState('');
  return <ToastProvider><CartProvider><StoreLayout><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/store" element={<Navigate to="/" replace/>}/>
    <Route path="/category/:slug" element={<Category/>}/>
    <Route path="/product/:slug" element={<ProductDetail/>}/>
    <Route path="/cart" element={<Cart/>}/>
    <Route path="/checkout" element={<Checkout/>}/>
    <Route path="/confirmation/:code" element={<Confirmation/>}/>
    <Route path="/track" element={<TrackOrder/>}/>
    <Route path="/search" element={<Search/>}/>
    <Route path="/admin/login" element={<AdminLogin onLogin={setToken}/>}/>
    <Route path="/admin" element={<AdminDashboard token={token} logout={()=>setToken('')}/>}/>
    <Route path="*" element={<section className="max-w-xl mx-auto py-20 px-6 text-center"><h1>Page not found</h1><Link to="/" className="ngg-btn ngg-btn-navy mt-5">Back to store</Link></section>}/>
  </Routes></StoreLayout></CartProvider></ToastProvider>;
}
