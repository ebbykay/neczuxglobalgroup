import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useCart } from '../CartContext.jsx';

export default function Layout() {
  const { count } = useCart();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  return <>
    <a className="skip" href="#content" onClick={event => { event.preventDefault(); document.getElementById("content").focus(); }}>Skip to content</a>
    <div className="announcement">Development preview · Sample products only · No real purchases</div>
    <header className="header"><div className="shell header-inner">
      <Link className="brand" to="/">NECZUX <span>STORE</span></Link>
      <nav aria-label="Store navigation">
        <NavLink to="/" end>Home</NavLink><NavLink to="/search">Shop</NavLink><NavLink to="/track">Track order</NavLink>
      </nav>
      <form className="header-search" role="search" onSubmit={e => { e.preventDefault(); navigate('/search?' + new URLSearchParams({ q: query })); }}>
        <input aria-label="Search products" placeholder="Search products" value={query} onChange={e => setQuery(e.target.value)}/><button type="submit">Search</button>
      </form>
      <Link className="bag" to="/cart">Bag ({count})</Link>
    </div></header>
    <main id="content" className="shell" tabIndex={-1}><Outlet/></main>
    <footer><div className="shell footer-inner">
      <div><div className="brand">NECZUX <span>STORE</span></div><p>Vision Meets Venture</p></div>
      <nav aria-label="Footer navigation"><Link to="/search">Shop</Link><Link to="/track">Track order</Link><Link to="/admin/login">Admin</Link><a href="https://ebbykay.github.io/neczuxglobalgroup/">Corporate website</a></nav>
    </div></footer>
  </>;
}
