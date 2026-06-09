"""In-memory report store (replace with Redis/DB for production)."""
from typing import Optional, Dict, Any
import time

_store: Dict[str, Dict[str, Any]] = {}
_ttl: Dict[str, float] = {}

REPORT_TTL = 3600  # 1 hour


def store_report(report_id: str, report: dict) -> None:
    _store[report_id] = report
    _ttl[report_id] = time.time() + REPORT_TTL


def get_report(report_id: str) -> Optional[dict]:
    if report_id not in _store:
        return None
    if time.time() > _ttl.get(report_id, 0):
        del _store[report_id]
        del _ttl[report_id]
        return None
    return _store[report_id]
