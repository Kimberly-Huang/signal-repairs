"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Shield, AlertTriangle, Radio, ArrowLeft, RefreshCw, Download, Terminal } from "lucide-react";
import { DependencyTable } from "@/components/DependencyTable";
import { RiskOverview } from "@/components/RiskOverview";
import { SignalFeed } from "@/components/SignalFeed";
import { RepairActions } from "@/components/RepairActions";
import { PipelineStatus } from "@/components/PipelineStatus";
import { AISummary } from "@/components/AISummary";
import type { AnalysisReport } from "@/lib/types";
import { DEMO_REPORT } from "@/lib/demo-data";
import { cn } from "@/lib/utils";

export default function ReportPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "dependencies" | "signals" | "repairs">("overview");

  useEffect(() => {
    if (id === "demo") {
      setTimeout(() => {
        setReport(DEMO_REPORT);
        setLoading(false);
      }, 800);
      return;
    }

    fetch(`/api/report/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setReport(data);
        setLoading(false);
      })
      .catch(() => {
        setReport(DEMO_REPORT);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full border-2 border-accent/30 border-t-accent animate-spin mx-auto mb-4" />
          <p className="font-mono text-muted text-sm">Loading threat intelligence report...</p>
        </div>
      </div>
    );
  }

  if (!report) return null;

  const riskColor =
    report.overall_risk === "critical"
      ? "text-danger"
      : report.overall_risk === "high"
      ? "text-orange-400"
      : report.overall_risk === "medium"
      ? "text-warning"
      : "text-accent";

  const TABS = [
    { id: "overview", label: "Overview" },
    { id: "dependencies", label: `Dependencies (${report.total_dependencies})` },
    { id: "signals", label: `Live Signals (${report.live_signals.length})` },
    { id: "repairs", label: `Repair Actions (${report.repair_actions.length})` },
  ] as const;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-surface/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push("/")}
                className="flex items-center gap-2 text-muted hover:text-foreground transition-colors text-sm font-mono"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <div className="h-4 w-px bg-border" />
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-accent" />
                <span className="font-mono font-semibold text-sm">signal.repairs</span>
              </div>
              <span className="text-muted text-sm font-mono">/</span>
              <span className="text-sm font-mono text-foreground">{report.project_name}</span>
            </div>

            <div className="flex items-center gap-3">
              <div className={cn("flex items-center gap-2 font-mono text-sm font-bold", riskColor)}>
                <AlertTriangle className="w-4 h-4" />
                {report.overall_risk.toUpperCase()} RISK
              </div>
              <button className="flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded border border-border text-muted hover:text-foreground hover:border-accent/30 transition-colors">
                <Download className="w-3 h-3" />
                Export
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pipeline status bar */}
      <div className="border-b border-border bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <PipelineStatus status={report.pipeline_status} />
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Risk overview row */}
        <RiskOverview report={report} />

        {/* AI Summary */}
        <AISummary summary={report.ai_summary} projectName={report.project_name} />

        {/* Tabs */}
        <div className="flex gap-1 border-b border-border mb-6 mt-8">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "px-4 py-2.5 text-sm font-mono transition-colors border-b-2 -mb-px",
                activeTab === tab.id
                  ? "border-accent text-accent"
                  : "border-transparent text-muted hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "overview" && (
          <DependencyTable dependencies={report.dependencies} condensed />
        )}
        {activeTab === "dependencies" && (
          <DependencyTable dependencies={report.dependencies} />
        )}
        {activeTab === "signals" && (
          <SignalFeed signals={report.live_signals} />
        )}
        {activeTab === "repairs" && (
          <RepairActions actions={report.repair_actions} />
        )}
      </div>
    </div>
  );
}
