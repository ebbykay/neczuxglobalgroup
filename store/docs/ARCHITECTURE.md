# Store architecture and rollout

## Boundary
Keep the existing corporate website, navigation and static store route intact. The new application is independently buildable in `store/frontend` and `store/backend`. Use a same-origin reverse proxy for the API in any future hosted preview; never use the static GitHub Pages origin as an API server.

## Repository conventions

The Store follows the provided folder reference while staying inside the corporate
repository. See the [folder tree](../README.md#structure), [requirements](../memory/PRD.md),
and [test configuration](../memory/TEST_CONFIGURATION.md). Frontend and backend tests
live alongside their respective applications; shared quality scripts and generated
reports are maintained under the Store boundary.

## Customer frontend
| Route (hash-based for static preview) | Module |
| --- | --- |
| / | Home |
| /search?q= | Search |
| /category/:category | Category |
| /product/:id | ProductDetail |
| /cart | Cart |
| /checkout | Checkout |
| /confirmation/:code | Confirmation |
| /track | TrackOrder |
| /admin/login | AdminLogin |
| /admin | AdminDashboard |

React components own presentation; the API module owns HTTP. Cart context stores only product identifiers and requested quantities; all money is represented in integer pesewas. Client subtotals are estimates.

## API
| Method | Path | Contract |
| --- | --- | --- |
| GET | /api/health | Demo mode and order capability |
| GET | /api/categories | Category names |
| GET | /api/products | Catalogue; q/category filters |
| GET | /api/products/:id | Product detail |
| POST | /api/orders | Simulated checkout, only when enabled |
| GET | /api/orders/:code | Simulation status by private random code |
| GET | /api/admin/orders | Admin-token protected order list |
| PATCH | /api/admin/orders/:code | Admin-token protected status transition |

SQLite is the development persistence layer. The API takes product IDs and quantities, prices orders from its own catalogue, uses transactional inventory changes, and restores stock on valid cancellation. Valid status transitions are received → processing → dispatched → delivered, or received/processing → cancelled. No customer/payment details are collected.

## Release gates and next work
- Obtain original Emergent source or screenshots; compare typography, spacing, category navigation, imagery, product layout, mobile design and admin interactions. The current frontend is not a verified visual reproduction.
- Replace category-labelled image placeholders with the approved product imagery and sample catalogue with verified products, inventory, tax and delivery information.
- Add browser-based end-to-end and accessibility tests; validate the approved design at mobile and desktop widths.
- Replace development SQLite with migration-managed production persistence and add request idempotency, rate limiting, monitoring, backup/restore, least-privilege RBAC and audit history.
- Replace the local shared admin token with real identity/session authentication, authorization and operational controls.
- Integrate real payment and fulfilment providers only after their contracts and operational requirements are approved. Verify payment server-side, implement signed callbacks, idempotency and reconciliation before accepting orders.
- Configure a private staging host, reverse proxy and sandbox payment provider; verify CI and staging smoke tests before switching the corporate shop link.
- Introduce inventory procurement, supplier management, refunds, CRM, financial reporting and Neczux OS integration in separately reviewed changes.

No production deployment or payment integration is included in this change.
