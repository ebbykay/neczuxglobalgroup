# Neczux Store — product requirements

## Purpose

Provide a standalone commerce experience linked from the Neczux Global Group
website. Keep the Store's application boundary separate from corporate pages.

## Current development scope

- React storefront: home, shopping categories, search, product details, cart,
  simulated checkout, confirmation and tracking.
- FastAPI development service: sample catalogue, server-owned pricing, stock
  validation, simulated order state and token-protected administration.
- Existing static storefront remains live until a replacement is approved.

## Production acceptance criteria

- Approved brand direction and product imagery, verified catalogue, pricing,
  availability, delivery and return policies.
- Secure authenticated customer and staff workflows, role-based permissions,
  audit trail, data protection and migration-managed persistence.
- Verified payment callbacks, idempotency, reconciliation, fulfilment and
  monitoring before taking real orders.
- Responsive, accessible experience with passing unit, API, integration and
  browser checks in staging.

See [architecture and release gates](../docs/ARCHITECTURE.md). This is a
working requirements document, not approval to launch real commerce.
