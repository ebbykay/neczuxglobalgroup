# Neczux Store
The existing static `/store/` remains the published storefront. This branch adds an isolated React and Python development preview, based on the supplied Emergent directory listing. The actual Emergent code and screenshots were not available; the React interface uses the existing store palette and sample catalogue as a provisional design.

## Structure
- `index.html`, `store.css`, `store.mjs`, `commerce.mjs`: existing static storefront, unchanged.
- `frontend/`: independent React/Vite storefront with reusable layout, product cards, shopping bag and individual customer and admin routes.
- `backend/`: FastAPI API, SQLite sample catalogue, simulated orders and protected administration.
- `docs/ARCHITECTURE.md`: contracts, security boundaries and release gates.

## Run locally
Prerequisites: Node 24 and Python 3.12. From the repository root, in the first terminal:

    cd store/backend
    python -m venv .venv
    # Activate the virtual environment for your OS.
    python -m pip install -r requirements.txt
    python -m uvicorn server:create_app --factory --host 127.0.0.1 --port 8001

In a second terminal:

    cd store/frontend
    npm ci
    npm run dev

Open the Vite URL printed in the second terminal. Vite proxies `/api` to the local backend. The built version can also be tested locally with `npm run build` and `npm run preview`.

By default ordering and administration are disabled. To exercise simulated orders, set `STORE_DEMO_ORDERS=1` in the backend process environment and restart it. For local admin access set `STORE_ADMIN_TOKEN` to a randomly generated secret of at least 32 characters (e.g. generate with Python's `secrets.token_urlsafe(32)`); enter it in the admin login page. Never commit the secret, an .env file, or database. Admin tokens are held only in frontend runtime memory. Set `STORE_DB` to a separate SQLite path when needed.

Only sample products are present; no money, customer information, or actual fulfilment is handled. Do not accept real orders through this preview.

## Checks
From repo root: `node --test store/commerce.test.mjs`.
From frontend: `npm test && npm run build && npm audit --omit=dev`.
From backend: `python -m unittest discover -s tests -v`.

The separate Store quality GitHub Actions workflow runs build/test jobs; corporate-site deployment is unchanged.
