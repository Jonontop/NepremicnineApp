"""Offline tests for the cron maintenance pipeline and auth (no database, no network)."""

import importlib.util
import pathlib
import sys

import pytest

from maintenance import (
    clean_image_urls,
    dedupe_images,
    is_dead_status,
    mark_expired_links,
    run_maintenance,
)


class FakeCursor:
    def __init__(self, conn):
        self.conn = conn
        self.rowcount = 0

    def execute(self, sql, params=None):
        self.conn.executed.append((sql, params))
        if self.conn.rows_queue:
            self._rows = self.conn.rows_queue.pop(0)
        else:
            self._rows = []
        if "DELETE FROM" in sql:
            self.rowcount = self.conn.delete_count

    def fetchall(self):
        return self._rows

    def close(self):
        pass


class FakeConn:
    def __init__(self, rows_queue=None, delete_count=0):
        self.executed = []
        self.rows_queue = list(rows_queue or [])
        self.delete_count = delete_count
        self.committed = 0
        self.closed = False

    def cursor(self):
        return FakeCursor(self)

    def commit(self):
        self.committed += 1

    def rollback(self):
        pass

    def close(self):
        self.closed = True


@pytest.mark.parametrize(
    ("status", "dead"),
    [(404, True), (410, True), (200, False), (301, False), (403, False), (None, False)],
)
def test_is_dead_status(status, dead):
    assert is_dead_status(status) is dead


def test_mark_expired_links_updates_only_dead_rows(monkeypatch):
    conn = FakeConn(rows_queue=[[
        (1, "https://a.si/dead"),
        (2, "https://a.si/ok"),
        (3, "https://a.si/blocked"),
    ]])
    statuses = {
        "https://a.si/dead": 404,
        "https://a.si/ok": 200,
        "https://a.si/blocked": 403,
    }
    monkeypatch.setattr(
        "maintenance.check_link_status", lambda url, timeout=6: statuses.get(url)
    )

    result = mark_expired_links(conn, limit=3, max_age_days=7, workers=2)

    assert result == {"checked": 3, "expired": 1, "unreachable": 0}
    update = [call for call in conn.executed if "UPDATE" in call[0]]
    assert len(update) == 1
    assert update[0][1] == ([1],)
    assert "potečeno" in update[0][0]
    select_sql, select_params = conn.executed[0]
    assert "LIMIT %s" in select_sql
    assert select_params == (7, 3)
    assert conn.committed == 1


def test_mark_expired_links_handles_empty_batch(monkeypatch):
    conn = FakeConn(rows_queue=[[]])
    result = mark_expired_links(conn, limit=5, max_age_days=0)
    assert result == {"checked": 0, "expired": 0, "unreachable": 0}
    assert len(conn.executed) == 1


def test_clean_image_urls_repairs_and_clears(monkeypatch):
    conn = FakeConn(rows_queue=[[
        ("id-1", "https:/p/elementi/no_image_new.png"),
        ("id-2", "https://slike.nepremicnine.si21.com/images/1.jpg"),
    ]])
    result = clean_image_urls(conn, limit=500)
    assert result == {"checked": 2, "updated": 2}
    updates = [(sql, params) for sql, params in conn.executed if "UPDATE" in sql]
    assert updates[0][1] == (
        "https://www.abc-nepremicnine.si/p/elementi/no_image_new.png",
        "id-1",
    )
    assert updates[1][1] == ("", "id-2")
    assert conn.executed[0][1] == (500,)


def test_dedupe_images_is_batched():
    conn = FakeConn(delete_count=4)
    result = dedupe_images(conn, limit=200)
    assert result == {"deleted": 4}
    sql, params = conn.executed[0]
    assert "ROW_NUMBER()" in sql
    assert "LIMIT %s" in sql
    assert params == (200,)
    assert conn.committed == 1


def test_run_maintenance_without_db_uri_skips(monkeypatch):
    monkeypatch.delenv("SUPABASE_DB_URI", raising=False)
    summary = run_maintenance(db_uri="")
    assert summary["skipped"] == "SUPABASE_DB_URI is not set"
    assert summary["repair"] is None


def test_run_maintenance_respects_deadline(monkeypatch):
    monkeypatch.setattr("maintenance.psycopg2.connect", lambda uri: FakeConn())
    future = __import__("time").monotonic() - 1
    summary = run_maintenance(db_uri="postgres://fake", deadline=future)
    for name in ("images", "repair", "expiry", "dedupe"):
        assert summary[name] == {"skipped": "time budget reached"}


def _load_scrape_module():
    import os

    # main.py validates env at import time; fake values keep this offline.
    os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
    os.environ.setdefault("SUPABASE_SERVICE_KEY", "test-service-key")
    path = pathlib.Path(__file__).resolve().parents[1] / "api" / "scrape.py"
    spec = importlib.util.spec_from_file_location("scrape_api", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_cron_auth_fails_closed_without_secret(monkeypatch):
    scrape = _load_scrape_module()
    monkeypatch.delenv("CRON_SECRET", raising=False)
    assert scrape._authorized({"HTTP_AUTHORIZATION": "Bearer anything"}) is False
    assert scrape._authorized({}) is False


def test_cron_auth_accepts_header_and_query(monkeypatch):
    scrape = _load_scrape_module()
    monkeypatch.setenv("CRON_SECRET", "s3cret")
    assert scrape._authorized({"HTTP_AUTHORIZATION": "Bearer s3cret"}) is True
    assert scrape._authorized({"QUERY_STRING": "token=s3cret"}) is True
    assert scrape._authorized({"HTTP_AUTHORIZATION": "Bearer wrong"}) is False
    assert scrape._authorized({"QUERY_STRING": "token=wrong"}) is False
    assert scrape._authorized({}) is False


def test_run_cron_runs_scrape_then_maintenance(monkeypatch):
    scrape = _load_scrape_module()
    monkeypatch.setattr(scrape, "run_scrape", lambda: 7)
    captured = {}

    def fake_maintenance(deadline=None, timeout=None):
        captured["deadline"] = deadline
        captured["timeout"] = timeout
        return {"repair": {"checked": 1}}

    monkeypatch.setattr(scrape, "run_maintenance", fake_maintenance)
    monkeypatch.setenv("MAINTENANCE_BUDGET_SECONDS", "30")
    saved, maintenance = scrape.run_cron()
    assert saved == 7
    assert maintenance == {"repair": {"checked": 1}}
    assert captured["deadline"] is not None
    assert captured["timeout"] == 5


def test_cron_app_returns_401_when_unauthorized(monkeypatch):
    scrape = _load_scrape_module()
    monkeypatch.delenv("CRON_SECRET", raising=False)
    calls = []

    def start_response(status, headers):
        calls.append(status)

    body = scrape.app({}, start_response)
    assert calls == ["401 Unauthorized"]
    assert b"unauthorized" in body[0]
