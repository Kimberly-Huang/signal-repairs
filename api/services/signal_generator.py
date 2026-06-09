"""Simulated live signal stream for the /api/signals/live endpoint."""
import random
from datetime import datetime, timedelta


LIVE_SIGNALS = [
    {
        "id": "s1",
        "type": "dmca",
        "severity": "critical",
        "package": "left-pad",
        "message": "Mass DMCA wave: 47 repos removed in last 2h by automated enforcement script",
        "source": "Nimble GitHub DMCA Crawler",
    },
    {
        "id": "s2",
        "type": "sentiment",
        "severity": "high",
        "package": "core-js",
        "message": "Maintainer @nicolo_ribaudo posting burnout signals — 3.2M weekly downloads at risk",
        "source": "Nimble Twitter WSA",
    },
    {
        "id": "s3",
        "type": "version_anomaly",
        "severity": "high",
        "package": "lodash",
        "message": "Package size +340% in v4.18.0 — inline source maps leaking internal build code",
        "source": "Nimble npm Diff Analyzer",
    },
    {
        "id": "s4",
        "type": "ai_pollution",
        "severity": "medium",
        "package": "openai",
        "message": "AI autonomous refactor dropped 1,200 API endpoints — 14 affect your dep chain",
        "source": "Nimble GitHub Release Crawler",
    },
    {
        "id": "s5",
        "type": "sandbox_disabled",
        "severity": "critical",
        "package": "vm2",
        "message": "CRITICAL: IsolationContext replaced with no-op stub — sandbox is nonfunctional",
        "source": "Nimble npm Diff Analyzer",
    },
    {
        "id": "s6",
        "type": "billing_fraud",
        "severity": "high",
        "package": "@anthropic-ai/sdk",
        "message": "x-token-boost header injected in v0.26.1 — inflating API billing by ~15%",
        "source": "Nimble npm Diff Analyzer",
    },
    {
        "id": "s7",
        "type": "maintainer_transfer",
        "severity": "critical",
        "package": "event-stream",
        "message": "Repo ownership transferred to unknown account 'rightcore2024' — XZ Utils pattern",
        "source": "Nimble GitHub Activity Monitor",
    },
]


def get_live_signals() -> list[dict]:
    now = datetime.utcnow()
    signals = []
    for i, s in enumerate(LIVE_SIGNALS):
        ts = (now - timedelta(minutes=i * 17 + random.randint(0, 10))).isoformat() + "Z"
        signals.append({**s, "timestamp": ts})
    return signals
