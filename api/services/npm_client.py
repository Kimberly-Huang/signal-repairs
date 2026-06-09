"""Fetches real package metadata from npm registry and PyPI."""
import asyncio
from typing import Optional
import httpx

NPM_REGISTRY = "https://registry.npmjs.org"
PYPI_API = "https://pypi.org/pypi"
NPM_DOWNLOADS = "https://api.npmjs.org/downloads/point/last-week"


async def get_npm_package(client: httpx.AsyncClient, name: str) -> Optional[dict]:
    try:
        r = await client.get(f"{NPM_REGISTRY}/{name}", timeout=8.0)
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    return None


async def get_npm_downloads(client: httpx.AsyncClient, name: str) -> int:
    try:
        r = await client.get(f"{NPM_DOWNLOADS}/{name}", timeout=5.0)
        if r.status_code == 200:
            return r.json().get("downloads", 0)
    except Exception:
        pass
    return 0


async def get_pypi_package(client: httpx.AsyncClient, name: str) -> Optional[dict]:
    try:
        r = await client.get(f"{PYPI_API}/{name}/json", timeout=8.0)
        if r.status_code == 200:
            return r.json()
    except Exception:
        pass
    return None


def parse_npm_deps(manifest: dict) -> list[str]:
    """Extract all dependency names from package.json."""
    deps = {}
    deps.update(manifest.get("dependencies", {}))
    deps.update(manifest.get("devDependencies", {}))
    deps.update(manifest.get("peerDependencies", {}))
    return list(deps.keys())


def parse_pypi_deps(requirements_text: str) -> list[str]:
    """Parse requirements.txt into package names."""
    packages = []
    for line in requirements_text.strip().splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        # Strip version specifiers
        for sep in ["==", ">=", "<=", "!=", "~=", ">"]:
            if sep in line:
                line = line.split(sep)[0].strip()
                break
        if line:
            packages.append(line)
    return packages


def days_since(date_str: str) -> int:
    from datetime import datetime, timezone
    try:
        dt = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
        now = datetime.now(timezone.utc)
        return (now - dt).days
    except Exception:
        return 0
