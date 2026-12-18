#!/usr/bin/env bash
# Run from any location. Install frontend/backend dependencies first.
set -euo pipefail

store_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
reports="$store_dir/test_reports"
mkdir -p "$reports"

check_frontend() (
  cd "$store_dir" &&
  node --test commerce.test.mjs &&
  cd frontend &&
  npm test &&
  npm run build
)

check_backend() (
  cd "$store_dir/backend" &&
  python -m unittest discover -s tests -v
)

case "${1:-all}" in
  frontend) check_frontend 2>&1 | tee "$reports/frontend.log" ;;
  backend) check_backend 2>&1 | tee "$reports/backend.log" ;;
  all)
    check_frontend 2>&1 | tee "$reports/frontend.log"
    check_backend 2>&1 | tee "$reports/backend.log"
    ;;
  *) echo "Usage: bash store/scripts/check-store.sh [all|frontend|backend]" >&2; exit 2 ;;
esac
