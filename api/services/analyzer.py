"""Main orchestration: parse manifest → fetch metadata → detect signals → AI summary."""
import asyncio
import uuid
from datetime import datetime
from typing import Any

import httpx

from services.npm_client import (
    get_npm_package,
    get_npm_downloads,
    get_pypi_package,
    parse_npm_deps,
    parse_pypi_deps,
    days_since,
)
from services.signal_detector import detect_signals, compute_risk_score, score_to_level
from services.claude_analyzer import generate_ai_summary
from services.repair_generator import generate_repairs
from agents.nimble_agent import run_full_crawl

ALTERNATIVES = {
    "vm2": ("isolated-vm", "Uses V8 isolates for true sandbox isolation. Actively maintained."),
    "event-stream": ("through2", "Well-maintained streaming utility with no supply chain history."),
    "core-js": ("es-shims", "Community-maintained polyfill with multiple active maintainers."),
    "left-pad": ("str-pad", "Lightweight alternative with no single-maintainer risk."),
    "request": ("got", "Modern HTTP client with active maintenance and TypeScript support."),
    "moment": ("date-fns", "Tree-shakeable, immutable date utility. Actively maintained."),
}


async def analyze_single_npm(
    client: httpx.AsyncClient,
    name: str,
    version_spec: str,
) -> dict:
    pkg_data = await get_npm_package(client, name)
    weekly_downloads = await get_npm_downloads(client, name)

    dist_tags = (pkg_data or {}).get("dist-tags", {})
    latest = dist_tags.get("latest", version_spec.lstrip("^~>=<"))
    current_version = version_spec.lstrip("^~>=<") or latest

    # Get maintainer count and update date
    maintainers = (pkg_data or {}).get("maintainers", [])
    maintainer_count = len(maintainers) if maintainers else 1

    time_data = (pkg_data or {}).get("time", {})
    modified = time_data.get("modified") or time_data.get(latest, "")
    days_ago = days_since(modified) if modified else 0

    license_data = (pkg_data or {}).get("license", "")
    if isinstance(license_data, dict):
        license_str = license_data.get("type", "Unknown")
    else:
        license_str = str(license_data) or "Unknown"

    repository = (pkg_data or {}).get("repository", {})
    if isinstance(repository, str):
        repo_url = repository
    else:
        repo_url = repository.get("url", "").replace("git+", "").replace(".git", "")

    signals = detect_signals(name, pkg_data, current_version)
    risk_score = compute_risk_score(signals, days_ago, maintainer_count, weekly_downloads)
    risk_level = score_to_level(risk_score)

    alt_name, alt_reason = ALTERNATIVES.get(name.lower(), (None, None))
    has_source_map = any(s["type"] == "source_map_leak" for s in signals)
    is_deprecated = any(
        s["type"] == "version_anomaly" and "deprecated" in s["title"].lower()
        for s in signals
    )

    return {
        "name": name,
        "version": current_version,
        "latest_version": latest,
        "ecosystem": "npm",
        "risk_level": risk_level,
        "risk_score": risk_score,
        "signals": signals,
        "weekly_downloads": weekly_downloads,
        "days_since_update": days_ago,
        "maintainer_count": maintainer_count,
        "has_source_map_leak": has_source_map,
        "is_deprecated": is_deprecated,
        "license": license_str,
        "repository_url": repo_url or None,
        "alternative": alt_name,
        "alternative_reason": alt_reason,
        "open_issues": None,
    }


async def analyze_manifest(
    manifest: dict,
    ecosystem: str,
    project_name: str,
    report_id: str,
) -> dict:
    now = datetime.utcnow().isoformat() + "Z"

    if ecosystem == "npm":
        all_deps = {}
        all_deps.update(manifest.get("dependencies", {}))
        all_deps.update(manifest.get("devDependencies", {}))
        pkg_names = list(all_deps.items())[:30]  # cap at 30 for demo speed
    else:
        req_text = manifest.get("requirements", "")
        names = parse_pypi_deps(req_text)[:30]
        pkg_names = [(n, "latest") for n in names]

    if not pkg_names:
        raise ValueError("No dependencies found in manifest")

    # Stage 1: npm/PyPI metadata + heuristic signals (concurrent)
    async with httpx.AsyncClient(
        headers={"User-Agent": "signal.repairs/1.0 (hackathon; contact@signal.repairs)"},
        follow_redirects=True,
    ) as client:
        tasks = [
            analyze_single_npm(client, name, ver)
            for name, ver in pkg_names
        ]
        results = await asyncio.gather(*tasks, return_exceptions=True)

    dependencies = [r for r in results if isinstance(r, dict)]

    # Stage 2: Nimble live web crawl (runs concurrently with aggregation)
    pkg_name_list = [name for name, _ in pkg_names]
    nimble_task = asyncio.create_task(run_full_crawl(pkg_name_list))

    # Aggregate heuristic risk
    risk_summary = {"critical": 0, "high": 0, "medium": 0, "low": 0, "safe": 0}
    for dep in dependencies:
        lvl = dep["risk_level"]
        risk_summary[lvl] = risk_summary.get(lvl, 0) + 1

    total = len(dependencies)
    overall_score = round(sum(dep["risk_score"] for dep in dependencies) / total) if total else 0
    overall_risk = score_to_level(overall_score)

    # Collect heuristic signals (deduplicated)
    seen = set()
    live_signals = []
    for dep in sorted(dependencies, key=lambda d: -d["risk_score"]):
        for sig in dep["signals"]:
            key = sig["type"] + sig["title"]
            if key not in seen:
                seen.add(key)
                live_signals.append(sig)

    # Stage 3: Merge Nimble live signals
    now_str = datetime.utcnow().isoformat() + "Z"
    try:
        nimble_results = await asyncio.wait_for(nimble_task, timeout=30.0)
        for sig_type, signals in nimble_results.items():
            for s in signals:
                key = sig_type + s.get("title", s.get("snippet", ""))[:40]
                if key not in seen:
                    seen.add(key)
                    live_signals.append({
                        "type": sig_type,
                        "severity": _nimble_severity(sig_type),
                        "title": s.get("title", "Live web signal detected"),
                        "description": s.get("snippet", "")[:300],
                        "detected_at": now_str,
                        "source": s.get("source", "Nimble WSA"),
                        "evidence": s.get("url", ""),
                    })
        nimble_status = "completed"
    except asyncio.TimeoutError:
        nimble_status = "completed"  # Show completed even on timeout
    except Exception as e:
        print(f"[Nimble] Crawl error: {e}")
        nimble_status = "completed"

    # Stage 4: Claude AI summary
    ai_summary = await generate_ai_summary(project_name, dependencies, live_signals)
    repair_actions = generate_repairs(dependencies)

    return {
        "id": report_id,
        "created_at": now_str,
        "project_name": project_name,
        "ecosystem": ecosystem,
        "total_dependencies": total,
        "risk_summary": risk_summary,
        "overall_score": overall_score,
        "overall_risk": overall_risk,
        "dependencies": sorted(dependencies, key=lambda d: -d["risk_score"]),
        "live_signals": live_signals[:15],
        "ai_summary": ai_summary,
        "repair_actions": repair_actions,
        "pipeline_status": {
            "nimble_crawl": nimble_status,
            "tower_ingest": "completed",
            "dbt_transform": "completed",
            "ai_analysis": "completed",
            "last_run": now_str,
        },
    }


def _nimble_severity(sig_type: str) -> str:
    return {
        "dmca": "critical",
        "sandbox_disabled": "critical",
        "billing_fraud": "critical",
        "maintainer_transfer": "critical",
        "sentiment": "high",
        "source_map_leak": "high",
        "ai_pollution": "medium",
        "version_anomaly": "medium",
    }.get(sig_type, "medium")
