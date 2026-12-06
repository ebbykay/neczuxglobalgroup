# Neczux Store — foundation
Independent reconstruction; Emergent reference design and backend are not verified. Current palette and sample catalogue are provisional, not actual commercial offerings.

Run from repository root: python3 -m http.server 8000; visit /store/. Run node --test store/commerce.test.mjs with Node 20+.

Implemented: responsive storefront, sample catalogue search, in-memory cart, integer-pesewa subtotal. Cart resets on reload. No real checkout, stock, customer data, payments or backend. Do not accept orders.

Architecture: static public storefront initially; future authenticated commerce API and PostgreSQL persistence, with private Neczux OS integration. Server must own prices, stock reservations, order state and payment verification. Never expose secrets to frontend. Payment callbacks require signature verification and idempotency. Provider and framework decisions remain provisional.

Release gates: confirm reference screenshots, actual catalogue and fulfilment policy; run unit and browser tests, accessibility and existing site checks; review PR before merging or deploying.