# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim AS frontend-build
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim-bookworm AS runtime
WORKDIR /app/backend
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 STORE_DB=/app/data/store.sqlite3 PORT=10000
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt \
    && useradd --system --uid 10001 --create-home store \
    && mkdir -p /app/data \
    && chown store:store /app/data
COPY backend/server.py backend/preview.py ./
COPY --from=frontend-build /build/frontend/dist /app/frontend/dist
USER store
EXPOSE 10000
CMD ["sh", "-c", "exec uvicorn preview:create_preview_app --factory --host 0.0.0.0 --port ${PORT:-10000}"]
