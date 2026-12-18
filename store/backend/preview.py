"""Public, read-only Store preview: built frontend and API on one origin."""
from pathlib import Path

from fastapi.staticfiles import StaticFiles

from server import create_app


def create_preview_app(
    dist_dir: Path | None = None, db_path: Path | None = None
):
    dist = dist_dir or Path(__file__).resolve().parents[1] / "frontend" / "dist"
    if not (dist / "index.html").is_file():
        raise RuntimeError("Build the Store frontend before starting the preview")
    # The public demo cannot be switched to real ordering or admin via env vars.
    app = create_app(db_path, demo_orders=False, admin_token="")
    app.mount("/", StaticFiles(directory=dist, html=True), name="store")
    return app
