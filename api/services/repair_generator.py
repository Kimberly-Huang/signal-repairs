"""Generates repair action recommendations based on detected signals."""
import uuid


REPLACE_COMMANDS = {
    "vm2": "npm uninstall vm2 && npm install isolated-vm",
    "event-stream": "npm uninstall event-stream && npm install through2",
    "core-js": "npm install es-shims",
    "request": "npm uninstall request && npm install got",
    "moment": "npm uninstall moment && npm install date-fns",
}


def generate_repairs(dependencies: list[dict]) -> list[dict]:
    actions = []
    seen_packages = set()

    for dep in sorted(dependencies, key=lambda d: -d["risk_score"]):
        name = dep["name"]
        if name in seen_packages:
            continue

        for signal in dep["signals"]:
            sig_type = signal.get("type", "")
            severity = signal.get("severity", "low")

            if sig_type == "sandbox_disabled":
                actions.append({
                    "id": str(uuid.uuid4()),
                    "type": "replace",
                    "package": name,
                    "action": f"Replace {name} with a safe alternative immediately",
                    "command": REPLACE_COMMANDS.get(name, f"npm uninstall {name}"),
                    "priority": "immediate",
                    "reason": signal["description"],
                })
                seen_packages.add(name)
                break

            elif sig_type == "billing_fraud":
                actions.append({
                    "id": str(uuid.uuid4()),
                    "type": "pin",
                    "package": name,
                    "action": f"Pin {name} to last known-safe version",
                    "command": f"npm install {name}@{dep['version'].replace(dep['version'], _prev_version(dep['version']))}",
                    "priority": "immediate",
                    "reason": signal["description"],
                })
                seen_packages.add(name)
                break

            elif sig_type == "maintainer_transfer":
                actions.append({
                    "id": str(uuid.uuid4()),
                    "type": "mirror",
                    "package": name,
                    "action": f"Snapshot private mirror of {name} before potential takedown",
                    "command": f"npm pack {name}@{dep['version']} && aws s3 cp {name.replace('/', '-')}-{dep['version']}.tgz s3://your-registry/mirrors/",
                    "priority": "immediate",
                    "reason": signal["description"],
                })
                seen_packages.add(name)
                break

            elif sig_type == "dmca":
                actions.append({
                    "id": str(uuid.uuid4()),
                    "type": "mirror",
                    "package": name,
                    "action": f"Create offline mirror of {name} before DMCA wave hits your CDN",
                    "command": f"npm pack {name}@{dep['version']}",
                    "priority": "immediate" if severity == "critical" else "soon",
                    "reason": signal["description"],
                })
                seen_packages.add(name)
                break

        if name in seen_packages:
            continue

        # Generic actions based on risk level
        if dep["risk_level"] == "high":
            if dep.get("alternative"):
                actions.append({
                    "id": str(uuid.uuid4()),
                    "type": "replace",
                    "package": name,
                    "action": f"Evaluate migration from {name} to {dep['alternative']}",
                    "command": REPLACE_COMMANDS.get(name),
                    "priority": "soon",
                    "reason": dep.get("alternative_reason", "High-risk signals detected."),
                })
            else:
                actions.append({
                    "id": str(uuid.uuid4()),
                    "type": "pin",
                    "package": name,
                    "action": f"Pin {name} to {dep['version']} and monitor upstream",
                    "command": f"npm install {name}@{dep['version']}",
                    "priority": "soon",
                    "reason": "High risk score — lock version to prevent unexpected upgrades.",
                })
            seen_packages.add(name)

        elif dep["risk_level"] == "medium":
            if dep["version"] != dep["latest_version"]:
                actions.append({
                    "id": str(uuid.uuid4()),
                    "type": "upgrade",
                    "package": name,
                    "action": f"Upgrade {name} to {dep['latest_version']}",
                    "command": f"npm install {name}@{dep['latest_version']}",
                    "priority": "monitor",
                    "reason": f"Running {dep['version']}; {dep['latest_version']} is available with security patches.",
                })
                seen_packages.add(name)

    return actions[:12]  # Cap at 12 actions


def _prev_version(version: str) -> str:
    """Naively compute a previous patch version for pin suggestions."""
    try:
        parts = version.split(".")
        if int(parts[-1]) > 0:
            parts[-1] = str(int(parts[-1]) - 1)
            return ".".join(parts)
    except (ValueError, IndexError):
        pass
    return version
