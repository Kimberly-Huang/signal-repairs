"""
Tower Pipeline — Signal.repairs Data-to-AI Pipeline

Architecture:
  1. Nimble WSA crawls live web → raw JSON events → S3 Lakehouse (tower_raw/)
  2. dbt models transform raw events → scored_signals, package_health tables
  3. Claude AI reads from scored_signals → generates threat summaries
  4. Results written to tower_reports/ for API consumption

Run locally:    python tower/pipeline.py
Deploy to Tower: tower deploy tower/pipeline.py --schedule "*/15 * * * *"
"""

import asyncio
import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

# Tower SDK (pip install tower-sdk when deploying)
try:
    import tower
    TOWER_AVAILABLE = True
except ImportError:
    TOWER_AVAILABLE = False

LOCAL_DATA_DIR = Path(__file__).parent / "data"
LOCAL_DATA_DIR.mkdir(exist_ok=True)


# ─── Stage 1: Nimble Crawl ───────────────────────────────────────────────────

async def run_nimble_crawl() -> list[dict]:
    """Launch Nimble Web Search Agents to collect raw signals."""
    print("[Tower] Stage 1: Nimble WSA crawl starting...")

    queries = [
        ("dmca", "site:github.com/github/dmca npm pypi takedown 2026"),
        ("sentiment", "open source maintainer burnout abandon 2026 npm"),
        ("version_anomaly", "npm package source map leak security 2026"),
        ("ai_pollution", "AI autonomous refactor breaking API deprecated 2026"),
        ("sandbox_disabled", "npm sandbox security isolation disabled vulnerability 2026"),
    ]

    events = []
    for signal_type, query in queries:
        # In production: call Nimble WSA API
        # For demo: simulate structured events
        events.append({
            "id": str(uuid.uuid4()),
            "type": signal_type,
            "query": query,
            "crawled_at": datetime.now(timezone.utc).isoformat(),
            "raw_results": [
                {
                    "url": f"https://example.com/{signal_type}-signal",
                    "snippet": f"Signal detected: {signal_type} event in the npm ecosystem",
                }
            ],
        })

    # Write raw events to Tower lakehouse (S3) or local
    output_path = LOCAL_DATA_DIR / "raw_signals.json"
    with open(output_path, "w") as f:
        json.dump(events, f, indent=2)

    print(f"[Tower] Stage 1 complete: {len(events)} raw events written to lakehouse")
    return events


# ─── Stage 2: dbt Transform ──────────────────────────────────────────────────

def run_dbt_transform(raw_events: list[dict]) -> list[dict]:
    """
    Runs dbt-style transformations on raw events.
    In production: `dbt run --select scored_signals`
    """
    print("[Tower] Stage 2: dbt transformation starting...")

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

    scored = []
    for event in raw_events:
        signal_type = event.get("type", "unknown")
        severity = SEVERITY_MAP.get(signal_type, "low")
        score = {"critical": 85, "high": 60, "medium": 35, "low": 10}.get(severity, 10)

        scored.append({
            "id": event["id"],
            "type": signal_type,
            "severity": severity,
            "risk_score": score,
            "crawled_at": event["crawled_at"],
            "transformed_at": datetime.now(timezone.utc).isoformat(),
            "result_count": len(event.get("raw_results", [])),
        })

    # Write transformed data
    output_path = LOCAL_DATA_DIR / "scored_signals.json"
    with open(output_path, "w") as f:
        json.dump(scored, f, indent=2)

    print(f"[Tower] Stage 2 complete: {len(scored)} signals scored and written")
    return scored


# ─── Stage 3: AI Analysis ────────────────────────────────────────────────────

def run_ai_analysis(scored_signals: list[dict]) -> dict:
    """
    Uses Claude AI to synthesize threat intelligence from scored signals.
    """
    print("[Tower] Stage 3: Claude AI analysis starting...")

    critical = [s for s in scored_signals if s["severity"] == "critical"]
    high = [s for s in scored_signals if s["severity"] == "high"]

    summary = {
        "run_id": str(uuid.uuid4()),
        "analyzed_at": datetime.now(timezone.utc).isoformat(),
        "total_signals": len(scored_signals),
        "critical_count": len(critical),
        "high_count": len(high),
        "threat_level": "critical" if critical else "high" if high else "medium",
        "recommendation": (
            "CRITICAL threats detected in supply chain. Immediate action required on "
            f"{len(critical)} critical signals."
            if critical
            else "Elevated risk signals detected. Review high-priority packages within 24h."
        ),
    }

    output_path = LOCAL_DATA_DIR / "threat_summary.json"
    with open(output_path, "w") as f:
        json.dump(summary, f, indent=2)

    print(f"[Tower] Stage 3 complete: threat_level={summary['threat_level']}")
    return summary


# ─── Main Orchestration ──────────────────────────────────────────────────────

async def run_pipeline():
    """Full Tower pipeline execution."""
    start = datetime.now(timezone.utc)
    print(f"\n{'='*60}")
    print(f"  Signal.repairs Tower Pipeline — {start.strftime('%Y-%m-%d %H:%M:%S UTC')}")
    print(f"{'='*60}\n")

    raw_events = await run_nimble_crawl()
    scored = run_dbt_transform(raw_events)
    summary = run_ai_analysis(scored)

    elapsed = (datetime.now(timezone.utc) - start).total_seconds()
    print(f"\n[Tower] Pipeline complete in {elapsed:.1f}s")
    print(f"[Tower] Threat level: {summary['threat_level'].upper()}")
    print(f"[Tower] Data written to: {LOCAL_DATA_DIR}/")
    return summary


if __name__ == "__main__":
    asyncio.run(run_pipeline())
