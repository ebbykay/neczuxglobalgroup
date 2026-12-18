# Development test configuration

- Python 3.12; Node 24.
- Tests use a temporary SQLite database and synthetic catalogue.
- Demo orders are disabled unless `STORE_DEMO_ORDERS=1`.
- To test administration locally, create a unique random token with
  `python -c "import secrets; print(secrets.token_urlsafe(32))"` and supply it
  through the process environment as `STORE_ADMIN_TOKEN`. Never commit its value.
- `STORE_DB` optionally points to a local development database.
- The development server uses localhost port 8001; Vite proxies `/api` to it.
- `VITE_API_BASE` is an optional public API base path, not a secret.

Do not use production credentials, real orders or customer data in tests.
