"""
Tower API client — Signal.repairs
Team: amazing-mountain-161 | Auth: X-API-Key | Base: https://api.tower.dev/v1
"""
import os
import json
import asyncio
from datetime import datetime, timezone

import httpx

TOWER_API_KEY = os.getenv("TOWER_API_KEY", "")
TOWER_BASE = "https://api.tower.dev/v1"
TOWER_APP = "signal-repairs"


def _headers() -> dict:
    return {"X-API-Key": TOWER_API_KEY}


async def list_apps() -> list[dict]:
    async with httpx.AsyncClient() as client:
        r = await client.get(f"{TOWER_BASE}/apps", headers=_headers(), timeout=10.0)
        r.raise_for_status()
        return r.json().get("apps", [])


async def trigger_run() -> dict:
    """Trigger a new pipeline run and return run metadata."""
    async with httpx.AsyncClient() as client:
        r = await client.post(
            f"{TOWER_BASE}/apps/{TOWER_APP}/runs",
            headers={**_headers(), "Content-Type": "application/json"},
            json={"environment": "default", "parameters": {}},
            timeout=15.0,
        )
        r.raise_for_status()
        return r.json().get("run", {})


async def get_run(run_number: int) -> dict:
    async with httpx.AsyncClient() as client:
        r = await client.get(
            f"{TOWER_BASE}/apps/{TOWER_APP}/runs/{run_number}",
            headers=_headers(), timeout=10.0,
        )
        r.raise_for_status()
        return r.json().get("run", {})


async def get_run_logs(run_number: int) -> list[str]:
    async with httpx.AsyncClient() as client:
        r = await client.get(
            f"{TOWER_BASE}/apps/{TOWER_APP}/runs/{run_number}/logs",
            headers=_headers(), timeout=10.0,
        )
        r.raise_for_status()
        lines = r.json().get("log_lines", [])
        return [l["message"] for l in lines if l.get("channel") == "program"]


async def wait_for_run(run_number: int, timeout_s: int = 60) -> dict:
    """Poll until run reaches a terminal state."""
    for _ in range(timeout_s // 5):
        await asyncio.sleep(5)
        run = await get_run(run_number)
        if run.get("status") in ("exited", "failed", "crashed"):
            return run
    return await get_run(run_number)


async def check_connection() -> dict:
    try:
        apps = await list_apps()
        names = [a["app"]["name"] for a in apps]
        return {
            "status": "connected",
            "team": "amazing-mountain-161",
            "apps": names,
            "signal_repairs_deployed": TOWER_APP in names,
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}


if __name__ == "__main__":
    async def test():
        print("Tower connection check...")
        print(json.dumps(await check_connection(), indent=2))
        print("\nTriggering pipeline run...")
        run = await trigger_run()
        print(f"Run #{run['number']} → {run['status']}")
        print(f"Live at: {run.get('$link', '')}")

    asyncio.run(test())
