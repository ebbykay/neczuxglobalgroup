# Store preview deployment

The public preview is a single Render web service. The Dockerfile builds the
React application and runs FastAPI, serving static assets after the API routes.
The frontend uses the same-origin `/api` path. No CORS configuration or separate
API service is required.

## Render configuration

- Source: Neczux Global Group repository, Store root directory `store`.
- Runtime: Docker; Dockerfile and build context relative to the Store root.
- Instance: free; use the existing Neczux region (Frankfurt).
- HTTP health check: `/api/health`; process binds to `0.0.0.0:$PORT`.
- No credentials, payment environment variables or managed database are needed.

The public preview factory explicitly disables checkout and admin capabilities
even if demo flags or a token become present in environment variables. The
sample SQLite database is disposable and contains no real order data. The free
instance may cold-start and its ephemeral data may reset. A production release
requires separate identity, persistence, payment and operational controls.

## Local deployment verification

From the Store directory, install frontend and backend dependencies, then run:

    (cd frontend && npm run build)
    (cd backend && python -m uvicorn preview:create_preview_app --factory --host 127.0.0.1 --port 8001)

Verify the page, `/api/products` and `/api/health`. Order creation must return
403 and admin access 401. The existing corporate `/store/` remains independent.
