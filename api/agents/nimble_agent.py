"""
Nimble Web Intelligence Agent
Real-time crawling via sdk.nimbleway.com — Extract + SERP APIs.
"""
import os
import re
import asyncio
from typing import Optional
import httpx
from bs4 import BeautifulSoup

NIMBLE_API_KEY = os.getenv("NIMBLE_API_KEY", "")
NIMBLE_BASE = "https://sdk.nimbleway.com/v1"


def _headers() -> dict:
    return {
        "Authorization": f"Bearer {NIMBLE_API_KEY}",
        "Content-Type": "application/json",
    }


async def serp_search(client: httpx.AsyncClient, query: str, num_results: int = 5) -> list[dict]:
    """Search the live web via Nimble SERP API, parse Bing results."""
    if not NIMBLE_API_KEY:
        return []
    try:
        r = await client.post(
            f"{NIMBLE_BASE}/serp",
            headers=_headers(),
            json={"query": query, "num_results": num_results},
            timeout=20.0,
        )
        if r.status_code != 200:
            return []
        data = r.json()
        if data.get("status") != "success":
            return []
        # Parse Bing HTML to extract organic results
        html = data.get("data", {}).get("html", "")
        return _parse_bing_results(html, num_results)
    except Exception as e:
        print(f"[Nimble SERP] Error: {e}")
        return []


async def extract_page(client: httpx.AsyncClient, url: str, render: bool = False) -> Optional[str]:
    """Extract clean text from a URL via Nimble Extract API."""
    if not NIMBLE_API_KEY:
        return None
    try:
        r = await client.post(
            f"{NIMBLE_BASE}/extract",
            headers=_headers(),
            json={"url": url, "render": render},
            timeout=25.0,
        )
        if r.status_code != 200:
            return None
        data = r.json()
        if data.get("status") != "success":
            return None
        html = data.get("data", {}).get("html", "")
        if not html:
            return None
        soup = BeautifulSoup(html, "html.parser")
        for tag in soup(["script", "style", "nav", "footer", "header"]):
            tag.decompose()
        text = soup.get_text(separator=" ", strip=True)
        return text[:3000]
    except Exception as e:
        print(f"[Nimble Extract] Error for {url}: {e}")
        return None


def _parse_bing_results(html: str, limit: int) -> list[dict]:
    """Parse Bing SERP HTML — use <cite> for real URL, not tracking redirect."""
    results = []
    try:
        soup = BeautifulSoup(html, "html.parser")
        for item in soup.select("li.b_algo")[:limit]:
            title_el = item.select_one("h2 a")
            snippet_el = item.select_one(".b_caption p, .b_algoSlug, p")
            cite_el = item.select_one("cite")
            if not title_el:
                continue
            # cite contains the real destination URL (no Bing tracking)
            real_url = cite_el.get_text(strip=True) if cite_el else title_el.get("href", "")
            # Prepend https if cite only shows domain
            if real_url and not real_url.startswith("http"):
                real_url = "https://" + real_url
            results.append({
                "title": title_el.get_text(strip=True),
                "url": real_url,
                "snippet": snippet_el.get_text(strip=True) if snippet_el else "",
            })
    except Exception:
        pass
    return results


# ─── Higher-level signal crawlers ────────────────────────────────────────────

async def crawl_dmca_notices(client: httpx.AsyncClient) -> list[dict]:
    """Search for active DMCA takedown waves affecting npm/PyPI packages."""
    results = await serp_search(
        client,
        "GitHub DMCA takedown npm pypi repository removed 2026 automated",
        num_results=8,
    )
    signals = []
    for r in results:
        if any(kw in (r["title"] + r["snippet"]).lower() for kw in ["dmca", "takedown", "removed", "copyright"]):
            signals.append({
                "type": "dmca",
                "title": r["title"],
                "url": r["url"],
                "snippet": r["snippet"],
                "source": "Nimble SERP · Bing",
            })
    return signals


async def crawl_maintainer_sentiment(client: httpx.AsyncClient, package_name: str) -> list[dict]:
    """Search for maintainer burnout / abandonment signals for a package."""
    results = await serp_search(
        client,
        f'"{package_name}" maintainer burnout abandon "stepping down" OR "cannot continue" OR "no longer maintaining" 2025 OR 2026',
        num_results=5,
    )
    signals = []
    for r in results:
        snippet_lower = r["snippet"].lower()
        if any(kw in snippet_lower for kw in ["burnout", "abandon", "stepping", "cannot", "no longer", "quit"]):
            signals.append({
                "type": "sentiment",
                "package": package_name,
                "title": r["title"],
                "url": r["url"],
                "snippet": r["snippet"],
                "source": "Nimble SERP · Bing",
            })
    return signals


async def crawl_version_anomalies(client: httpx.AsyncClient, package_name: str) -> list[dict]:
    """Search for recent supply chain attacks or anomalies for a package."""
    results = await serp_search(
        client,
        f'"{package_name}" npm malicious supply chain attack vulnerability 2025 OR 2026',
        num_results=5,
    )
    signals = []
    for r in results:
        snippet_lower = r["snippet"].lower()
        if any(kw in snippet_lower for kw in ["malicious", "attack", "supply chain", "trojan", "backdoor", "compromised"]):
            signals.append({
                "type": "version_anomaly",
                "package": package_name,
                "title": r["title"],
                "url": r["url"],
                "snippet": r["snippet"],
                "source": "Nimble SERP · Bing",
            })
    return signals


async def extract_npm_package_page(client: httpx.AsyncClient, package_name: str) -> Optional[dict]:
    """Extract metadata directly from npm package page via Nimble."""
    url = f"https://www.npmjs.com/package/{package_name}"
    text = await extract_page(client, url, render=False)
    if not text:
        return None
    # Look for deprecation or warning signals in page text
    text_lower = text.lower()
    signals = []
    if "deprecated" in text_lower or "no longer maintained" in text_lower:
        signals.append("deprecated")
    if "security" in text_lower and ("vulnerability" in text_lower or "cve" in text_lower):
        signals.append("security_advisory")
    return {
        "package": package_name,
        "url": url,
        "text_excerpt": text[:500],
        "signals": signals,
    }


async def run_full_crawl(packages: list[str]) -> dict:
    """Run all Nimble crawlers for a list of packages. Returns aggregated signals."""
    if not NIMBLE_API_KEY:
        print("[Nimble] No API key — skipping live crawl")
        return {"dmca": [], "sentiment": [], "version_anomaly": []}

    print(f"[Nimble] Starting crawl for {len(packages)} packages...")
    all_signals = {"dmca": [], "sentiment": [], "version_anomaly": []}

    async with httpx.AsyncClient() as client:
        # DMCA wave scan (global, not per-package)
        dmca = await crawl_dmca_notices(client)
        all_signals["dmca"].extend(dmca)
        print(f"[Nimble] DMCA signals: {len(dmca)}")

        # Per-package sentiment + anomaly scan (top 5 riskiest only)
        for pkg in packages[:5]:
            sent = await crawl_maintainer_sentiment(client, pkg)
            all_signals["sentiment"].extend(sent)
            anom = await crawl_version_anomalies(client, pkg)
            all_signals["version_anomaly"].extend(anom)
            await asyncio.sleep(0.5)  # Gentle rate limiting

    total = sum(len(v) for v in all_signals.values())
    print(f"[Nimble] Crawl complete: {total} signals found")
    return all_signals
