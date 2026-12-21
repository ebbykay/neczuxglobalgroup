# Neczux Store
The existing static `/store/` remains the published storefront. The Store includes an isolated React and Python development preview, based on the supplied Emergent directory listing. The actual Emergent code and screenshots were not available; the React interface uses the existing store palette and sample catalogue as a provisional design.

## Structure

```text
.github/workflows/         Repository-wide CI and deployment
store/
├── .screenshots/         Approved visual references and review captures
├── .vscode/              Store workspace settings (open store/ in VS Code)
├── backend/
│   ├── tests/            FastAPI tests
│   ├── requirements.txt
│   └── server.py
├── frontend/
│   ├── public/           Static assets, copied as-is by Vite
│   ├── src/
│   │   ├── components/   Shared layout and product UI
│   │   ├── pages/        Customer and admin route views
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── api.js
│   │   ├── CartContext.jsx
│   │   ├── toast.jsx
│   │   ├── cart.js
│   │   ├── index.css
│   │   ├── index.jsx
│   │   └── useRequest.js
│   ├── tests/            Frontend unit tests
│   ├── index.html        Vite HTML entry point
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.cjs
│   ├── tailwind.config.cjs
│   └── vite.config.js
├── memory/               Product requirements and safe test configuration
├── scripts/              Shared quality-check script
├── test_reports/         Generated check logs (ignored by Git)
├── docs/                 Architecture and release guidance
├── index.html            Existing published storefront
├── styles/store.css
├── scripts/store.js
├── commerce.mjs
├── commerce.test.mjs
└── README.md
```

This adapts the supplied repository-tree reference within the Store boundary.
The corporate website and root GitHub workflows remain outside `store/`.
Vite intentionally uses a root `index.html` and npm lockfile rather than
duplicating a Create React App HTML entry or introducing a second package manager.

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
From the repo root, after installing dependencies: `bash store/scripts/check-store.sh`.
It runs both applications and the existing static commerce unit tests, producing
logs in `store/test_reports/`. Individual suites: `frontend` or `backend` as
the script argument. CI additionally runs `npm audit --omit=dev --audit-level=high`.

The separate Store quality GitHub Actions workflow runs build/test jobs; corporate-site deployment is unchanged.

## Hosted preview

See [deployment guide](docs/DEPLOYMENT.md) for the single-service Docker preview.
It serves both the built storefront and catalogue API from one origin; checkout
and admin capabilities remain disabled. The corporate Shop page remains a static sample catalogue and links directly to the full-stack Store preview.

## Configuration reconciliation

The project uses Vite + npm with a single checked-in lockfile and TailwindCSS. The API adapter maps the actual development catalogue, category and stock values; all monetary values remain integer pesewas. The public preview does not request personal information, payment data or staff credentials. The richer future checkout and administration requirements remain planned, not implemented integrations.
