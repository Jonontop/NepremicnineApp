import hmac
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.parse import parse_qs

# Allow imports such as `from scrapers import registry` when the
# function runs from /var/task/api on Vercel.
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import main as scraper_main
from maintenance import run_maintenance
from scrapers import registry

MAX_WORKERS = 6


def _authorized(environ):
    """Fail closed: without CRON_SECRET every request is rejected.

    Vercel cron sends ``Authorization: Bearer <CRON_SECRET>`` when the env var
    is set. A ``?token=`` query value is also accepted for manual runs.
    Comparison is constant-time.
    """
    token = os.environ.get("CRON_SECRET")
    if not token:
        return False
    auth = environ.get("HTTP_AUTHORIZATION", "")
    if hmac.compare_digest(auth, f"Bearer {token}"):
        return True
    query = parse_qs(environ.get("QUERY_STRING", ""))
    supplied = (query.get("token") or [""])[0]
    return bool(supplied) and hmac.compare_digest(supplied, token)


def run_scrape():
    """Run every enabled source for buy and rent in parallel and save
    each source as soon as it finishes, so one slow source cannot lose
    the work of the others within the function time limit."""
    saved = 0
    jobs = [
        (spec.key, buy)
        for spec in registry.specs(enabled_only=True)
        for buy in (True, False)
    ]

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        pending = {
            pool.submit(registry.run_source, key, buy): (key, buy)
            for key, buy in jobs
        }
        for future in as_completed(pending):
            key, buy = pending[future]
            try:
                result = future.result()
            except Exception as exc:  # noqa: BLE001
                print(f"[X] {key} failed: {exc}")
                continue
            listings = result.legacy_listings()
            print(f"[+] {result.summary()}")
            if listings:
                scraper_main.save_to_database(listings)
                saved += len(listings)

    print(f"[ok] saved {saved} listings")
    return saved


def run_cron():
    """Scrape, then run the batched maintenance pipeline inside the time budget.

    MAINTENANCE_BUDGET_SECONDS is the time for maintenance after the scrape.
    CRON_MAX_SECONDS caps the whole run (default 280) so the function can
    still return a response inside the 300 s Vercel limit.
    """
    started = time.monotonic()
    saved = run_scrape()
    try:
        budget = float(os.environ.get("MAINTENANCE_BUDGET_SECONDS", "60"))
    except ValueError:
        budget = 60.0
    try:
        max_total = float(os.environ.get("CRON_MAX_SECONDS", "280"))
    except ValueError:
        max_total = 280.0
    deadline = min(
        time.monotonic() + max(1.0, budget),
        started + max(1.0, max_total),
    )
    maintenance = run_maintenance(deadline=deadline, timeout=5)
    print(f"[ok] maintenance {maintenance}")
    return saved, maintenance


def app(environ, start_response):
    if not _authorized(environ):
        start_response("401 Unauthorized", [("Content-Type", "application/json")])
        return [b'{"error": "unauthorized"}']

    saved, maintenance = run_cron()

    import json

    body = json.dumps({"ok": True, "saved": saved, "maintenance": maintenance})
    start_response("200 OK", [("Content-Type", "application/json")])
    return [body.encode()]
