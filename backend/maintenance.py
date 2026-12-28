"""Batched maintenance pipeline for the Vercel cron.

Covers the three jobs the report found missing from the cron path:
1. repair incomplete rows and clean malformed / 403-blocked image URLs,
2. mark dead links (HTTP 404/410) as ``potečeno`` in batches,
3. remove duplicate-image rows (same image, keep cheapest) in batches.

All jobs need a direct PostgreSQL connection (``SUPABASE_DB_URI``, postgres
owner bypasses RLS). Batch sizes come from the environment so one cron run
stays inside the Vercel function time limit.
"""

from __future__ import annotations

import logging
import os
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

import psycopg2
import requests
from bs4 import BeautifulSoup

from scrapers.normalizers import clean_price

try:  # added in the images PR; keep this module usable on its own
    from scrapers.normalizers import normalize_image_url
except ImportError:  # pragma: no cover - fallback for older normalizers
    from urllib.parse import urljoin, urlparse

    _BLOCKED_IMAGE_HOSTS = {"slike.nepremicnine.si21.com"}
    _ABC_IMAGE_HOST = "https://www.abc-nepremicnine.si"

    def normalize_image_url(url, base_url=""):
        if not url:
            return ""
        text = str(url).strip()
        if not text:
            return ""
        if text.startswith("https:/") and not text.startswith("https://"):
            text = "https://" + text[len("https:/"):].lstrip("/")
        elif text.startswith("http:/") and not text.startswith("http://"):
            text = "http://" + text[len("http:/"):].lstrip("/")
        elif text.startswith("//"):
            text = "https:" + text
        elif text.startswith("/") and base_url:
            text = urljoin(base_url.rstrip("/") + "/", text.lstrip("/"))
        if not text.startswith(("http://", "https://")):
            return ""
        parsed = urlparse(text)
        host = (parsed.hostname or "").lower()
        if "." not in host:
            if host == "p" and parsed.path.startswith("/elementi/"):
                return _ABC_IMAGE_HOST + "/p" + parsed.path
            return ""
        if host in _BLOCKED_IMAGE_HOSTS:
            return ""
        return text

logger = logging.getLogger("nepremicnine.maintenance")

DEAD_STATUSES = (404, 410)
REQUEST_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "sl-SI,sl;q=0.9,en;q=0.8",
}


def _env_int(name, default):
    try:
        return max(1, int(os.environ.get(name, default)))
    except (TypeError, ValueError):
        return default


def is_dead_status(status_code) -> bool:
    """True only for links that are really gone. 403 bot challenges are kept."""
    return status_code in DEAD_STATUSES


def check_link_status(url, timeout=6, session=None):
    """Return HTTP status for URL, or None when the request failed.

    Uses GET with stream=True so sites that reject HEAD still answer. A 403 or
    timeout returns that code/None and never marks the listing as dead.
    """
    requester = session or requests
    try:
        response = requester.get(
            url,
            headers=REQUEST_HEADERS,
            timeout=timeout,
            allow_redirects=True,
            stream=True,
        )
        status = response.status_code
        response.close()
        return status
    except requests.RequestException:
        return None


def clean_image_urls(conn, limit):
    """Fix malformed ``https:/p/...`` URLs and clear 403-blocked image hosts."""
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT id, image
            FROM nepremicnine_oglasi
            WHERE image IS NOT NULL AND image <> ''
              AND ((image LIKE 'https:/%%' AND image NOT LIKE 'https://%%')
                   OR (image LIKE 'http:/%%' AND image NOT LIKE 'http://%%')
                   OR image ILIKE '%%slike.nepremicnine.si21.com%%')
            ORDER BY id
            LIMIT %s;
            """,
            (limit,),
        )
        rows = cur.fetchall()
        changed = 0
        for row_id, image in rows:
            fixed = normalize_image_url(image)
            cur.execute(
                "UPDATE nepremicnine_oglasi SET image = %s WHERE id = %s;",
                (fixed, row_id),
            )
            changed += 1
        conn.commit()
        return {"checked": len(rows), "updated": changed}
    finally:
        cur.close()


def repair_missing_rows(conn, limit, timeout=8):
    """Fetch pages for rows with no price or no image and fill them in.

    A 404/410 marks the row as ``potečeno``. Other errors leave the row alone.
    """
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT id, link
            FROM nepremicnine_oglasi
            WHERE price IS NULL OR price = 0 OR image IS NULL OR image = ''
            ORDER BY posodobljeno_ob NULLS FIRST, id
            LIMIT %s;
            """,
            (limit,),
        )
        rows = cur.fetchall()
        repaired = 0
        expired = 0
        for row_id, link in rows:
            if not link:
                continue
            try:
                response = requests.get(
                    link, headers=REQUEST_HEADERS, timeout=timeout
                )
            except requests.RequestException:
                continue

            if is_dead_status(response.status_code):
                cur.execute(
                    "UPDATE nepremicnine_oglasi SET status = 'potečeno', "
                    "posodobljeno_ob = NOW() WHERE id = %s;",
                    (row_id,),
                )
                expired += 1
                continue
            if response.status_code != 200:
                continue

            soup = BeautifulSoup(response.text, "html.parser")
            data = {}
            price_meta = soup.find("meta", property="og:price:amount")
            if price_meta and price_meta.get("content"):
                price = clean_price(price_meta["content"])
                if price > 0:
                    data["price"] = price
            image_meta = soup.find("meta", property="og:image")
            if image_meta and image_meta.get("content"):
                image = normalize_image_url(image_meta["content"], link)
                if image:
                    data["image"] = image

            if data:
                set_clause = ", ".join(f"{key} = %s" for key in data.keys())
                cur.execute(
                    f"UPDATE nepremicnine_oglasi SET {set_clause} WHERE id = %s;",
                    list(data.values()) + [row_id],
                )
                repaired += 1

        conn.commit()
        return {"checked": len(rows), "repaired": repaired, "expired": expired}
    finally:
        cur.close()


def mark_expired_links(conn, limit, max_age_days=None, workers=4, timeout=6):
    """Check oldest active links in a batch; 404/410 become ``potečeno``."""
    cur = conn.cursor()
    try:
        if max_age_days is not None and max_age_days > 0:
            cur.execute(
                """
                SELECT id, link
                FROM nepremicnine_oglasi
                WHERE status <> 'potečeno'
                  AND link IS NOT NULL AND link <> ''
                  AND posodobljeno_ob < NOW() - (%s * INTERVAL '1 day')
                ORDER BY posodobljeno_ob ASC NULLS FIRST, id
                LIMIT %s;
                """,
                (max_age_days, limit),
            )
        else:
            cur.execute(
                """
                SELECT id, link
                FROM nepremicnine_oglasi
                WHERE status <> 'potečeno'
                  AND link IS NOT NULL AND link <> ''
                ORDER BY posodobljeno_ob ASC NULLS FIRST, id
                LIMIT %s;
                """,
                (limit,),
            )
        rows = cur.fetchall()
        if not rows:
            return {"checked": 0, "expired": 0, "unreachable": 0}

        status_by_id = {}
        with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
            pending = {
                pool.submit(check_link_status, link, timeout): row_id
                for row_id, link in rows
            }
            for future in as_completed(pending):
                row_id = pending[future]
                try:
                    status_by_id[row_id] = future.result()
                except Exception:  # noqa: BLE001 - keep the batch going
                    status_by_id[row_id] = None

        dead_ids = [rid for rid, status in status_by_id.items() if is_dead_status(status)]
        unreachable = sum(
            1 for rid, status in status_by_id.items() if status is None and rid not in dead_ids
        )
        if dead_ids:
            cur.execute(
                "UPDATE nepremicnine_oglasi SET status = 'potečeno', "
                "posodobljeno_ob = NOW() WHERE id = ANY(%s);",
                (dead_ids,),
            )
        conn.commit()
        return {
            "checked": len(rows),
            "expired": len(dead_ids),
            "unreachable": unreachable,
        }
    finally:
        cur.close()


def dedupe_images(conn, limit):
    """Delete duplicate-image rows in a batch, keeping the cheapest row."""
    cur = conn.cursor()
    try:
        cur.execute(
            """
            WITH ranked AS (
                SELECT id,
                       ROW_NUMBER() OVER (
                           PARTITION BY image ORDER BY price ASC, posodobljeno_ob DESC
                       ) AS rn
                FROM nepremicnine_oglasi
                WHERE image IS NOT NULL AND image <> ''
                  AND image NOT LIKE 'https://slike.nepremicnine.si21.com%%'
            ),
            doomed AS (
                SELECT id FROM ranked WHERE rn > 1 LIMIT %s
            )
            DELETE FROM nepremicnine_oglasi
            WHERE id IN (SELECT id FROM doomed);
            """,
            (limit,),
        )
        deleted = cur.rowcount if cur.rowcount and cur.rowcount > 0 else 0
        conn.commit()
        return {"deleted": deleted}
    finally:
        cur.close()


def run_maintenance(
    db_uri=None,
    deadline=None,
    repair_batch=None,
    expiry_batch=None,
    dedupe_batch=None,
    clean_batch=None,
    max_age_days=None,
    workers=4,
    timeout=6,
):
    """Run all maintenance batches once. Never raises; returns a summary dict."""
    db_uri = db_uri if db_uri is not None else os.getenv("SUPABASE_DB_URI")
    summary = {
        "skipped": None,
        "images": None,
        "repair": None,
        "expiry": None,
        "dedupe": None,
    }
    if not db_uri:
        summary["skipped"] = "SUPABASE_DB_URI is not set"
        logger.warning("[maintenance] %s", summary["skipped"])
        return summary

    repair_batch = repair_batch or _env_int("REPAIR_BATCH_SIZE", 25)
    expiry_batch = expiry_batch or _env_int("EXPIRY_BATCH_SIZE", 25)
    dedupe_batch = dedupe_batch or _env_int("DEDUPE_BATCH_SIZE", 200)
    clean_batch = clean_batch or _env_int("IMAGE_CLEAN_BATCH_SIZE", 500)
    if max_age_days is None:
        try:
            max_age_days = int(os.environ.get("EXPIRY_MAX_AGE_DAYS", "7"))
        except ValueError:
            max_age_days = 7
    workers = _env_int("EXPIRY_WORKERS", workers)

    conn = None
    try:
        conn = psycopg2.connect(db_uri)
        conn.autocommit = False

        for name, func in (
            ("images", lambda: clean_image_urls(conn, clean_batch)),
            ("repair", lambda: repair_missing_rows(conn, repair_batch)),
            (
                "expiry",
                lambda: mark_expired_links(
                    conn, expiry_batch, max_age_days=max_age_days,
                    workers=workers, timeout=timeout,
                ),
            ),
            ("dedupe", lambda: dedupe_images(conn, dedupe_batch)),
        ):
            if deadline is not None and time.monotonic() >= deadline:
                summary[name] = {"skipped": "time budget reached"}
                continue
            try:
                summary[name] = func()
            except Exception as exc:  # noqa: BLE001 - one job must not stop others
                logger.exception("[maintenance] %s failed", name)
                try:
                    conn.rollback()
                except Exception:  # noqa: BLE001
                    pass
                summary[name] = {"error": str(exc)}
        return summary
    except Exception as exc:  # noqa: BLE001
        summary["skipped"] = f"database connection failed: {exc}"
        logger.exception("[maintenance] connection failed")
        return summary
    finally:
        if conn is not None:
            try:
                conn.close()
            except Exception:  # noqa: BLE001
                pass
