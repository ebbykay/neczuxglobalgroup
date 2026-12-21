"""Verify the deployment wrapper's public-read-only boundary."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient
from preview import create_preview_app


class PreviewTests(TestCase):
    def test_built_assets_and_api_on_same_origin(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            dist = root / "dist"
            dist.mkdir()
            (dist / "index.html").write_text("<html>Neczux Store preview</html>")
            (dist / "example.js").write_text("console.log('preview')")
            with patch.dict("os.environ", {
                "STORE_DEMO_ORDERS": "1",
                "STORE_ADMIN_TOKEN": "x" * 40,
            }):
                with TestClient(create_preview_app(dist, root / "demo.sqlite3")) as client:
                    self.assertIn("Neczux Store", client.get("/").text)
                    self.assertEqual(client.get("/example.js").status_code, 200)
                    self.assertEqual(client.get("/api/health").json(),
                                     {"status": "ok", "mode": "demo", "demo_orders_enabled": False, "admin_enabled": False})
                    self.assertEqual(len(client.get("/api/products").json()), 4)
                    self.assertEqual(client.post("/api/orders", json={
                        "items": [{"product_id": "demo-1", "quantity": 1}]
                    }).status_code, 403)
                    self.assertEqual(client.get("/api/admin/orders", headers={
                        "Authorization": "Bearer " + "x" * 40
                    }).status_code, 401)
                    self.assertEqual(client.get("/api/unknown").status_code, 404)

    def test_missing_build_fails_startup(self):
        with TemporaryDirectory() as directory:
            with self.assertRaisesRegex(RuntimeError, "Build the Store frontend"):
                create_preview_app(Path(directory), Path(directory) / "demo.sqlite3")
