"use client";

import { AlertTriangle, Package, Shield, TrendingDown, Clock } from "lucide-react";
import type { AnalysisReport } from "@/lib/types";
import { cn, getRiskColor, scoreToLabel } from "@/lib/utils";

function ScoreGauge({ score }: { score: number }) {
  const level = scoreToLabel(score);
  const color =
    score >= 80 ? "#ff3366" : score >= 60 ? "#f97316" : score >= 40 ? "#ffaa00" : score >= 20 ? "#fde047" : "#00ff88";
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-28 h-28 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" width="112" height="112" viewBox="0 0 112 112">
        <circle cx="56" cy="56" r="40" fill="none" stroke="#1a1a24" strokeWidth="8" />
        <circle
          cx="56"
          cy="56"
          r="40"
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.5s ease-out, stroke 0.5s" }}
        />
      </svg>
      <div className="text-center z-10">
        <div className="text-3xl font-bold font-mono" style={{ color }}>{score}</div>
        <div className="text-xs text-muted font-mono uppercase">{level}</div>
      </div>
    </div>
  );
}

export function RiskOverview({ report }: { report: AnalysisReport }) {
  const { risk_summary } = report;
  const total = report.total_dependencies;

  const bars = [
    { label: "Critical", count: risk_summary.critical, color: "bg-danger", pct: (risk_summary.critical / total) * 100 },
    { label: "High", count: risk_summary.high, color: "bg-orange-500", pct: (risk_summary.high / total) * 100 },
    { label: "Medium", count: risk_summary.medium, color: "bg-warning", pct: (risk_summary.medium / total) * 100 },
    { label: "Low", count: risk_summary.low, color: "bg-yellow-300", pct: (risk_summary.low / total) * 100 },
    { label: "Safe", count: risk_summary.safe, color: "bg-accent", pct: (risk_summary.safe / total) * 100 },
  ];

  return (
    <div className="grid grid-cols-3 gap-4 mb-6">
      {/* Score card */}
      <div className="rounded-xl border border-border bg-surface p-6 flex items-center gap-6">
        <ScoreGauge score={report.overall_score} />
        <div>
          <div className="text-xs font-mono text-muted uppercase mb-1">Risk Score</div>
          <div className={cn("text-2xl font-bold font-mono", getRiskColor(report.overall_risk))}>
            {report.overall_risk.toUpperCase()}
          </div>
          <div className="text-xs text-muted mt-1">{report.project_name}</div>
          <div className="text-xs text-muted">{new Date(report.created_at).toLocaleDateString()}</div>
        </div>
      </div>

      {/* Distribution bar */}
      <div className="rounded-xl border border-border bg-surface p-6">
        <div className="text-xs font-mono text-muted uppercase mb-4">Risk Distribution</div>
        <div className="flex h-4 rounded-full overflow-hidden gap-0.5 mb-4">
          {bars.filter((b) => b.count > 0).map((b) => (
            <div
              key={b.label}
              className={cn("risk-bar transition-all", b.color)}
              style={{ width: `${b.pct}%` }}
              title={`${b.label}: ${b.count}`}
            />
          ))}
        </div>
        <div className="space-y-1.5">
          {bars.map((b) => (
            <div key={b.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-sm", b.color)} />
                <span className="text-muted">{b.label}</span>
              </div>
              <span className="font-mono text-foreground">{b.count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick stats */}
      <div className="rounded-xl border border-border bg-surface p-6">
        <div className="text-xs font-mono text-muted uppercase mb-4">Quick Stats</div>
        <div className="space-y-3">
          {[
            {
              icon: Package,
              label: "Total Dependencies",
              value: report.total_dependencies,
              color: "text-info",
            },
            {
              icon: AlertTriangle,
              label: "Immediate Actions",
              value: report.repair_actions.filter((a) => a.priority === "immediate").length,
              color: "text-danger",
            },
            {
              icon: Shield,
              label: "Live Signals",
              value: report.live_signals.length,
              color: "text-warning",
            },
            {
              icon: TrendingDown,
              label: "Deprecated Packages",
              value: report.dependencies.filter((d) => d.is_deprecated).length,
              color: "text-orange-400",
            },
          ].map((s) => (
            <div key={s.label} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <s.icon className={cn("w-3.5 h-3.5", s.color)} />
                <span className="text-xs text-muted">{s.label}</span>
              </div>
              <span className={cn("text-sm font-mono font-bold", s.color)}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
