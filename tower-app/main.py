"""
Signal.repairs — Tower Pipeline App
Runs every 15 minutes to crawl live supply chain signals.

Stage 1: Nimble WSA — crawl GitHub DMCA, npm/PyPI, social sentiment
Stage 2: dbt-style transform — score and classify signals
Stage 3: Claude AI — synthesize threat intelligence
Stage 4: Persist — write to Tower lakehouse for API consumption
"""

import asyncio
import json
import os
import uuid
from datetime import datetime, timezone

import httpx
from bs4 import BeautifulSoup

NIMBLE_KEY = os.getenv("NIMBLE_API_KEY", "")
ANTHROPIC_KEY = os.getenv("ANTHROPIC_API_KEY", "")
NIMBLE_BASE = "https://sdk.nimbleway.com/v1"

SEARCH_QUERIES = [
    ("dmca",           "GitHub DMCA takedown npm pypi package removed 2026"),
    ("sentiment",      "open source maintainer burnout abandon package 2026"),
    ("version_anomaly","npm supply chain attack malicious package 2026"),
    ("source_map_leak","npm source map leak unobfuscated TypeScript 2026"),
    ("ai_pollution",   "AI autonomous refactor breaking API deprecated 2026"),
    ("sandbox_disabled","npm sandbox security isolation disabled vulnerability 2026"),
]

SEVERITY_MAP = {
    "dmca": "critical",
    "sandbox_disabled": "critical",
    "billing_fraud": "critical",
    "maintainer_transfer": "critical",
    "sentiment": "high",
    "source_map_leak": "high",
    "ai_pollution": "medium",
    "version_anomaly": "medium",
}


def nimble_headers():
    return {"Authorization": f"Bearer {NIMBLE_KEY}", "Content-Type": "application/json"}


async def nimble_serp(client, query: str) -> list[dict]:
    if not NIMBLE_KEY:
        return []
    try:
        r = await client.post(
            f"{NIMBLE_BASE}/serp",
            headers=nimble_headers(),
            json={"query": query, "num_results": 5},
            timeout=20.0,
        )
        if r.status_code != 200 or r.json().get("status") != "success":
            return []
        html = r.json()["data"]["html"]
        soup = BeautifulSoup(html, "html.parser")
        results = []
        for item in soup.select("li.b_algo")[:5]:
            title_el = item.select_one("h2 a")
            snippet_el = item.select_one(".b_caption p, p")
            cite_el = item.select_one("cite")
            if title_el:
                url = cite_el.get_text(strip=True) if cite_el else ""
                if url and not url.startswith("http"):
                    url = "https://" + url
                results.append({
                    "title": title_el.get_text(strip=True),
                    "url": url,
                    "snippet": snippet_el.get_text(strip=True) if snippet_el else "",
                })
        return results
    except Exception as e:
        print(f"[Nimble] SERP error: {e}")
        return []


async def stage1_nimble_crawl() -> list[dict]:
    """Stage 1: Concurrent Nimble WSA searches."""
    print("[Stage 1] Nimble WSA crawl starting...")
    raw_events = []
    now = datetime.now(timezone.utc).isoformat()

    async with httpx.AsyncClient() as client:
        tasks = [nimble_serp(client, query) for _, query in SEARCH_QUERIES]
        results = await asyncio.gather(*tasks, return_exceptions=True)

    for i, res in enumerate(results):
        signal_type = SEARCH_QUERIES[i][0]
        if isinstance(res, list):
            for r in res:
                raw_events.append({
                    "id": str(uuid.uuid4()),
                    "signal_type": signal_type,
                    "title": r.get("title", ""),
                    "url": r.get("url", ""),
                    "snippet": r.get("snippet", "")[:300],
                    "crawled_at": now,
                    "source": "Nimble SERP WSA",
                })

    print(f"[Stage 1] Collected {len(raw_events)} raw signals from Nimble")
    return raw_events


def stage2_dbt_transform(raw_events: list[dict]) -> list[dict]:
    """Stage 2: dbt-style scoring and classification (scored_signals model)."""
    print("[Stage 2] dbt transform: scoring signals...")
    scored = []
    seen = set()

    for event in raw_events:
        sig_type = event.get("signal_type", "version_anomaly")
        severity = SEVERITY_MAP.get(sig_type, "medium")
        risk_score = {"critical": 82, "high": 58, "medium": 32, "low": 12}.get(severity, 20)

        snippet_lower = event.get("snippet", "").lower()
        high_confidence = any(kw in snippet_lower for kw in [
            "dmca", "takedown", "malicious", "backdoor", "trojan",
            "burnout", "abandon", "stepping down", "cannot continue",
            "supply chain", "compromised", "vulnerability", "cve",
            "source map", "unobfuscated", "sandbox", "isolation",
        ])
        if not high_confidence:
            risk_score = max(10, risk_score - 20)

        dedup_key = sig_type + event.get("title", "")[:40]
        if dedup_key in seen:
            continue
        seen.add(dedup_key)

        scored.append({
            **event,
            "severity": severity,
            "risk_score": risk_score,
            "high_confidence": high_confidence,
            "transformed_at": datetime.now(timezone.utc).isoformat(),
        })

    scored.sort(key=lambda x: -x["risk_score"])
    print(f"[Stage 2] Scored {len(scored)} unique signals (after dedup)")
    return scored


async def stage3_ai_analysis(scored_signals: list[dict]) -> str:
    """Stage 3: Claude AI synthesizes threat intelligence summary."""
    if not ANTHROPIC_KEY:
        print("[Stage 3] No Anthropic key — using template summary")
        critical = [s for s in scored_signals if s["severity"] == "critical"]
        return (
            f"Pipeline detected {len(scored_signals)} signals including "
            f"{len(critical)} critical-severity events. "
            f"Top threats: {', '.join(s['signal_type'] for s in scored_signals[:3])}. "
            f"Review the signal feed for detailed findings."
        )

    print("[Stage 3] Calling Claude AI for threat synthesis...")
    signal_summary = "\n".join(
        f"[{s['severity'].upper()}] {s['signal_type']}: {s['title']} — {s['snippet'][:150]}"
        for s in scored_signals[:8]
    )

    try:
        import anthropic
        client = anthropic.Anthropic(api_key=ANTHROPIC_KEY)
        msg = client.messages.create(
            model="claude-opus-4-8",
            max_tokens=300,
            messages=[{
                "role": "user",
                "content": (
                    "You are a supply chain security analyst. "
                    "Summarize these live threat signals in 2-3 sentences for a security dashboard. "
                    "Be specific and actionable:\n\n" + signal_summary
                ),
            }],
        )
        summary = msg.content[0].text.strip()
        print(f"[Stage 3] AI summary generated ({len(summary)} chars)")
        return summary
    except Exception as e:
        print(f"[Stage 3] Claude error: {e}")
        return f"Automated analysis: {len(scored_signals)} signals detected across {len(set(s['signal_type'] for s in scored_signals))} threat categories."


def stage4_persist(scored_signals: list[dict], ai_summary: str, run_id: str) -> dict:
    """Stage 4: Persist results to Tower lakehouse (local fallback)."""
    print("[Stage 4] Persisting to Tower lakehouse...")

    report = {
        "run_id": run_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "total_signals": len(scored_signals),
        "critical_count": sum(1 for s in scored_signals if s["severity"] == "critical"),
        "high_count": sum(1 for s in scored_signals if s["severity"] == "high"),
        "threat_level": (
            "critical" if any(s["severity"] == "critical" for s in scored_signals)
            else "high" if any(s["severity"] == "high" for s in scored_signals)
            else "medium"
        ),
        "ai_summary": ai_summary,
        "signals": scored_signals,
    }

    # Write to Tower-accessible path
    import tempfile, pathlib
    out_dir = pathlib.Path(tempfile.gettempdir()) / "signal_repairs_lakehouse"
    out_dir.mkdir(exist_ok=True)
    out_file = out_dir / f"report_{run_id}.json"
    with open(out_file, "w") as f:
        json.dump(report, f, indent=2)

    print(f"[Stage 4] Report saved: {out_file}")
    return report


async def run_pipeline() -> dict:
    """Main Tower entrypoint — runs on schedule every 15 minutes."""
    run_id = str(uuid.uuid4())[:8]
    start = datetime.now(timezone.utc)
    print(f"\n{'='*60}")
    print(f"  Signal.repairs Pipeline Run {run_id}")
    print(f"  {start.strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print(f"{'='*60}\n")

    raw = await stage1_nimble_crawl()
    scored = stage2_dbt_transform(raw)
    summary = await stage3_ai_analysis(scored)
    report = stage4_persist(scored, summary, run_id)

    elapsed = (datetime.now(timezone.utc) - start).total_seconds()
    print(f"\n✓ Pipeline complete in {elapsed:.1f}s")
    print(f"  Threat level: {report['threat_level'].upper()}")
    print(f"  Signals: {report['total_signals']} ({report['critical_count']} critical)")
    print(f"  Summary: {summary[:100]}...")

    return report


if __name__ == "__main__":
    asyncio.run(run_pipeline())
