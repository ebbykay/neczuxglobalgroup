# Neczux Global Store — PRD

## Original problem statement
Full-stack dropshipping technology store for Neczux Global Group Ltd. extending the existing static neczuxglobal.com site (navy / turquoise / warm-white branding, `/app/styles/main.css`). Customer pages: home, category listing, product detail, cart, checkout, confirmation, order tracking. Admin login + dashboard for products, suppliers, orders, courier assignment, revenue splits. Supplier info & cost pricing hidden from all public APIs/UI. Seeded products, local (same-day courier) vs international (supplier ships) fulfilment, Paystack checkout with split payments, Airtable mirroring (base app8b0QJBSkgZfyve, table Orders), Resend notifications, update existing `products.html` links to the store.
User said: "No need for clarification, just proceed with your best judgment."

## Architecture (as built)
- Static legacy site at /app/*.html (unchanged except products.html links → /store/category/<slug> + hero CTA "/store/")
- Backend: FastAPI `/app/backend/server.py`, MongoDB (collections: users, products, suppliers, store_orders, product_reviews)
- Frontend: React (CRA + Tailwind) `/app/frontend/src` — pages Home, Category, ProductDetail, Cart, Checkout, Confirmation, TrackOrder, Search, AdminLogin, AdminDashboard
- `/store/*` paths redirect to the same route without the prefix (so products.html links work when store is served on the main domain)
- Supabase stack from the original spec was replaced by FastAPI + MongoDB + custom JWT admin auth (platform stack)

## Implemented (Dec 2026)
- 6 categories, 10 seeded products, 4 seeded suppliers, 7 reviews
- Public product/order APIs strip supplier_id, supplier_cost, cuts
- Checkout recomputes prices server-side; local delivery fee GHS 35; fulfilment type local/international/mixed
- Paystack: initialize + verify + webhook (HMAC-SHA512 signature) + dynamic flat split to supplier subaccounts (only if every supplier has a subaccount code) + callback_url to /confirmation (verifies on return)
- Resend emails (customer, supplier for international, admin, courier-assigned) with branded template
- Airtable order sync on payment
- Admin: stats, orders, assign courier (WhatsApp link generation), status update, product active toggle, suppliers list, revenue split view

## Iteration 2 fixes (Dec 2026) — tests: /app/test_reports/iteration_1.json, iteration_2.json; pytest 27/27
- Search regex escaped; order refs NGX-YYYYMMDD-8hex; login lockout (5 fails/email → 15 min 429); seed_admin never resets existing password
- Revenue: supplier_cut = Σ supplier_cost×qty, neczux_cut = subtotal − supplier_cut + delivery fee (legacy orders recomputed)
- Verify/webhook check Paystack amount; Confirmation only verifies on Paystack return (trxref) and shows paid/pending/failed/cancelled states + delivery line
- Mixed orders can be assigned a courier (brief lists local items only); Ghana local numbers normalised for wa.me
- Mobile overflow fixes (cart, checkout, product tabs), header alignment, footer social links, toasts bottom-right, HP image replaced
- products.html links point to /store/category/<slug>; works only when the React store is served on the same domain under /store (or update links to the store's final URL)

## MOCKED (keys not set)
- PAYSTACK_SECRET_KEY / PAYSTACK_PUBLIC_KEY empty → checkout runs in test mode (verify auto-succeeds)
- RESEND_API_KEY empty → emails logged only
- AIRTABLE_TOKEN empty → Airtable sync logged only
- Supplier paystack_subaccount_code empty → no split until set

## Backlog
- P1: Admin create/edit products & suppliers (incl. Paystack subaccount codes, images upload)
- P1: Add real Paystack / Resend / Airtable keys
- P2: Customer reviews submission, low-stock alerts, discount codes
