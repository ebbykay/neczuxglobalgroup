import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient
from server import create_app


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        path = Path(self.temp.name) / "test.sqlite3"
        self.token = "x" * 40
        self.client = TestClient(create_app(path, demo_orders=True, admin_token=self.token))
        self.auth = {"Authorization": "Bearer " + self.token}

    def order(self, quantity=2, product_id="demo-1"):
        return self.client.post("/api/orders", json={"items": [{"product_id": product_id, "quantity": quantity}]})

    def test_search_and_categories(self):
        self.assertEqual(len(self.client.get("/api/products?q=TECHNOLOGY").json()), 1)
        self.assertIn("Technology", self.client.get("/api/categories").json())
        self.assertEqual(self.client.get("/api/products/unknown").status_code, 404)

    def test_server_pricing_and_tracking(self):
        response = self.client.post("/api/orders", json={"items": [{"product_id": "demo-1", "quantity": 2, "price": 1}]})
        self.assertEqual(response.status_code, 201)
        order = response.json()
        self.assertEqual(order["total"], 17000)
        self.assertEqual(self.client.get("/api/orders/" + order["code"]).json()["status"], "received")
        self.assertEqual(self.client.get("/api/products/demo-1").json()["stock"], 10)

    def test_stock_and_validation(self):
        self.assertEqual(self.order(13).status_code, 409)
        self.assertEqual(self.order(0).status_code, 422)
        self.assertEqual(self.order(product_id="missing").status_code, 404)
        self.assertEqual(self.client.get("/api/products/demo-1").json()["stock"], 12)

    def test_cancel_restores_stock_once(self):
        code = self.order().json()["code"]
        self.assertEqual(self.client.get("/api/admin/orders").status_code, 401)
        self.assertEqual(self.client.get("/api/admin/orders", headers=self.auth).status_code, 200)
        url = "/api/admin/orders/" + code
        self.assertEqual(self.client.patch(url, json={"status": "delivered"}, headers=self.auth).status_code, 409)
        self.assertEqual(self.client.patch(url, json={"status": "cancelled"}, headers=self.auth).status_code, 200)
        self.assertEqual(self.client.patch(url, json={"status": "cancelled"}, headers=self.auth).status_code, 409)
        self.assertEqual(self.client.get("/api/products/demo-1").json()["stock"], 12)

    def test_ordering_disabled_by_default(self):
        path = Path(self.temp.name) / "blocked.sqlite3"
        client = TestClient(create_app(path, demo_orders=False, admin_token=""))
        self.assertEqual(client.post("/api/orders", json={"items": [{"product_id": "demo-1", "quantity": 1}]}).status_code, 403)
        self.assertEqual(client.get("/api/admin/orders").status_code, 401)


if __name__ == "__main__":
    unittest.main()
