"""
Tower Serverless Agent: Signal Collector
Runs on schedule via Tower orchestration every 15 minutes.
Calls Nimble WSAs to collect fresh supply chain signals.

Deploy: tower deploy tower/agents/signal_collector.py --schedule "*/15 * * * *"
"""
import asyncio
import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

import httpx

NIMBLE_API_KEY = os.getenv("NIMBLE_API_KEY", "")
NIMBLE_BASE = "https://sdk.nimbleway.com/v1"
OUTPUT_PATH = Path(os.getenv("TOWER_OUTPUT_PATH", "/tmp/tower_signals"))
OUTPUT_PATH.mkdir(parents=True, exist_ok=True)

CRAWL_TARGETS = [
    {
        "id": "github_dmca",
        "url": "https://github.com/github/dmca",
        "signal_type": "dmca",
        "description": "GitHub official DMCA takedown notices repository",
    },
    {
        "id": "npm_advisories",
        "url": "https://github.com/nicolo-ribaudo",
        "signal_type": "sentiment",
        "description": "core-js maintainer activity monitoring",
    },
    {
        "id": "npm_registry_vm2",
        "url": "https://www.npmjs.com/package/vm2",
        "signal_type": "sandbox_disabled",
        "description": "vm2 package version monitoring",
    },
]

SEARCH_QUERIES = [
    {
        "query": "npm package supply chain attack 2026 malicious",
        "signal_type": "version_anomaly",
    },
    {
        "query": "open source maintainer quit burnout 2026 package",
        "signal_type": "sentiment",
    },
    {
        "query": "GitHub DMCA takedown npm pypi repository 2026",
        "signal_type": "dmca",
    },
    {
        "query": "npm source map leak unobfuscated TypeScript production 2026",
        "signal_type": "source_map_leak",
    },
    {
        "query": "AI agent autonomous refactor breaking API deprecated 2026",
        "signal_type": "ai_pollution",
    },
]


def _nimble_headers() -> dict:
    return {
        "Authorization": f"Bearer {NIMBLE_API_KEY}",
        "Content-Type": "application/json",
    }


async def nimble_web_search(client: httpx.AsyncClient, query: str) -> list[dict]:
    """Call Nimble SERP API and parse Bing results."""
    if not NIMBLE_API_KEY:
        return []
    try:
        r = await client.post(
            f"{NIMBLE_BASE}/serp",
            headers=_nimble_headers(),
            json={"query": query, "num_results": 5},
            timeout=20.0,
        )
        if r.status_code != 200:
            return []
        data = r.json()
        if data.get("status") != "success":
            return []
        # Parse Bing HTML for results
        from bs4 import BeautifulSoup
        html = data.get("data", {}).get("html", "")
        soup = BeautifulSoup(html, "html.parser")
        results = []
        for item in soup.select("li.b_algo")[:5]:
            title_el = item.select_one("h2 a")
            snippet_el = item.select_one(".b_caption p")
            if title_el:
                results.append({
                    "title": title_el.get_text(strip=True),
                    "url": title_el.get("href", ""),
                    "snippet": snippet_el.get_text(strip=True) if snippet_el else "",
                })
        return results
    except Exception as e:
        print(f"[NimbleWSA] Search error: {e}")
    return []


async def nimble_extract(client: httpx.AsyncClient, url: str) -> str:
    """Call Nimble Extract API to get clean text from URL."""
    if not NIMBLE_API_KEY:
        return ""
    try:
        r = await client.post(
            f"{NIMBLE_BASE}/extract",
            headers=_nimble_headers(),
            json={"url": url, "render": False},
            timeout=25.0,
        )
        if r.status_code == 200 and r.json().get("status") == "success":
            from bs4 import BeautifulSoup
            html = r.json().get("data", {}).get("html", "")
            if html:
                soup = BeautifulSoup(html, "html.parser")
                return soup.get_text(separator=" ", strip=True)[:2000]
    except Exception as e:
        print(f"[NimbleExtract] Error for {url}: {e}")
    return ""


async def collect_signals() -> list[dict]:
    """Main collection loop — runs all Nimble tasks concurrently."""
    events = []
    now = datetime.now(timezone.utc).isoformat()

    async with httpx.AsyncClient() as client:
        # Run web searches
        search_tasks = [
            nimble_web_search(client, q["query"])
            for q in SEARCH_QUERIES
        ]
        search_results = await asyncio.gather(*search_tasks, return_exceptions=True)

        for i, results in enumerate(search_results):
            if isinstance(results, list):
                q = SEARCH_QUERIES[i]
                for r in results:
                    events.append({
                        "id": str(uuid.uuid4()),
                        "signal_type": q["signal_type"],
                        "source": "nimble_search",
                        "query": q["query"],
                        "url": r.get("url", ""),
                        "snippet": r.get("snippet", "")[:500],
                        "crawled_at": now,
                    })

        # Run page extractions
        extract_tasks = [
            nimble_extract(client, t["url"])
            for t in CRAWL_TARGETS
        ]
        extract_results = await asyncio.gather(*extract_tasks, return_exceptions=True)

        for i, text in enumerate(extract_results):
            if isinstance(text, str) and text:
                t = CRAWL_TARGETS[i]
                events.append({
                    "id": str(uuid.uuid4()),
                    "signal_type": t["signal_type"],
                    "source": "nimble_extract",
                    "url": t["url"],
                    "text_excerpt": text[:1000],
                    "crawled_at": now,
                })

    return events


async def main():
    print(f"[Tower Agent] signal_collector starting at {datetime.now(timezone.utc)}")

    if not NIMBLE_API_KEY:
        print("[Tower Agent] NIMBLE_API_KEY not set — running in demo mode")

    events = await collect_signals()

    output_file = OUTPUT_PATH / f"signals_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(output_file, "w") as f:
        json.dump(events, f, indent=2)

    print(f"[Tower Agent] Collected {len(events)} signals → {output_file}")
    return {"events": len(events), "output": str(output_file)}


if __name__ == "__main__":
    asyncio.run(main())
