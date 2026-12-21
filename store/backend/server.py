"""Development-only commerce API. No payment or real-order processing."""
import hmac
import os
import secrets
import sqlite3
from contextlib import closing, contextmanager
from pathlib import Path
from typing import Annotated, Literal

from fastapi import FastAPI, Header, HTTPException, Query
from pydantic import BaseModel, Field

PRODUCTS = (
    {"id": "demo-1", "name": "Everyday essentials", "category": "Lifestyle", "price": 8500, "stock": 12, "description": "Sample lifestyle listing."},
    {"id": "demo-2", "name": "Workspace accessories", "category": "Technology", "price": 12000, "stock": 9, "description": "Sample workspace listing."},
    {"id": "demo-3", "name": "Digital productivity kit", "category": "Digital", "price": 4500, "stock": 20, "description": "Sample digital listing."},
    {"id": "demo-4", "name": "Inventory planner", "category": "Software", "price": 6000, "stock": 15, "description": "Sample software listing."},
)
STATUS_NEXT = {"received": {"processing", "cancelled"}, "processing": {"dispatched", "cancelled"}, "dispatched": {"delivered"}, "delivered": set(), "cancelled": set()}


class CartLine(BaseModel):
    product_id: str = Field(min_length=1, max_length=80)
    quantity: int = Field(ge=1, le=99, strict=True)


class OrderRequest(BaseModel):
    items: list[CartLine] = Field(min_length=1, max_length=30)


class StatusRequest(BaseModel):
    status: Literal["received", "processing", "dispatched", "delivered", "cancelled"]


def create_app(db_path: Path | str | None = None, *, demo_orders: bool | None = None, admin_token: str | None = None) -> FastAPI:
    path = str(db_path or os.getenv("STORE_DB", "store.sqlite3"))
    enabled = demo_orders if demo_orders is not None else os.getenv("STORE_DEMO_ORDERS") == "1"
    token = admin_token if admin_token is not None else os.getenv("STORE_ADMIN_TOKEN", "")
    # Refuse a weak token; an unset token disables administration entirely.
    if token and len(token) < 32:
        raise RuntimeError("STORE_ADMIN_TOKEN must contain at least 32 characters")

    @contextmanager
    def connect():
        with closing(sqlite3.connect(path, timeout=10)) as db:
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA foreign_keys=ON")
            with db:
                yield db

    def initialize():
        with connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS products (
                    id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
                    price INTEGER NOT NULL CHECK(price >= 0), stock INTEGER NOT NULL CHECK(stock >= 0),
                    description TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS orders (
                    code TEXT PRIMARY KEY, total INTEGER NOT NULL, status TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
                );
                CREATE TABLE IF NOT EXISTS order_items (
                    code TEXT REFERENCES orders(code), product_id TEXT REFERENCES products(id),
                    quantity INTEGER NOT NULL CHECK(quantity > 0), unit_price INTEGER NOT NULL,
                    PRIMARY KEY(code, product_id)
                );
            """)
            db.executemany("INSERT OR IGNORE INTO products VALUES (:id,:name,:category,:price,:stock,:description)", PRODUCTS)

    initialize()
    app = FastAPI(title="Neczux Store demo API", version="0.1.0")

    def get_order(db, code):
        row = db.execute("SELECT * FROM orders WHERE code=?", (code,)).fetchone()
        if row is None:
            raise HTTPException(404, "Order not found")
        return dict(row)

    def authorize(authorization: str | None):
        value = authorization or ""
        if not token or not hmac.compare_digest(value.encode(), ("Bearer " + token).encode()):
            raise HTTPException(401, "Admin authentication required")

    @app.get("/api/health")
    def health():
        return {"status": "ok", "mode": "demo", "demo_orders_enabled": enabled, "admin_enabled": bool(token)}

    @app.get("/api/categories")
    def categories():
        with connect() as db:
            return [r["category"] for r in db.execute("SELECT DISTINCT category FROM products ORDER BY category")]

    @app.get("/api/products")
    def products(q: Annotated[str, Query(max_length=100)] = "", category: Annotated[str, Query(max_length=50)] = ""):
        with connect() as db:
            rows = db.execute("SELECT * FROM products ORDER BY name").fetchall()
            query = q.strip().casefold()
            return [dict(r) for r in rows if (not category or r["category"].casefold() == category.casefold())
                    and query in (r["name"] + " " + r["category"] + " " + r["description"]).casefold()]

    @app.get("/api/products/{product_id}")
    def product(product_id: str):
        with connect() as db:
            row = db.execute("SELECT * FROM products WHERE id=?", (product_id,)).fetchone()
            if row is None:
                raise HTTPException(404, "Product not found")
            return dict(row)

    @app.post("/api/orders", status_code=201)
    def place_order(request: OrderRequest):
        if not enabled:
            raise HTTPException(403, "Demo orders are disabled")
        quantities = {}
        for item in request.items:
            quantities[item.product_id] = quantities.get(item.product_id, 0) + item.quantity
            if quantities[item.product_id] > 99:
                raise HTTPException(422, "Quantity limit exceeded")
        code = secrets.token_urlsafe(24)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            lines = []
            for pid, qty in quantities.items():
                row = db.execute("SELECT * FROM products WHERE id=?", (pid,)).fetchone()
                if row is None:
                    raise HTTPException(404, "Product not found")
                if qty > row["stock"]:
                    raise HTTPException(409, "Insufficient sample stock")
                lines.append((pid, qty, row["price"]))
            total = sum(qty * price for _, qty, price in lines)
            db.execute("INSERT INTO orders(code,total,status) VALUES (?,?,?)", (code, total, "received"))
            for pid, qty, price in lines:
                db.execute("UPDATE products SET stock=stock-? WHERE id=?", (qty, pid))
                db.execute("INSERT INTO order_items VALUES (?,?,?,?)", (code, pid, qty, price))
            return get_order(db, code)

    @app.get("/api/orders/{code}")
    def track_order(code: str):
        with connect() as db:
            return get_order(db, code)

    @app.get("/api/admin/orders")
    def admin_orders(authorization: Annotated[str | None, Header()] = None):
        authorize(authorization)
        with connect() as db:
            return [dict(r) for r in db.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 100")]

    @app.patch("/api/admin/orders/{code}")
    def update_order(code: str, body: StatusRequest, authorization: Annotated[str | None, Header()] = None):
        authorize(authorization)
        with connect() as db:
            db.execute("BEGIN IMMEDIATE")
            current = get_order(db, code)
            if body.status not in STATUS_NEXT[current["status"]]:
                raise HTTPException(409, "Invalid status transition")
            if body.status == "cancelled":
                for item in db.execute("SELECT product_id,quantity FROM order_items WHERE code=?", (code,)):
                    db.execute("UPDATE products SET stock=stock+? WHERE id=?", (item["quantity"], item["product_id"]))
            db.execute("UPDATE orders SET status=? WHERE code=?", (body.status, code))
            return get_order(db, code)

    return app


# Uvicorn: uvicorn server:create_app --factory
