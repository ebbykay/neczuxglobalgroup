import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCart } from "../cart";
import { COMPANY } from "../api";

export function Header() {
  const { count } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const submitSearch = (e) => {
    e.preventDefault();
    if (searchQ.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQ.trim())}`);
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all backdrop-blur-md ${scrolled ? "bg-white/95 shadow-sm" : "bg-white/90"} border-b border-navy/5`}
      data-testid="store-header"
    >
      <div className="max-w-[1240px] mx-auto px-6 py-3 flex items-center gap-4 lg:gap-8">
        <Link to="/" className="flex items-center gap-2 shrink-0" data-testid="logo-link">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy to-teal-dim flex items-center justify-center text-white font-head font-bold text-sm">
            N
          </div>
          <span className="hidden sm:inline font-head font-bold text-navy text-[1.05rem] tracking-tight">NECZUX GLOBAL</span>
        </Link>

        <form onSubmit={submitSearch} className="hidden md:flex flex-1 max-w-xl relative" data-testid="search-form">
          <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted text-sm" />
          <input
            type="text"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Search products, brands, categories…"
            className="w-full pl-11 pr-4 py-2.5 rounded-full border border-navy/10 text-sm bg-warm-50 focus:outline-none focus:border-teal focus:ring-2 focus:ring-teal/20 transition"
            data-testid="search-input"
          />
        </form>

        <nav className="hidden lg:flex items-center gap-1 font-head text-[0.9rem] font-medium">
          <Link to="/" className="px-3 py-2 rounded-md hover:bg-navy/5 transition" data-testid="nav-shop">Shop</Link>
          <Link to="/category/computing" className="px-3 py-2 rounded-md hover:bg-navy/5 transition" data-testid="nav-computing">Computing</Link>
          <Link to="/category/peripherals" className="px-3 py-2 rounded-md hover:bg-navy/5 transition" data-testid="nav-peripherals">Peripherals</Link>
          <Link to="/track" className="px-3 py-2 rounded-md hover:bg-navy/5 transition flex items-center gap-1.5" data-testid="nav-track">
            <i className="fas fa-truck text-xs text-teal-dim" /> Track Order
          </Link>
        </nav>

        <Link to="/cart" className="relative shrink-0 ml-auto w-10 h-10 rounded-full hover:bg-navy/5 flex items-center justify-center transition" data-testid="cart-link">
          <i className="fas fa-shopping-bag text-navy text-lg" />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-teal text-ink text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center" data-testid="cart-count">
              {count}
            </span>
          )}
        </Link>

        <button
          className="lg:hidden w-10 h-10 flex items-center justify-center rounded-md hover:bg-navy/5"
          onClick={() => setMobileOpen((v) => !v)}
          data-testid="mobile-menu-btn"
          aria-label="Menu"
        >
          <i className={`fas ${mobileOpen ? "fa-xmark" : "fa-bars"} text-navy`} />
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-navy/5 px-6 py-4 flex flex-col gap-2 font-head text-sm" data-testid="mobile-menu">
          <form onSubmit={submitSearch} className="flex relative md:hidden mb-2">
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted text-sm" />
            <input
              type="text"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder="Search…"
              className="w-full pl-11 pr-4 py-2.5 rounded-full border border-navy/10 text-sm bg-warm-50 focus:outline-none focus:border-teal"
            />
          </form>
          <Link to="/" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Shop</Link>
          <Link to="/category/computing" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Computing</Link>
          <Link to="/category/smart-devices" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Smart Devices</Link>
          <Link to="/category/connectivity" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Connectivity</Link>
          <Link to="/category/office-equipment" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Office Equipment</Link>
          <Link to="/category/software" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Software</Link>
          <Link to="/category/peripherals" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Peripherals</Link>
          <Link to="/track" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Track Order</Link>
          <a href="https://neczuxglobal.com" className="px-3 py-2.5 rounded-md hover:bg-navy/5">Main Website ↗</a>
        </div>
      )}
    </header>
  );
}

const SOCIALS = [
  ["facebook-f", "https://www.facebook.com/neczuxglobal"],
  ["x-twitter", "https://x.com/neczuxglobal"],
  ["instagram", "https://www.instagram.com/neczuxglobal"],
  ["linkedin-in", "https://www.linkedin.com/company/neczuxglobal"],
  ["tiktok", "https://www.tiktok.com/@neczuxglobal"],
];

export function Footer() {
  return (
    <footer className="bg-ink text-white pt-16 pb-8" data-testid="store-footer">
      <div className="max-w-[1240px] mx-auto px-6 grid md:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-navy to-teal-dim flex items-center justify-center text-white font-head font-bold text-sm">N</div>
            <span className="font-head font-bold">NECZUX GLOBAL</span>
          </div>
          <p className="text-sm text-white/60 leading-relaxed mb-4">
            Vision Meets Venture. Your complete technology store, delivered across Ghana and worldwide.
          </p>
          <div className="flex flex-col gap-2 text-sm text-white/60">
            <a href={`mailto:${COMPANY.email}`} className="flex items-center gap-2 hover:text-teal transition"><i className="fas fa-envelope text-teal text-xs w-4" />{COMPANY.email}</a>
            <a href={`tel:${COMPANY.phone}`} className="flex items-center gap-2 hover:text-teal transition"><i className="fas fa-phone text-teal text-xs w-4" />{COMPANY.phoneDisplay}</a>
            <p className="flex items-center gap-2"><i className="fas fa-location-dot text-teal text-xs w-4" />Accra, Ghana</p>
          </div>
        </div>
        <div>
          <h4 className="font-head text-sm mb-4">Shop</h4>
          <ul className="space-y-2.5 text-sm text-white/60">
            <li><Link to="/category/computing" className="hover:text-teal transition">Computing</Link></li>
            <li><Link to="/category/smart-devices" className="hover:text-teal transition">Smart Devices</Link></li>
            <li><Link to="/category/connectivity" className="hover:text-teal transition">Connectivity</Link></li>
            <li><Link to="/category/office-equipment" className="hover:text-teal transition">Office Equipment</Link></li>
            <li><Link to="/category/software" className="hover:text-teal transition">Software</Link></li>
            <li><Link to="/category/peripherals" className="hover:text-teal transition">Peripherals</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-head text-sm mb-4">Support</h4>
          <ul className="space-y-2.5 text-sm text-white/60">
            <li><Link to="/track" className="hover:text-teal transition">Track Order</Link></li>
            <li><a href="https://neczuxglobal.com/contact.html" className="hover:text-teal transition">Contact Us</a></li>
            <li><a href={`${COMPANY.whatsappBase}?text=Hi%20Neczux%20Global%2C%20I%20need%20help%20with%20a%20product`} target="_blank" rel="noreferrer" className="hover:text-teal transition">WhatsApp Support</a></li>
            <li><a href="https://neczuxglobal.com/about.html" className="hover:text-teal transition">About Neczux</a></li>
            <li><a href="https://neczuxglobal.com/services.html" className="hover:text-teal transition">Services</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-head text-sm mb-4">Stay Updated</h4>
          <p className="text-sm text-white/60 mb-4">Get exclusive deals, new arrivals, and tech insights — straight to your inbox.</p>
          <form
            className="flex gap-2"
            onSubmit={(e) => { e.preventDefault(); alert("Thanks for subscribing!"); e.target.reset(); }}
            data-testid="newsletter-form"
          >
            <input type="email" required placeholder="Email address" className="flex-1 px-3 py-2.5 rounded-md bg-white/10 border border-white/15 text-white text-sm placeholder:text-white/40 focus:outline-none focus:border-teal" data-testid="newsletter-email" />
            <button type="submit" className="bg-teal text-ink rounded-md px-4 hover:bg-teal-bright transition" data-testid="newsletter-submit"><i className="fas fa-paper-plane text-sm" /></button>
          </form>
          <div className="flex gap-2 mt-5">
            {SOCIALS.map(([icon, url]) => (
              <a key={icon} href={url} target="_blank" rel="noreferrer" className="w-9 h-9 rounded-md bg-white/5 border border-white/10 flex items-center justify-center text-white/70 hover:bg-teal hover:text-ink hover:border-teal transition" aria-label={icon} data-testid={`social-${icon}`}>
                <i className={`fab fa-${icon} text-sm`} />
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="max-w-[1240px] mx-auto px-6 mt-12 pt-6 border-t border-white/8 flex flex-col md:flex-row justify-between gap-3 text-xs text-white/40">
        <p>© {new Date().getFullYear()} Neczux Global Group Ltd. All rights reserved.</p>
        <div className="flex gap-6">
          <a href="https://neczuxglobal.com/privacy-policy.html" className="hover:text-teal transition">Privacy</a>
          <a href="https://neczuxglobal.com/terms-of-service.html" className="hover:text-teal transition">Terms</a>
          <a href="https://neczuxglobal.com/cookie-policy.html" className="hover:text-teal transition">Cookies</a>
        </div>
      </div>
    </footer>
  );
}

export function StoreLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-warm-50">
      <Header />
      <main className="flex-1 pt-[74px]">{children}</main>
      <Footer />
    </div>
  );
}
