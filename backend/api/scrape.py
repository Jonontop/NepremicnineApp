import os
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

# Allow imports such as `from scrapers import registry` when the
# function runs from /var/task/api on Vercel.
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import main as scraper_main
from scrapers import registry

MAX_WORKERS = 6


def _authorized(environ):
    token = os.environ.get("CRON_SECRET")
    if not token:
        return True
    auth = environ.get("HTTP_AUTHORIZATION", "")
    if auth == f"Bearer {token}":
        return True
    query = environ.get("QUERY_STRING", "")
    return f"token={token}" in query.split("&")


def _job(scraper, buy):
    return scraper.scrape_listings(buy=buy)


def run_scrape():
    """Run every enabled source for buy and rent in parallel and save
    each source as soon as it finishes, so a slow source cannot lose
    the work of the others within the function time limit."""
    scrapers = registry.build_all(enabled_only=True)
    saved = 0

    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        jobs = [
            pool.submit(_job, scraper, buy)
            for scraper in scrapers
            for buy in (True, False)
        ]
        for future in as_completed(jobs):
            try:
                result = future.result()
            except Exception as exc:  # noqa: BLE001
                print(f"[X] Scraper failed: {exc}")
                continue
            listings = result.legacy_listings()
            print("[+] " + result.summary())
            if listings:
                scraper_main.save_to_database(listings)
                saved += len(listings)

    print(f"[ok] saved {saved} listings")
    return saved


def app(environ, start_response):
    if not _authorized(environ):
        start_response("401 Unauthorized", [("Content-Type", "application/json")])
        return [b'{"error": "unauthorized"}']

    saved = run_scrape()

    start_response("200 OK", [("Content-Type", "application/json")])
    return [('{"ok": true, "saved": %d}' % saved).encode()]
