"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, ExternalLink, AlertTriangle, CheckCircle, Package } from "lucide-react";
import type { DependencyRisk } from "@/lib/types";
import { cn, getRiskBadge, getRiskColor, getSignalIcon, formatNumber } from "@/lib/utils";

function SignalPill({ type, severity }: { type: string; severity: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded font-mono",
        severity === "critical" || severity === "high"
          ? "bg-danger/10 text-danger border border-danger/20"
          : severity === "medium"
          ? "bg-warning/10 text-warning border border-warning/20"
          : "bg-muted/10 text-muted border border-border"
      )}
    >
      {getSignalIcon(type)} {type.replace("_", "-")}
    </span>
  );
}

function DependencyRow({ dep }: { dep: DependencyRisk }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <tr
        className={cn(
          "border-b border-border hover:bg-surface-2/50 cursor-pointer transition-colors",
          dep.risk_level === "critical" && "bg-danger/3"
        )}
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            {expanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-muted shrink-0" />
            )}
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm text-foreground">{dep.name}</span>
                {dep.is_deprecated && (
                  <span className="text-xs px-1.5 py-0.5 bg-orange-500/10 text-orange-400 border border-orange-500/20 rounded font-mono">
                    DEPRECATED
                  </span>
                )}
                {dep.has_source_map_leak && (
                  <span className="text-xs px-1.5 py-0.5 bg-danger/10 text-danger border border-danger/20 rounded font-mono">
                    SRC LEAK
                  </span>
                )}
              </div>
              <div className="text-xs text-muted font-mono mt-0.5">
                v{dep.version}
                {dep.version !== dep.latest_version && (
                  <span className="text-warning"> → {dep.latest_version} available</span>
                )}
              </div>
            </div>
          </div>
        </td>
        <td className="px-4 py-3">
          <span className={cn("text-xs font-mono px-2 py-1 rounded-md", getRiskBadge(dep.risk_level))}>
            {dep.risk_level.toUpperCase()}
          </span>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-1.5">
            <div className="w-16 h-1.5 bg-surface-2 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  dep.risk_score >= 80
                    ? "bg-danger"
                    : dep.risk_score >= 60
                    ? "bg-orange-500"
                    : dep.risk_score >= 40
                    ? "bg-warning"
                    : dep.risk_score >= 20
                    ? "bg-yellow-300"
                    : "bg-accent"
                )}
                style={{ width: `${dep.risk_score}%` }}
              />
            </div>
            <span className="font-mono text-xs text-muted">{dep.risk_score}</span>
          </div>
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap gap-1">
            {dep.signals.slice(0, 2).map((s, i) => (
              <SignalPill key={i} type={s.type} severity={s.severity} />
            ))}
            {dep.signals.length > 2 && (
              <span className="text-xs text-muted font-mono">+{dep.signals.length - 2}</span>
            )}
            {dep.signals.length === 0 && <span className="text-xs text-muted font-mono">—</span>}
          </div>
        </td>
        <td className="px-4 py-3 font-mono text-xs text-muted">
          {formatNumber(dep.weekly_downloads)}/wk
        </td>
        <td className="px-4 py-3 font-mono text-xs text-muted">
          {dep.days_since_update}d ago
        </td>
        <td className="px-4 py-3">
          {dep.license && (
            <span className="text-xs font-mono text-muted border border-border px-1.5 py-0.5 rounded">
              {dep.license}
            </span>
          )}
        </td>
      </tr>

      {expanded && (
        <tr className="border-b border-border bg-surface-2/30">
          <td colSpan={7} className="px-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Signals detail */}
              <div>
                <div className="text-xs font-mono text-muted uppercase mb-2">Detected Signals</div>
                {dep.signals.length === 0 ? (
                  <div className="flex items-center gap-2 text-xs text-accent font-mono">
                    <CheckCircle className="w-3.5 h-3.5" />
                    No signals detected
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dep.signals.map((s, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs">
                        <span className="text-base leading-none mt-0.5">{getSignalIcon(s.type)}</span>
                        <div>
                          <div className={cn("font-semibold font-mono", getRiskColor(s.severity))}>
                            {s.title}
                          </div>
                          <div className="text-muted mt-0.5">{s.description}</div>
                          {s.evidence && (
                            <div className="text-xs font-mono text-muted/60 mt-1 italic">"{s.evidence}"</div>
                          )}
                          <div className="text-muted/50 mt-1">{s.source}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Repair suggestion */}
              <div>
                <div className="text-xs font-mono text-muted uppercase mb-2">Repair Suggestion</div>
                {dep.alternative ? (
                  <div className="bg-accent/5 border border-accent/20 rounded-lg p-3">
                    <div className="text-xs text-accent font-mono font-semibold mb-1">
                      → Replace with: {dep.alternative}
                    </div>
                    <div className="text-xs text-muted">{dep.alternative_reason}</div>
                  </div>
                ) : dep.risk_level === "safe" ? (
                  <div className="bg-accent/5 border border-accent/20 rounded-lg p-3">
                    <div className="text-xs text-accent font-mono">✓ Package is healthy — no action needed</div>
                  </div>
                ) : (
                  <div className="bg-warning/5 border border-warning/20 rounded-lg p-3">
                    <div className="text-xs text-warning font-mono">
                      Pin to v{dep.version} and monitor for upstream changes
                    </div>
                  </div>
                )}

                {dep.repository_url && (
                  <a
                    href={dep.repository_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-muted hover:text-foreground mt-2 font-mono"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink className="w-3 h-3" />
                    Repository
                  </a>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function DependencyTable({
  dependencies,
  condensed = false,
}: {
  dependencies: DependencyRisk[];
  condensed?: boolean;
}) {
  const [sortBy, setSortBy] = useState<"risk_score" | "name" | "days_since_update">("risk_score");
  const [filter, setFilter] = useState<string>("all");

  const filtered = dependencies
    .filter((d) => filter === "all" || d.risk_level === filter)
    .sort((a, b) => {
      if (sortBy === "risk_score") return b.risk_score - a.risk_score;
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return b.days_since_update - a.days_since_update;
    })
    .slice(0, condensed ? 10 : undefined);

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <div className="flex gap-1">
          {["all", "critical", "high", "medium", "low", "safe"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "text-xs font-mono px-3 py-1.5 rounded-lg border transition-colors",
                filter === f
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-border text-muted hover:text-foreground"
              )}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-xs text-muted font-mono">
          Sort:
          {[
            { id: "risk_score", label: "Risk Score" },
            { id: "name", label: "Name" },
            { id: "days_since_update", label: "Age" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setSortBy(s.id as typeof sortBy)}
              className={cn(
                "px-2 py-1 rounded border transition-colors",
                sortBy === s.id
                  ? "border-accent/30 text-accent"
                  : "border-border text-muted hover:text-foreground"
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-border overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-surface">
              <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Package</th>
              <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Risk</th>
              <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Score</th>
              <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Signals</th>
              <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Downloads</th>
              <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">Updated</th>
              <th className="text-left px-4 py-3 text-xs font-mono text-muted uppercase">License</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((dep) => (
              <DependencyRow key={dep.name} dep={dep} />
            ))}
          </tbody>
        </table>
      </div>
      {condensed && dependencies.length > 10 && (
        <p className="text-xs text-muted font-mono text-center mt-3">
          Showing top 10 — switch to Dependencies tab for all {dependencies.length}
        </p>
      )}
    </div>
  );
}
