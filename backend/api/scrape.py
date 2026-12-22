import os
import sys

# Allow imports such as `from scrapers import registry` when the
# function runs from /var/task/api on Vercel.
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import main as scraper_main


def _authorized(environ):
    token = os.environ.get("CRON_SECRET")
    if not token:
        return True
    auth = environ.get("HTTP_AUTHORIZATION", "")
    if auth == f"Bearer {token}":
        return True
    query = environ.get("QUERY_STRING", "")
    return f"token={token}" in query.split("&")


def app(environ, start_response):
    if not _authorized(environ):
        start_response("401 Unauthorized", [("Content-Type", "application/json")])
        return [b'{"error": "unauthorized"}']

    scraper_main.celoten_zagon_strganja()

    start_response("200 OK", [("Content-Type", "application/json")])
    return [b'{"ok": true}']
