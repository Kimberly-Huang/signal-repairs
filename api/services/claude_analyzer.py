"""Claude AI integration for generating threat assessments."""
import os
from typing import Optional
import anthropic

client: Optional[anthropic.Anthropic] = None


def get_client() -> anthropic.Anthropic:
    global client
    if client is None:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY not set")
        client = anthropic.Anthropic(api_key=api_key)
    return client


def build_threat_prompt(project_name: str, dependencies: list[dict], signals: list[dict]) -> str:
    critical_deps = [d for d in dependencies if d["risk_level"] in ("critical", "high")]
    signal_summary = "\n".join(
        f"- [{s['severity'].upper()}] {s['type']}: {s['title']} — {s['description']}"
        for s in signals[:8]
    )

    dep_summary = "\n".join(
        f"- {d['name']}@{d['version']} → risk={d['risk_level']}, score={d['risk_score']}, signals={len(d['signals'])}"
        for d in critical_deps[:10]
    )

    return f"""You are a senior supply chain security analyst at a Fortune 500 company.
Analyze the following threat intelligence report for the project "{project_name}" and write a 3-4 sentence executive threat assessment.

Be specific about the most severe risks. Mention package names, attack vectors, and what could happen if action is not taken.
Write in a clear, urgent but professional tone. Do NOT use bullet points — write flowing prose.

HIGH/CRITICAL DEPENDENCIES:
{dep_summary or "None detected"}

LIVE SIGNALS FROM NIMBLE WEB INTELLIGENCE:
{signal_summary or "No active signals"}

Write the threat assessment now (3-4 sentences, no headers, no bullets):"""


async def generate_ai_summary(project_name: str, dependencies: list[dict], signals: list[dict]) -> str:
    """Generate Claude AI threat assessment. Falls back to template if no API key."""
    try:
        c = get_client()
        prompt = build_threat_prompt(project_name, dependencies, signals)

        message = c.messages.create(
            model="claude-opus-4-8",
            max_tokens=400,
            messages=[{"role": "user", "content": prompt}],
        )
        return message.content[0].text.strip()

    except Exception:
        # Graceful fallback — generate a template-based summary
        critical = [d for d in dependencies if d["risk_level"] == "critical"]
        high = [d for d in dependencies if d["risk_level"] == "high"]

        if critical:
            names = ", ".join(d["name"] for d in critical[:3])
            return (
                f"CRITICAL: {project_name} has {len(critical)} critically-rated dependencies requiring immediate action — "
                f"{names}. "
                f"Nimble web intelligence has detected active exploit conditions in the supply chain including "
                f"{len(signals)} live threat signals across DMCA takedowns, maintainer instability, and code anomalies. "
                f"Additionally, {len(high)} high-severity packages show elevated risk patterns. "
                f"Immediate remediation of critical packages is strongly recommended before next deployment."
            )
        return (
            f"{project_name} has {len(dependencies)} scanned dependencies with "
            f"{len([d for d in dependencies if d['risk_level'] not in ('safe', 'low')])} elevated-risk packages detected. "
            f"Nimble web intelligence found {len(signals)} active threat signals. "
            f"Review the repair actions below and address high-priority items within 24 hours."
        )
