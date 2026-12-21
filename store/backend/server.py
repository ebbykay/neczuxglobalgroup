"""
Neczux Global Store — FastAPI Backend
Dropshipping store with hidden suppliers, Paystack split payments,
admin dashboard, and courier/supplier fulfilment notifications.
"""
import os
import hmac
import hashlib
import secrets
import asyncio
import re
import urllib.parse
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any
from contextlib import asynccontextmanager

from dotenv import load_dotenv
load_dotenv()

import bcrypt
import jwt
import httpx
from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, EmailStr
from motor.motor_asyncio import AsyncIOMotorClient

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@neczuxglobal.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "NeczuxAdmin2026!")
PAYSTACK_SECRET_KEY = os.environ.get("PAYSTACK_SECRET_KEY", "").strip()
PAYSTACK_PUBLIC_KEY = os.environ.get("PAYSTACK_PUBLIC_KEY", "").strip()
NECZUX_SUBACCOUNT = os.environ.get("NECZUX_SUBACCOUNT_CODE", "").strip()
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "").strip()
AIRTABLE_TOKEN = os.environ.get("AIRTABLE_TOKEN", "").strip()
AIRTABLE_BASE_ID = os.environ.get("AIRTABLE_BASE_ID", "").strip()
COMPANY_EMAIL = os.environ.get("COMPANY_EMAIL", "info@neczuxglobal.com")
COMPANY_PHONE = os.environ.get("COMPANY_PHONE", "+233247298881")

LOCAL_DELIVERY_FEE = 35.0
MAX_LOGIN_FAILS = 5
LOCKOUT_MINUTES = 15
BACKGROUND_TASKS: set = set()

# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------
mongo_client = AsyncIOMotorClient(MONGO_URL)
db = mongo_client[DB_NAME]

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=12),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def gen_order_ref() -> str:
    today = datetime.now(timezone.utc).strftime("%Y%m%d")
    suffix = secrets.token_hex(4).upper()
    return f"NGX-{today}-{suffix}"


def slugify(text: str) -> str:
    return "".join(c.lower() if c.isalnum() else "-" for c in text).strip("-").replace("--", "-")


def public_product(doc: Dict[str, Any]) -> Dict[str, Any]:
    """Strip ALL supplier-sensitive fields before sending to public clients."""
    return {
        "id": doc["id"],
        "name": doc["name"],
        "slug": doc["slug"],
        "description": doc.get("description", ""),
        "category": doc["category"],
        "images": doc.get("images", []),
        "selling_price": doc["selling_price"],
        "currency": doc.get("currency", "GHS"),
        "stock_status": doc.get("stock_status", "in_stock"),
        "delivery_type": doc["delivery_type"],
        "delivery_estimate": doc.get("delivery_estimate", ""),
        "specs": doc.get("specs", {}),
        "brand": doc.get("brand", ""),
        "is_featured": doc.get("is_featured", False),
        "tags": doc.get("tags", []),
        "rating": doc.get("rating", 0),
        "reviews_count": doc.get("reviews_count", 0),
    }


# ---------------------------------------------------------------------------
# Auth dependency
# ---------------------------------------------------------------------------
async def require_admin(request: Request) -> Dict[str, Any]:
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        raise HTTPException(401, "Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"email": payload.get("email"), "role": "admin"}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(401, "Admin not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(401, "Invalid token")


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
CATEGORIES = [
    {"slug": "computing", "name": "Computing Devices",
     "icon": "laptop", "description": "Laptops, Desktops, Tablets, Smartphones, External Storage, Docking Stations"},
    {"slug": "smart-devices", "name": "Smart Devices",
     "icon": "watch", "description": "Smartwatches, Fitness Trackers, Smart Home, Wearables"},
    {"slug": "connectivity", "name": "Internet & Connectivity",
     "icon": "wifi", "description": "Routers, MiFi, Network Switches, Dongles, Range Extenders, Cabling"},
    {"slug": "office-equipment", "name": "Office Equipment",
     "icon": "printer", "description": "Printers, Scanners, Projectors, Conference Phones, A/V Systems"},
    {"slug": "software", "name": "Software & Digital Tools",
     "icon": "code", "description": "Productivity Suites, CRM, Accounting, Automation, Design, Templates"},
    {"slug": "peripherals", "name": "Peripherals & Accessories",
     "icon": "keyboard", "description": "Monitors, Keyboards, Mice, Webcams, Headsets, Power Banks, UPS, Cables"},
]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class CartItem(BaseModel):
    product_id: str
    qty: int = Field(gt=0, le=20)


class CheckoutRequest(BaseModel):
    customer_name: str
    customer_email: EmailStr
    customer_phone: str
    delivery_address: str
    city: str
    region: str
    items: List[CartItem]


class PaystackVerifyRequest(BaseModel):
    reference: str


class CourierAssignRequest(BaseModel):
    courier_name: str
    courier_phone: str


class StatusUpdateRequest(BaseModel):
    fulfilment_status: str


class SupplierIn(BaseModel):
    name: str
    source_url: Optional[str] = ""
    country: str = "Ghana"
    contact_email: Optional[str] = ""
    contact_phone: Optional[str] = ""
    payment_method: str = "mobile_money"
    payment_details: Dict[str, Any] = Field(default_factory=dict)
    paystack_subaccount_code: Optional[str] = ""
    is_local: bool = True
    is_verified: bool = True


class ProductIn(BaseModel):
    name: str
    description: str = ""
    category: str
    images: List[str] = Field(default_factory=list)
    supplier_id: str
    supplier_cost: float
    currency: str = "GHS"
    stock_status: str = "in_stock"
    delivery_estimate: Optional[str] = ""
    specs: Dict[str, Any] = Field(default_factory=dict)
    brand: str = ""
    is_featured: bool = False
    is_active: bool = True
    tags: List[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------------
SEED_SUPPLIERS = [
    {"id": "sup-telefonika", "name": "Telefonika Ghana",
     "source_url": "https://telefonika.com", "country": "Ghana",
     "contact_email": "orders@telefonika.com", "contact_phone": "+233244000111",
     "payment_method": "mobile_money", "payment_details": {"network": "MTN", "number": "0244000111"},
     "paystack_subaccount_code": "", "is_local": True, "is_verified": True},
    {"id": "sup-compughana", "name": "CompuGhana",
     "source_url": "https://compughana.com", "country": "Ghana",
     "contact_email": "sales@compughana.com", "contact_phone": "+233302444555",
     "payment_method": "bank_transfer", "payment_details": {"bank": "GCB", "account": "1234567890"},
     "paystack_subaccount_code": "", "is_local": True, "is_verified": True},
    {"id": "sup-alibaba", "name": "Alibaba International",
     "source_url": "https://alibaba.com", "country": "China",
     "contact_email": "fulfilment@alibaba-supplier.com", "contact_phone": "",
     "payment_method": "bank_transfer", "payment_details": {"swift": "ALIBCNXX"},
     "paystack_subaccount_code": "", "is_local": False, "is_verified": True},
    {"id": "sup-bhphoto", "name": "B&H Photo Video",
     "source_url": "https://bhphotovideo.com", "country": "USA",
     "contact_email": "international@bhphoto.com", "contact_phone": "",
     "payment_method": "bank_transfer", "payment_details": {"swift": "CHASUS33"},
     "paystack_subaccount_code": "", "is_local": False, "is_verified": True},
]

# 10 products per problem statement. supplier_cost = selling_price / 1.15
def _p(name, brand, category, selling_price, supplier_id, is_local, images, specs, description, featured=False, tags=None):
    return {
        "name": name,
        "brand": brand,
        "category": category,
        "selling_price": round(selling_price, 2),
        "supplier_cost": round(selling_price / 1.15, 2),
        "supplier_id": supplier_id,
        "delivery_type": "local_same_day" if is_local else "international",
        "delivery_estimate": "Same day delivery" if is_local else "7–14 days",
        "stock_status": "in_stock",
        "images": images,
        "specs": specs,
        "description": description,
        "is_featured": featured,
        "is_active": True,
        "currency": "GHS",
        "tags": tags or [],
    }


SEED_PRODUCTS = [
    _p("MacBook Air M2 13\"", "Apple", "computing", 9200, "sup-bhphoto", False,
       ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=900",
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=900",
        "https://images.unsplash.com/photo-1611078489935-0cb964de46d6?w=900"],
       {"Processor": "Apple M2", "RAM": "8 GB", "Storage": "256 GB SSD", "Display": "13.6\" Liquid Retina", "Battery": "Up to 18 hours"},
       "Lightweight, blazing-fast laptop powered by Apple's M2 chip. Perfect for professionals on the move.",
       featured=True, tags=["laptop", "apple", "ultrabook"]),
    _p("HP LaserJet Pro MFP M428fdw", "HP", "office-equipment", 2100, "sup-compughana", True,
       ["https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=900",
        "https://images.unsplash.com/photo-1666101041092-468eb2818c87?w=900"],
       {"Type": "Multifunction Laser", "Print Speed": "40 ppm", "Connectivity": "Wi-Fi, Ethernet, USB", "Duplex": "Automatic"},
       "All-in-one laser printer with print, scan, copy, fax. Built for high-volume offices.",
       featured=True, tags=["printer", "office", "laser"]),
    _p("TP-Link Archer AX3000 Wi-Fi 6 Router", "TP-Link", "connectivity", 850, "sup-telefonika", True,
       ["https://images.unsplash.com/photo-1606904825846-647eb07f5be2?w=900",
        "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=900"],
       {"Wi-Fi": "AX3000 (Wi-Fi 6)", "Ports": "4 × Gigabit LAN", "Coverage": "Up to 200 m²", "MU-MIMO": "Yes"},
       "Next-gen Wi-Fi 6 router delivering ultra-fast speeds and rock-solid coverage for the entire home or office.",
       tags=["router", "wifi", "wifi-6"]),
    _p("Apple Watch Series 9 (45mm GPS)", "Apple", "smart-devices", 3800, "sup-bhphoto", False,
       ["https://images.unsplash.com/photo-1551816230-ef5deaed4a26?w=900",
        "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=900"],
       {"Display": "45mm Always-On Retina", "Health": "ECG, Blood Oxygen", "Battery": "18 hrs", "Water resistance": "50m"},
       "The most advanced Apple Watch yet — health-tracking, fitness coach, and seamless iPhone integration.",
       featured=True, tags=["smartwatch", "wearable", "apple"]),
    _p("Logitech MX Keys Advanced Keyboard", "Logitech", "peripherals", 680, "sup-telefonika", True,
       ["https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900",
        "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=900"],
       {"Layout": "Full-size with numpad", "Connectivity": "Bluetooth, Logi Bolt USB", "Backlight": "Smart illumination", "Battery": "Up to 5 months"},
       "The premium wireless keyboard for power-typists. Smart backlighting, perfect typing feel.",
       tags=["keyboard", "wireless"]),
    _p("Dell P2422H 24\" Full HD Monitor", "Dell", "peripherals", 1450, "sup-compughana", True,
       ["https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=900",
        "https://images.unsplash.com/photo-1593640408182-31c70c8268f5?w=900"],
       {"Size": "23.8\"", "Resolution": "1920×1080", "Panel": "IPS", "Ports": "HDMI, DisplayPort, USB-Hub"},
       "Crisp Full-HD IPS monitor with adjustable stand and built-in USB hub. The desk-friendly classic.",
       tags=["monitor", "display"]),
    _p("Microsoft 365 Business Standard (1 yr)", "Microsoft", "software", 280, "sup-bhphoto", False,
       ["https://images.unsplash.com/photo-1633419461186-7d40a38105ec?w=900",
        "https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=900"],
       {"Apps": "Word, Excel, PowerPoint, Outlook, Teams", "Cloud": "1 TB OneDrive", "Licence": "1 user / 5 devices", "Subscription": "12 months"},
       "Productivity, communications and cloud storage in one annual subscription. Sent as a digital licence.",
       tags=["software", "productivity"]),
    _p("Samsung Galaxy Tab S9 11\" 128GB", "Samsung", "computing", 4200, "sup-alibaba", False,
       ["https://images.unsplash.com/photo-1623126908029-58cb08a2b272?w=900",
        "https://images.unsplash.com/photo-1561154464-82e9adf32764?w=900"],
       {"Display": "11\" 120 Hz AMOLED", "Storage": "128 GB", "S Pen": "Included", "OS": "Android 13"},
       "Premium 11-inch AMOLED tablet with included S Pen — your portable studio.",
       tags=["tablet", "samsung"]),
    _p("Jabra Evolve2 55 UC Stereo Headset", "Jabra", "peripherals", 1950, "sup-bhphoto", False,
       ["https://images.unsplash.com/photo-1583394838336-acd977736f90?w=900",
        "https://images.unsplash.com/photo-1599669454699-248893623440?w=900"],
       {"Type": "Wireless Stereo", "Mic": "10-mic ANC", "Battery": "14 hrs", "Connectivity": "Bluetooth, USB-A"},
       "Professional-grade noise-cancelling headset built for hybrid work calls.",
       tags=["headset", "audio", "video-call"]),
    _p("Epson EcoTank ET-2803 All-in-One Printer", "Epson", "office-equipment", 1100, "sup-compughana", True,
       ["https://images.unsplash.com/photo-1581092335397-9583eb92d232?w=900",
        "https://images.unsplash.com/photo-1581092446327-9b52bd1570c2?w=900"],
       {"Type": "Inkjet AIO", "Connectivity": "Wi-Fi, USB", "Page yield": "4,500 black / 7,500 colour", "Duplex": "Manual"},
       "Cartridge-free EcoTank printer — refill once, print thousands of pages.",
       tags=["printer", "inkjet", "ecotank"]),
]

SEED_REVIEWS = [
    {"product_index": 0, "customer_name": "Kwame A.", "rating": 5, "review_text": "Super fast and the keyboard feel is incredible. Worth every cedi.", "verified_purchase": True},
    {"product_index": 0, "customer_name": "Akosua M.", "rating": 5, "review_text": "Battery genuinely lasts a full work-day. Highly recommend.", "verified_purchase": True},
    {"product_index": 1, "customer_name": "Office Manager — KNUST", "rating": 4, "review_text": "Reliable workhorse. Setup was straightforward.", "verified_purchase": True},
    {"product_index": 2, "customer_name": "Yaw O.", "rating": 5, "review_text": "Whole-house Wi-Fi 6 with no dead zones now.", "verified_purchase": True},
    {"product_index": 3, "customer_name": "Ama K.", "rating": 5, "review_text": "Health features are 🔥. Setup with iPhone took 30 seconds.", "verified_purchase": True},
    {"product_index": 5, "customer_name": "Kojo S.", "rating": 4, "review_text": "Sharp display, good build. Stand is solid.", "verified_purchase": True},
    {"product_index": 8, "customer_name": "Esi B.", "rating": 5, "review_text": "Crystal clear on Teams calls. ANC is fantastic.", "verified_purchase": True},
]


# ---------------------------------------------------------------------------
# Notification helpers (Resend + Airtable + WhatsApp link)
# ---------------------------------------------------------------------------
async def send_email(to: str, subject: str, html: str) -> Dict[str, Any]:
    """Send email via Resend if key set, else mock-log."""
    if not RESEND_API_KEY:
        print(f"[EMAIL MOCK] to={to} subject={subject}")
        return {"mocked": True, "to": to, "subject": subject}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            res = await client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {RESEND_API_KEY}", "Content-Type": "application/json"},
                json={"from": f"Neczux Global <{COMPANY_EMAIL}>", "to": [to], "subject": subject, "html": html},
            )
            return {"sent": res.status_code < 300, "status": res.status_code}
    except Exception as e:
        print(f"[EMAIL ERROR] {e}")
        return {"sent": False, "error": str(e)}


async def sync_order_to_airtable(order: Dict[str, Any]) -> Dict[str, Any]:
    """Mirror a paid order to Airtable Orders table."""
    if not AIRTABLE_TOKEN or not AIRTABLE_BASE_ID:
        print(f"[AIRTABLE MOCK] order={order['order_reference']}")
        return {"mocked": True}
    try:
        payload = {"fields": {
            "Customer Name": order["customer_name"],
            "Phone": order["customer_phone"],
            "Order Reference": order["order_reference"],
            "Total Price": order["total_amount"],
            "Payment Status": order["payment_status"],
            "Delivery Status": order["fulfilment_status"],
            "Order Date": order["created_at"],
        }}
        async with httpx.AsyncClient(timeout=10) as client:
            res = await client.post(
                f"https://api.airtable.com/v0/{AIRTABLE_BASE_ID}/Orders",
                headers={"Authorization": f"Bearer {AIRTABLE_TOKEN}", "Content-Type": "application/json"},
                json=payload,
            )
            return {"sent": res.status_code < 300, "status": res.status_code}
    except Exception as e:
        return {"sent": False, "error": str(e)}


def build_whatsapp_link(phone: str, message: str) -> str:
    digits = re.sub(r"\D", "", phone)
    if digits.startswith("0"):
        digits = "233" + digits[1:]
    return f"https://wa.me/{digits}?text={urllib.parse.quote(message)}"


def email_template(title: str, body_html: str) -> str:
    """Branded Neczux email shell."""
    return f"""
    <div style="font-family:'Lato',Arial,sans-serif;background:#F5F5F3;padding:24px;">
      <div style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:18px;overflow:hidden;box-shadow:0 6px 24px rgba(0,15,122,.08);">
        <div style="background:#000F7A;color:#FFFFFF;padding:24px 32px;">
          <div style="font-family:'Poppins',Arial,sans-serif;font-weight:700;font-size:20px;letter-spacing:-0.01em;">NECZUX GLOBAL GROUP</div>
          <div style="font-size:12px;color:#2ECFBE;letter-spacing:0.15em;text-transform:uppercase;margin-top:4px;">Vision Meets Venture</div>
        </div>
        <div style="padding:32px;">
          <h1 style="font-family:'Poppins',Arial,sans-serif;color:#000F7A;font-size:22px;margin:0 0 16px;">{title}</h1>
          {body_html}
        </div>
        <div style="background:#0D0F1E;color:#BDC3CC;padding:18px 32px;font-size:12px;">
          {COMPANY_EMAIL} &nbsp;·&nbsp; {COMPANY_PHONE} &nbsp;·&nbsp; Accra, Ghana
        </div>
      </div>
    </div>
    """


# ---------------------------------------------------------------------------
# Lifespan: indexes + seed
# ---------------------------------------------------------------------------
async def seed_admin():
    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if not existing:
        await db.users.insert_one({
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "Neczux Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc),
        })
        print(f"[seed] admin created: {ADMIN_EMAIL}")


async def seed_catalog():
    # suppliers
    for s in SEED_SUPPLIERS:
        await db.suppliers.update_one(
            {"id": s["id"]},
            {"$set": {**s, "created_at": utcnow_iso()}},
            upsert=True,
        )

    # products
    for idx, p in enumerate(SEED_PRODUCTS):
        slug = slugify(p["name"])
        product_id = f"prd-{idx+1:03d}"
        existing = await db.products.find_one({"id": product_id}, {"_id": 0})
        product_doc = {
            **p,
            "id": product_id,
            "slug": slug,
            "rating": 0,
            "reviews_count": 0,
            "created_at": utcnow_iso(),
        }
        if not existing:
            await db.products.insert_one(product_doc)
        else:
            # keep the existing review counts; update everything else
            await db.products.update_one(
                {"id": product_id},
                {"$set": {k: v for k, v in product_doc.items() if k not in ("rating", "reviews_count", "created_at")}},
            )

    # reviews (only seed once)
    if await db.product_reviews.count_documents({}) == 0:
        for r in SEED_REVIEWS:
            pid = f"prd-{r['product_index']+1:03d}"
            await db.product_reviews.insert_one({
                "id": secrets.token_hex(8),
                "product_id": pid,
                "customer_name": r["customer_name"],
                "rating": r["rating"],
                "review_text": r["review_text"],
                "verified_purchase": r["verified_purchase"],
                "created_at": utcnow_iso(),
            })

    # recompute rating + reviews_count for each product
    products = db.products.find({}, {"_id": 0, "id": 1})
    async for p in products:
        cursor = db.product_reviews.find({"product_id": p["id"]}, {"_id": 0, "rating": 1})
        ratings = [r["rating"] async for r in cursor]
        if ratings:
            avg = round(sum(ratings) / len(ratings), 1)
            await db.products.update_one({"id": p["id"]}, {"$set": {"rating": avg, "reviews_count": len(ratings)}})


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        await db.users.create_index("email", unique=True)
        await db.products.create_index("slug", unique=True)
        await db.products.create_index("category")
        await db.store_orders.create_index("order_reference", unique=True)
        await db.store_orders.create_index("customer_email")
        await db.product_reviews.create_index("product_id")
        await db.login_attempts.create_index("key", unique=True)
        await seed_admin()
        await seed_catalog()
    except Exception as e:
        print(f"[startup] error: {e}")
    yield


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(title="Neczux Global Store API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")


# ---------- Public ---------- #
@api.get("/health")
async def health():
    return {"status": "ok", "service": "neczux-store"}


@api.get("/config")
async def public_config():
    """Expose only safe public config to the frontend."""
    return {
        "company_email": COMPANY_EMAIL,
        "company_phone": COMPANY_PHONE,
        "paystack_public_key": PAYSTACK_PUBLIC_KEY or "",
        "currency": "GHS",
        "delivery_fee_local": LOCAL_DELIVERY_FEE,
        "delivery_fee_international": 0,  # built into supplier price
    }


@api.get("/categories")
async def list_categories():
    out = []
    for c in CATEGORIES:
        count = await db.products.count_documents({"category": c["slug"], "is_active": True})
        out.append({**c, "product_count": count})
    return out


@api.get("/products")
async def list_products(
    category: Optional[str] = None,
    featured: Optional[bool] = None,
    delivery_type: Optional[str] = None,
    in_stock: Optional[bool] = None,
    search: Optional[str] = None,
    sort: Optional[str] = None,
    limit: int = 60,
):
    q: Dict[str, Any] = {"is_active": True}
    if category:
        q["category"] = category
    if featured is not None:
        q["is_featured"] = featured
    if delivery_type:
        q["delivery_type"] = delivery_type
    if in_stock:
        q["stock_status"] = "in_stock"
    if search:
        pattern = re.escape(search[:80])
        q["$or"] = [
            {"name": {"$regex": pattern, "$options": "i"}},
            {"brand": {"$regex": pattern, "$options": "i"}},
            {"tags": {"$regex": pattern, "$options": "i"}},
        ]
    sort_map = {
        "price-asc": [("selling_price", 1)],
        "price-desc": [("selling_price", -1)],
        "newest": [("created_at", -1)],
        "featured": [("is_featured", -1), ("created_at", -1)],
    }
    cursor = db.products.find(q, {"_id": 0}).sort(sort_map.get(sort or "featured", sort_map["featured"])).limit(limit)
    return [public_product(p) async for p in cursor]


@api.get("/products/{slug}")
async def get_product(slug: str):
    p = await db.products.find_one({"slug": slug, "is_active": True}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    related_cursor = db.products.find(
        {"category": p["category"], "id": {"$ne": p["id"]}, "is_active": True},
        {"_id": 0}
    ).limit(6)
    related = [public_product(r) async for r in related_cursor]
    reviews = await db.product_reviews.find({"product_id": p["id"]}, {"_id": 0}).sort("created_at", -1).to_list(length=50)
    return {"product": public_product(p), "related": related, "reviews": reviews}


@api.post("/checkout")
async def checkout(req: CheckoutRequest, request: Request):
    """Create pending order and return Paystack init data (or mock)."""
    if not req.items:
        raise HTTPException(400, "Cart is empty")

    # Recompute server-side prices (never trust client prices)
    item_docs = []
    has_local = False
    has_international = False
    subtotal = 0.0
    supplier_total = 0.0
    suppliers_in_order: Dict[str, float] = {}

    for ci in req.items:
        prod = await db.products.find_one({"id": ci.product_id, "is_active": True}, {"_id": 0})
        if not prod:
            raise HTTPException(400, f"Product {ci.product_id} unavailable")
        line = round(prod["selling_price"] * ci.qty, 2)
        subtotal += line
        supplier_total += prod["supplier_cost"] * ci.qty
        suppliers_in_order[prod["supplier_id"]] = suppliers_in_order.get(prod["supplier_id"], 0) + line
        if prod["delivery_type"] == "local_same_day":
            has_local = True
        else:
            has_international = True
        item_docs.append({
            "product_id": prod["id"],
            "name": prod["name"],
            "qty": ci.qty,
            "unit_price": prod["selling_price"],
            "subtotal": line,
            "delivery_type": prod["delivery_type"],
            "supplier_id": prod["supplier_id"],
        })

    fulfilment_type = "international_shipping"
    delivery_fee = 0.0
    if has_local and not has_international:
        fulfilment_type = "local_courier"
        delivery_fee = LOCAL_DELIVERY_FEE
    elif has_local and has_international:
        fulfilment_type = "mixed"
        delivery_fee = LOCAL_DELIVERY_FEE

    total_amount = round(subtotal + delivery_fee, 2)
    supplier_cut = round(supplier_total, 2)
    neczux_cut = round(subtotal - supplier_cut + delivery_fee, 2)
    order_ref = gen_order_ref()

    order_doc = {
        "id": secrets.token_hex(8),
        "order_reference": order_ref,
        "customer_name": req.customer_name,
        "customer_email": req.customer_email.lower(),
        "customer_phone": req.customer_phone,
        "delivery_address": req.delivery_address,
        "city": req.city,
        "region": req.region,
        "items": item_docs,
        "subtotal": round(subtotal, 2),
        "delivery_fee": delivery_fee,
        "total_amount": total_amount,
        "neczux_cut": neczux_cut,
        "supplier_cut": supplier_cut,
        "payment_status": "pending",
        "paystack_reference": order_ref,
        "paystack_transaction_id": "",
        "fulfilment_type": fulfilment_type,
        "fulfilment_status": "pending",
        "courier_name": "",
        "courier_phone": "",
        "tracking_info": "",
        "estimated_delivery": "Same day" if fulfilment_type == "local_courier" else "7–14 days",
        "supplier_notified": False,
        "courier_assigned": False,
        "supplier_ids": list(suppliers_in_order.keys()),
        "created_at": utcnow_iso(),
        "updated_at": utcnow_iso(),
    }
    await db.store_orders.insert_one(order_doc)

    # Paystack initialise (real or mock)
    origin = request.headers.get("origin", "").rstrip("/")
    paystack_payload = await initialise_paystack(order_doc, origin)

    return {
        "order_reference": order_ref,
        "total_amount": total_amount,
        "currency": "GHS",
        **paystack_payload,
    }


async def build_dynamic_split(order: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Supplier subaccounts get their cost share; remainder (markup + delivery) settles to Neczux main account."""
    shares: Dict[str, int] = {}
    for it in order["items"]:
        supplier = await db.suppliers.find_one({"id": it["supplier_id"]}, {"_id": 0, "paystack_subaccount_code": 1})
        code = (supplier or {}).get("paystack_subaccount_code", "")
        if not code:
            return None
        prod = await db.products.find_one({"id": it["product_id"]}, {"_id": 0, "supplier_cost": 1})
        shares[code] = shares.get(code, 0) + int(round(prod["supplier_cost"] * it["qty"] * 100))
    return {
        "type": "flat",
        "bearer_type": "account",
        "subaccounts": [{"subaccount": c, "share": s} for c, s in shares.items()],
    }


async def initialise_paystack(order: Dict[str, Any], origin: str) -> Dict[str, Any]:
    amount_pesewas = int(round(order["total_amount"] * 100))
    if not PAYSTACK_SECRET_KEY:
        # Mock mode – frontend will use simulated success page
        return {
            "mocked": True,
            "authorization_url": "",
            "access_code": "MOCK_ACCESS",
            "reference": order["order_reference"],
            "public_key": "",
        }
    body: Dict[str, Any] = {
        "email": order["customer_email"],
        "amount": amount_pesewas,
        "currency": "GHS",
        "reference": order["order_reference"],
        "metadata": {
            "order_reference": order["order_reference"],
            "customer_name": order["customer_name"],
            "items_count": len(order["items"]),
        },
    }
    if origin:
        body["callback_url"] = f"{origin}/confirmation/{order['order_reference']}?email={urllib.parse.quote(order['customer_email'])}"
    split = await build_dynamic_split(order)
    if split:
        body["split"] = split
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.post(
                "https://api.paystack.co/transaction/initialize",
                headers={
                    "Authorization": f"Bearer {PAYSTACK_SECRET_KEY}",
                    "Content-Type": "application/json",
                },
                json=body,
            )
            data = res.json()
        if data.get("status"):
            return {
                "mocked": False,
                "authorization_url": data["data"]["authorization_url"],
                "access_code": data["data"]["access_code"],
                "reference": data["data"]["reference"],
                "public_key": PAYSTACK_PUBLIC_KEY,
            }
        return {"mocked": True, "authorization_url": "", "access_code": "MOCK_ACCESS", "reference": order["order_reference"], "public_key": ""}
    except Exception as e:
        print(f"[paystack init] {e}")
        return {"mocked": True, "authorization_url": "", "access_code": "MOCK_ACCESS", "reference": order["order_reference"], "public_key": ""}


@api.post("/checkout/verify")
async def checkout_verify(req: PaystackVerifyRequest):
    """Verify a transaction and run fulfilment automation. Falls back to mock-success if no Paystack key."""
    order = await db.store_orders.find_one({"order_reference": req.reference}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")

    if order["payment_status"] == "paid":
        return {"status": "success", "order": _public_order(order)}

    success = False
    paystack_status = "pending"
    paystack_data: Dict[str, Any] = {}

    if PAYSTACK_SECRET_KEY:
        try:
            async with httpx.AsyncClient(timeout=15) as client:
                res = await client.get(
                    f"https://api.paystack.co/transaction/verify/{req.reference}",
                    headers={"Authorization": f"Bearer {PAYSTACK_SECRET_KEY}"},
                )
                result = res.json()
            paystack_data = result.get("data") or {}
            paystack_status = paystack_data.get("status", "pending")
            success = paystack_status == "success" and amount_matches(order, paystack_data)
        except Exception as e:
            print(f"[paystack verify] {e}")
    else:
        # Mock-mode: treat verify as success
        success = True
        paystack_data = {"id": "mock_txn", "status": "success", "amount": int(order["total_amount"] * 100)}

    if success:
        await mark_order_paid(order, paystack_data)
        order = await db.store_orders.find_one({"order_reference": req.reference}, {"_id": 0})
        return {"status": "success", "order": _public_order(order)}
    if paystack_status in ("failed", "reversed") or (paystack_status == "success" and not success):
        await db.store_orders.update_one(
            {"order_reference": req.reference},
            {"$set": {"payment_status": "failed", "updated_at": utcnow_iso()}}
        )
        return {"status": "failed"}
    return {"status": "pending"}


def amount_matches(order: Dict[str, Any], paystack_data: Dict[str, Any]) -> bool:
    expected = int(round(order["total_amount"] * 100))
    return paystack_data.get("amount") == expected and paystack_data.get("currency", "GHS") == "GHS"


async def mark_order_paid(order: Dict[str, Any], paystack_data: Dict[str, Any]):
    if order["payment_status"] == "paid":
        return  # idempotent

    update = {
        "payment_status": "paid",
        "paystack_transaction_id": str(paystack_data.get("id", "")),
        "updated_at": utcnow_iso(),
    }
    if order["fulfilment_type"] == "international_shipping":
        update["fulfilment_status"] = "in_transit"
    else:
        update["fulfilment_status"] = "processing"

    await db.store_orders.update_one({"order_reference": order["order_reference"]}, {"$set": update})
    order = {**order, **update}

    # async fulfilment side-effects
    task = asyncio.create_task(run_fulfilment_flow(order))
    BACKGROUND_TASKS.add(task)
    task.add_done_callback(BACKGROUND_TASKS.discard)


async def run_fulfilment_flow(order: Dict[str, Any]):
    try:
        # 1) customer email
        items_html = "".join(
            f"<li>{it['qty']} × {it['name']} — GHS {it['subtotal']:.2f}</li>" for it in order["items"]
        )
        customer_html = email_template(
            "Thank you for your order!",
            f"""
            <p>Hi {order['customer_name']},</p>
            <p>Your Neczux Global order <strong>{order['order_reference']}</strong> is confirmed.</p>
            <ul style="padding-left:18px;color:#5A6070">{items_html}</ul>
            <p style="margin-top:16px"><strong>Total:</strong> GHS {order['total_amount']:.2f}<br/>
            <strong>Estimated delivery:</strong> {order['estimated_delivery']}</p>
            <p>You can track this order any time using your email + reference number on our store.</p>
            <p style="margin-top:24px">— The Neczux Global team</p>
            """,
        )
        await send_email(order["customer_email"], f"Order {order['order_reference']} confirmed", customer_html)

        # 2) supplier email (international) — branded as Neczux
        if order["fulfilment_type"] in ("international_shipping", "mixed"):
            for sid in order.get("supplier_ids", []):
                supplier = await db.suppliers.find_one({"id": sid}, {"_id": 0})
                if not supplier or not supplier.get("contact_email"):
                    continue
                supplier_html = email_template(
                    "New Neczux Fulfilment Request",
                    f"""
                    <p>A Neczux Global customer order has been received and paid in full.</p>
                    <p><strong>Reference:</strong> {order['order_reference']}<br/>
                    <strong>Ship to:</strong> {order['customer_name']}, {order['delivery_address']}, {order['city']}, {order['region']}, Ghana<br/>
                    <strong>Customer phone:</strong> {order['customer_phone']}</p>
                    <ul style="padding-left:18px;color:#5A6070">{items_html}</ul>
                    <p>Please dispatch and reply with tracking info to {COMPANY_EMAIL}.</p>
                    """,
                )
                await send_email(supplier["contact_email"], f"Fulfilment Request — {order['order_reference']}", supplier_html)
            await db.store_orders.update_one(
                {"order_reference": order["order_reference"]},
                {"$set": {"supplier_notified": True}}
            )

        # 3) admin alert
        admin_html = email_template(
            "New Order Received",
            f"""
            <p>New paid order <strong>{order['order_reference']}</strong> just came in.</p>
            <p><strong>Customer:</strong> {order['customer_name']} ({order['customer_email']})<br/>
            <strong>Total:</strong> GHS {order['total_amount']:.2f}<br/>
            <strong>Type:</strong> {order['fulfilment_type'].replace('_', ' ').title()}</p>
            <p>Open the admin dashboard to assign a courier or review fulfilment.</p>
            """,
        )
        await send_email(COMPANY_EMAIL, f"NEW ORDER — {order['order_reference']}", admin_html)

        # 4) Airtable sync
        await sync_order_to_airtable(order)

    except Exception as e:
        print(f"[fulfilment flow] {e}")


def _public_order(order: Dict[str, Any]) -> Dict[str, Any]:
    """Strip supplier-sensitive fields before sending an order to a public client."""
    safe = {k: v for k, v in order.items() if k not in ("supplier_ids", "neczux_cut", "supplier_cut")}
    safe["items"] = [
        {k: v for k, v in it.items() if k not in ("supplier_id",)}
        for it in safe.get("items", [])
    ]
    return safe


@api.get("/orders/lookup")
async def order_lookup(reference: str, email: str):
    order = await db.store_orders.find_one(
        {"order_reference": reference, "customer_email": email.lower()}, {"_id": 0}
    )
    if not order:
        raise HTTPException(404, "Order not found")
    return _public_order(order)


# ---------- Auth ---------- #
@api.post("/auth/login")
async def login(body: LoginRequest):
    key = body.email.lower()
    now = datetime.now(timezone.utc)
    attempt = await db.login_attempts.find_one({"key": key}, {"_id": 0})
    if attempt and attempt.get("locked_until") and datetime.fromisoformat(attempt["locked_until"]) > now:
        raise HTTPException(429, "Too many failed attempts. Try again in 15 minutes.")
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not verify_password(body.password, user["password_hash"]):
        fails = (attempt or {}).get("count", 0) + 1
        update: Dict[str, Any] = {"count": fails}
        if fails >= MAX_LOGIN_FAILS:
            update = {"count": 0, "locked_until": (now + timedelta(minutes=LOCKOUT_MINUTES)).isoformat()}
        await db.login_attempts.update_one({"key": key}, {"$set": update}, upsert=True)
        raise HTTPException(401, "Invalid credentials")
    await db.login_attempts.delete_one({"key": key})
    token = create_access_token(str(user.get("_id", user["email"])), user["email"])
    return {"access_token": token, "token_type": "bearer",
            "user": {"email": user["email"], "name": user.get("name", "Admin"), "role": user.get("role", "admin")}}


@api.get("/auth/me")
async def me(admin=Depends(require_admin)):
    return admin


# ---------- Admin ---------- #
@api.get("/admin/stats")
async def admin_stats(admin=Depends(require_admin)):
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_orders = await db.store_orders.count_documents({"created_at": {"$gte": today_start}})
    pending_fulfilments = await db.store_orders.count_documents(
        {"payment_status": "paid", "fulfilment_status": {"$in": ["pending", "processing", "assigned"]}}
    )
    paid_cursor = db.store_orders.find({"payment_status": "paid"}, {"_id": 0, "total_amount": 1, "neczux_cut": 1, "supplier_cut": 1, "created_at": 1})
    revenue = 0.0
    today_revenue = 0.0
    neczux_total = 0.0
    supplier_total = 0.0
    async for o in paid_cursor:
        revenue += o.get("total_amount", 0)
        neczux_total += o.get("neczux_cut", 0)
        supplier_total += o.get("supplier_cut", 0)
        if o.get("created_at", "") >= today_start:
            today_revenue += o.get("total_amount", 0)
    total_orders = await db.store_orders.count_documents({})
    return {
        "today_orders": today_orders,
        "today_revenue": round(today_revenue, 2),
        "total_orders": total_orders,
        "total_revenue": round(revenue, 2),
        "pending_fulfilments": pending_fulfilments,
        "neczux_earnings": round(neczux_total, 2),
        "supplier_payouts": round(supplier_total, 2),
    }


@api.get("/admin/orders")
async def admin_orders(admin=Depends(require_admin), status: Optional[str] = None, limit: int = 100):
    q: Dict[str, Any] = {}
    if status:
        q["payment_status"] = status
    cursor = db.store_orders.find(q, {"_id": 0}).sort("created_at", -1).limit(limit)
    return [o async for o in cursor]


@api.post("/admin/orders/{reference}/assign-courier")
async def admin_assign_courier(reference: str, body: CourierAssignRequest, admin=Depends(require_admin)):
    order = await db.store_orders.find_one({"order_reference": reference}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")
    update = {
        "courier_name": body.courier_name,
        "courier_phone": body.courier_phone,
        "courier_assigned": True,
        "fulfilment_status": "assigned",
        "updated_at": utcnow_iso(),
    }
    await db.store_orders.update_one({"order_reference": reference}, {"$set": update})
    # Build supplier pickup info
    local_items = [it for it in order["items"] if it["delivery_type"] == "local_same_day"]
    pickup_lines = []
    for sid in dict.fromkeys(it["supplier_id"] for it in local_items):
        supplier = await db.suppliers.find_one({"id": sid}, {"_id": 0})
        if supplier:
            pickup_lines.append(f"PICKUP: {supplier['name']} ({supplier.get('contact_phone', '')})")
    items_text = ", ".join(f"{it['qty']}× {it['name']}" for it in local_items)
    msg = (
        f"New Neczux Delivery — Ref: {reference}\n"
        + "\n".join(pickup_lines) + "\n"
        + f"DELIVER TO: {order['customer_name']}, {order['delivery_address']}, {order['city']} ({order['customer_phone']})\n"
        + f"ITEMS: {items_text}\n"
        + "Please confirm receipt of this message."
    )
    whatsapp_link = build_whatsapp_link(body.courier_phone, msg)

    # Notify customer
    customer_html = email_template(
        "Your order is on the way",
        f"""
        <p>Hi {order['customer_name']},</p>
        <p>Your order <strong>{reference}</strong> has been assigned to a courier and is on its way.</p>
        <p><strong>Courier:</strong> {body.courier_name}<br/>
        <strong>Estimated delivery:</strong> Today</p>
        <p>You'll receive a WhatsApp/SMS from the courier shortly. Thank you for shopping with Neczux Global!</p>
        """,
    )
    await send_email(order["customer_email"], f"Your order {reference} is on the way", customer_html)

    return {"status": "ok", "whatsapp_link": whatsapp_link, "message": msg}


@api.post("/admin/orders/{reference}/status")
async def admin_update_status(reference: str, body: StatusUpdateRequest, admin=Depends(require_admin)):
    if body.fulfilment_status not in ("pending", "processing", "assigned", "in_transit", "delivered", "cancelled"):
        raise HTTPException(400, "Invalid status")
    update = {"fulfilment_status": body.fulfilment_status, "updated_at": utcnow_iso()}
    res = await db.store_orders.update_one({"order_reference": reference}, {"$set": update})
    if res.matched_count == 0:
        raise HTTPException(404, "Order not found")
    return {"status": "ok"}


@api.get("/admin/products")
async def admin_products(admin=Depends(require_admin)):
    cursor = db.products.find({}, {"_id": 0}).sort("created_at", -1)
    return [p async for p in cursor]


@api.post("/admin/products/{product_id}/toggle-active")
async def admin_toggle_product(product_id: str, admin=Depends(require_admin)):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    new_state = not p.get("is_active", True)
    await db.products.update_one({"id": product_id}, {"$set": {"is_active": new_state}})
    return {"id": product_id, "is_active": new_state}


@api.get("/admin/suppliers")
async def admin_suppliers(admin=Depends(require_admin)):
    cursor = db.suppliers.find({}, {"_id": 0})
    return [s async for s in cursor]


# ---------- Paystack webhook ---------- #
@api.post("/paystack/webhook")
async def paystack_webhook(request: Request):
    raw = await request.body()
    if PAYSTACK_SECRET_KEY:
        signature = request.headers.get("x-paystack-signature", "")
        computed = hmac.new(PAYSTACK_SECRET_KEY.encode("utf-8"), raw, hashlib.sha512).hexdigest()
        if not hmac.compare_digest(computed, signature):
            raise HTTPException(401, "Invalid signature")
    import json
    try:
        event = json.loads(raw.decode())
    except Exception:
        raise HTTPException(400, "Invalid JSON")
    if event.get("event") == "charge.success":
        ref = event["data"]["reference"]
        order = await db.store_orders.find_one({"order_reference": ref}, {"_id": 0})
        if order and amount_matches(order, event["data"]):
            await mark_order_paid(order, event["data"])
    return {"status": "ok"}


app.include_router(api)


@app.get("/")
async def root():
    return {"service": "Neczux Global Store API", "version": "1.0.0"}
