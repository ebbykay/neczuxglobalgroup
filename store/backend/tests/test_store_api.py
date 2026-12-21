# Neczux store API regression tests: public catalog, supplier-data leak checks, checkout/verify, lookup, admin, webhook
import os
import json
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
API = f"{BASE_URL}/api"
ADMIN = {"email": "admin@neczuxglobal.com", "password": "NeczuxAdmin2026!"}
SENSITIVE = ["supplier_id", "supplier_cost", "supplier_ids", "neczux_cut", "supplier_cut",
             "paystack_subaccount_code", "Telefonika", "CompuGhana", "Alibaba", "B&H", "sup-"]
CUSTOMER = {"customer_name": "TEST_Buyer", "customer_email": "TEST_buyer@example.com",
            "customer_phone": "+233200000000", "delivery_address": "TEST street 1",
            "city": "Accra", "region": "Greater Accra"}


def assert_no_leak(obj):
    s = json.dumps(obj)
    for k in SENSITIVE:
        assert k not in s, f"leak: {k} in {s[:300]}"


@pytest.fixture(scope="module")
def s():
    x = requests.Session()
    x.headers.update({"Content-Type": "application/json"})
    return x


@pytest.fixture(scope="module")
def admin(s):
    r = s.post(f"{API}/auth/login", json=ADMIN)
    if r.status_code != 200:
        pytest.skip("admin login failed")
    a = requests.Session()
    a.headers.update({"Authorization": f"Bearer {r.json()['access_token']}"})
    return a


def checkout(s, items, **kw):
    return s.post(f"{API}/checkout", json={**CUSTOMER, **kw, "items": items})


# ---------- Public catalog ----------
def test_health_config(s):
    assert s.get(f"{API}/health").json()["status"] == "ok"
    c = s.get(f"{API}/config").json()
    assert c["delivery_fee_local"] == 35 and c["currency"] == "GHS"


def test_categories(s):
    cats = s.get(f"{API}/categories").json()
    assert len(cats) == 6
    assert all("product_count" in c for c in cats)
    assert sum(c["product_count"] for c in cats) == 10


def test_products_filters_and_no_leak(s):
    allp = s.get(f"{API}/products").json()
    assert len(allp) == 10
    assert_no_leak(allp)
    comp = s.get(f"{API}/products", params={"category": "computing"}).json()
    assert comp and all(p["category"] == "computing" for p in comp)
    feat = s.get(f"{API}/products", params={"featured": "true"}).json()
    assert feat and all(p["is_featured"] for p in feat)
    loc = s.get(f"{API}/products", params={"delivery_type": "local_same_day"}).json()
    assert loc and all(p["delivery_type"] == "local_same_day" for p in loc)
    ins = s.get(f"{API}/products", params={"in_stock": "true"}).json()
    assert all(p["stock_status"] == "in_stock" for p in ins)
    srch = s.get(f"{API}/products", params={"search": "apple"}).json()
    assert len(srch) >= 2
    asc = [p["selling_price"] for p in s.get(f"{API}/products", params={"sort": "price-asc"}).json()]
    assert asc == sorted(asc)
    desc = [p["selling_price"] for p in s.get(f"{API}/products", params={"sort": "price-desc"}).json()]
    assert desc == sorted(desc, reverse=True)


def test_search_special_chars_no_500(s):
    for q in ["(", "[", "*", "a.b", "\\"]:
        r = s.get(f"{API}/products", params={"search": q})
        assert r.status_code == 200, f"regex injection {q} -> {r.status_code}"
        assert isinstance(r.json(), list)


def test_product_detail(s):
    slug = s.get(f"{API}/products", params={"category": "computing"}).json()[0]["slug"]
    r = s.get(f"{API}/products/{slug}")
    assert r.status_code == 200
    d = r.json()
    assert {"product", "related", "reviews"} <= d.keys()
    assert d["product"]["slug"] == slug
    assert_no_leak(d)
    assert s.get(f"{API}/products/nope-xyz").status_code == 404


# ---------- Checkout ----------
created_refs = []


@pytest.fixture(scope="module", autouse=True)
def _cleanup_db():
    """Delete only orders this module created (by reference) + login_attempts for test emails."""
    yield
    from pymongo import MongoClient
    from dotenv import dotenv_values
    env = dotenv_values("/app/backend/.env")
    db = MongoClient(env["MONGO_URL"])[env["DB_NAME"]]
    refs = [r for _, r in created_refs]
    if refs:
        db.store_orders.delete_many({"order_reference": {"$in": refs}})
    db.login_attempts.delete_many({"key": {"$regex": r"lockout_test@example\.com$"}})


def test_checkout_local(s):
    r = checkout(s, [{"product_id": "prd-002", "qty": 2, "price": 1}])
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["mocked"] is True
    assert d["total_amount"] == 2100 * 2 + 35
    assert_no_leak(d)
    created_refs.append(("local", d["order_reference"]))
    o = s.get(f"{API}/orders/lookup", params={"reference": d["order_reference"], "email": CUSTOMER["customer_email"]}).json()
    assert o["fulfilment_type"] == "local_courier" and o["delivery_fee"] == 35 and o["payment_status"] == "pending"
    assert_no_leak(o)


def test_checkout_international_and_mixed(s):
    d = checkout(s, [{"product_id": "prd-001", "qty": 1}]).json()
    assert d["total_amount"] == 9200
    created_refs.append(("intl", d["order_reference"]))
    o = s.get(f"{API}/orders/lookup", params={"reference": d["order_reference"], "email": "test_BUYER@EXAMPLE.com"})
    assert o.status_code == 200
    assert o.json()["fulfilment_type"] == "international_shipping" and o.json()["delivery_fee"] == 0
    m = checkout(s, [{"product_id": "prd-001", "qty": 1}, {"product_id": "prd-002", "qty": 1}]).json()
    assert m["total_amount"] == 9200 + 2100 + 35
    created_refs.append(("mixed", m["order_reference"]))
    import re as _re
    for _, ref in created_refs:
        assert _re.fullmatch(r"NGX-\d{8}-[0-9A-F]{8}", ref), ref
    mo = s.get(f"{API}/orders/lookup", params={"reference": m["order_reference"], "email": CUSTOMER["customer_email"]}).json()
    assert mo["fulfilment_type"] == "mixed"


def test_checkout_errors(s):
    assert checkout(s, []).status_code == 400
    assert checkout(s, [{"product_id": "prd-999", "qty": 1}]).status_code == 400
    assert checkout(s, [{"product_id": "prd-001", "qty": 0}]).status_code == 422


def test_lookup_wrong_email(s):
    ref = created_refs[0][1]
    assert s.get(f"{API}/orders/lookup", params={"reference": ref, "email": "x@y.com"}).status_code == 404


def test_verify_marks_paid_idempotent(s):
    refs = dict(created_refs)
    v = s.post(f"{API}/checkout/verify", json={"reference": refs["local"]})
    assert v.status_code == 200 and v.json()["status"] == "success"
    assert v.json()["order"]["payment_status"] == "paid"
    assert v.json()["order"]["fulfilment_status"] == "processing"
    assert_no_leak(v.json())
    v2 = s.post(f"{API}/checkout/verify", json={"reference": refs["local"]}).json()
    assert v2["order"]["paystack_transaction_id"] == v.json()["order"]["paystack_transaction_id"]
    vi = s.post(f"{API}/checkout/verify", json={"reference": refs["intl"]}).json()
    assert vi["order"]["fulfilment_status"] == "in_transit"
    assert s.post(f"{API}/checkout/verify", json={"reference": "NGX-NOPE"}).status_code == 404


def test_webhook_marks_paid(s):
    refs = dict(created_refs)
    # wrong amount -> ignored
    r = s.post(f"{API}/paystack/webhook", json={"event": "charge.success", "data": {"reference": refs["mixed"], "id": 123, "amount": 100, "currency": "GHS"}})
    assert r.status_code == 200
    o = s.get(f"{API}/orders/lookup", params={"reference": refs["mixed"], "email": CUSTOMER["customer_email"]}).json()
    assert o["payment_status"] == "pending"
    r = s.post(f"{API}/paystack/webhook", json={"event": "charge.success", "data": {"reference": refs["mixed"], "id": 123, "amount": (9200 + 2100 + 35) * 100, "currency": "GHS"}})
    assert r.status_code == 200
    o = s.get(f"{API}/orders/lookup", params={"reference": refs["mixed"], "email": CUSTOMER["customer_email"]}).json()
    assert o["payment_status"] == "paid" and o["fulfilment_status"] == "processing"


def test_lookup_does_not_mark_paid(s):
    d = checkout(s, [{"product_id": "prd-002", "qty": 1}]).json()
    created_refs.append(("pending", d["order_reference"]))
    for _ in range(2):
        o = s.get(f"{API}/orders/lookup", params={"reference": d["order_reference"], "email": CUSTOMER["customer_email"]}).json()
        assert o["payment_status"] == "pending"


# ---------- Auth ----------
def test_login(s):
    r = s.post(f"{API}/auth/login", json=ADMIN)
    assert r.status_code == 200 and r.json()["access_token"]
    assert s.post(f"{API}/auth/login", json={**ADMIN, "password": "wrong"}).status_code == 401


@pytest.mark.parametrize("path,method", [
    ("/admin/stats", "get"), ("/admin/orders", "get"), ("/admin/products", "get"), ("/admin/suppliers", "get"),
    ("/auth/me", "get"), ("/admin/products/prd-001/toggle-active", "post"),
    ("/admin/orders/X/status", "post"), ("/admin/orders/X/assign-courier", "post")])
def test_admin_requires_auth(path, method):
    r = getattr(requests, method)(f"{API}{path}", json={})
    assert r.status_code == 401


# ---------- Admin ----------
def test_admin_reads(admin):
    st = admin.get(f"{API}/admin/stats").json()
    for k in ["today_orders", "total_revenue", "pending_fulfilments", "neczux_earnings", "supplier_payouts"]:
        assert k in st
    prods = admin.get(f"{API}/admin/products").json()
    assert len(prods) >= 10 and all("supplier_cost" in p for p in prods)
    sups = admin.get(f"{API}/admin/suppliers").json()
    assert len(sups) == 4
    orders = admin.get(f"{API}/admin/orders").json()
    refs = {o["order_reference"] for o in orders}
    assert all(r in refs for _, r in created_refs)


def test_revenue_split_cuts(admin):
    ref = dict(created_refs)["mixed"]
    o = [x for x in admin.get(f"{API}/admin/orders").json() if x["order_reference"] == ref][0]
    prods = {p["id"]: p for p in admin.get(f"{API}/admin/products").json()}
    exp_sup = round(prods["prd-001"]["supplier_cost"] + prods["prd-002"]["supplier_cost"], 2)
    assert o["supplier_cut"] == exp_sup == 9826.09
    assert o["neczux_cut"] == round(o["subtotal"] - exp_sup + o["delivery_fee"], 2) == 1508.91
    assert round(o["neczux_cut"] + o["supplier_cut"], 2) == o["total_amount"]


def test_mixed_courier_brief_local_only(admin):
    ref = dict(created_refs)["mixed"]
    r = admin.post(f"{API}/admin/orders/{ref}/assign-courier", json={"courier_name": "TEST_Courier", "courier_phone": "0244123456"})
    assert r.status_code == 200
    d = r.json()
    assert d["whatsapp_link"].startswith("https://wa.me/233244123456?")
    assert "HP" in d["message"] and "MacBook" not in d["message"]
    assert "PICKUP" in d["message"]


def test_login_lockout(s):
    email = "lockout_test@example.com"
    codes = [s.post(f"{API}/auth/login", json={"email": email, "password": "bad"}).status_code for _ in range(6)]
    assert codes[:5] == [401] * 5 and codes[5] == 429, codes
    assert s.post(f"{API}/auth/login", json=ADMIN).status_code == 200


def test_admin_assign_and_status(admin, s):
    ref = dict(created_refs)["local"]
    r = admin.post(f"{API}/admin/orders/{ref}/assign-courier", json={"courier_name": "TEST_Courier", "courier_phone": "+233200000001"})
    assert r.status_code == 200
    assert r.json()["whatsapp_link"].startswith("https://wa.me/233200000001")
    o = s.get(f"{API}/orders/lookup", params={"reference": ref, "email": CUSTOMER["customer_email"]}).json()
    assert o["fulfilment_status"] == "assigned" and o["courier_name"] == "TEST_Courier"
    assert admin.post(f"{API}/admin/orders/{ref}/status", json={"fulfilment_status": "bogus"}).status_code == 400
    assert admin.post(f"{API}/admin/orders/{ref}/status", json={"fulfilment_status": "delivered"}).status_code == 200
    o = s.get(f"{API}/orders/lookup", params={"reference": ref, "email": CUSTOMER["customer_email"]}).json()
    assert o["fulfilment_status"] == "delivered"
    assert admin.post(f"{API}/admin/orders/NOPE/status", json={"fulfilment_status": "delivered"}).status_code == 404


def test_admin_toggle_product(admin, s):
    r = admin.post(f"{API}/admin/products/prd-010/toggle-active").json()
    try:
        assert r["is_active"] is False
        ids = [p["id"] for p in s.get(f"{API}/products").json()]
        assert "prd-010" not in ids
        assert checkout(s, [{"product_id": "prd-010", "qty": 1}]).status_code == 400
    finally:
        back = admin.post(f"{API}/admin/products/prd-010/toggle-active").json()
        assert back["is_active"] is True
    assert "prd-010" in [p["id"] for p in s.get(f"{API}/products").json()]
