export type RiskLevel = "critical" | "high" | "medium" | "low" | "safe";

export interface DependencySignal {
  type:
    | "dmca"
    | "sentiment"
    | "version_anomaly"
    | "source_map_leak"
    | "sandbox_disabled"
    | "billing_fraud"
    | "maintainer_transfer"
    | "ai_pollution";
  severity: RiskLevel;
  title: string;
  description: string;
  detected_at: string;
  source: string;
  evidence?: string;
}

export interface DependencyRisk {
  name: string;
  version: string;
  latest_version: string;
  ecosystem: "npm" | "pypi";
  risk_level: RiskLevel;
  risk_score: number;
  signals: DependencySignal[];
  weekly_downloads: number;
  days_since_update: number;
  maintainer_count: number;
  has_source_map_leak: boolean;
  is_deprecated: boolean;
  alternative?: string;
  alternative_reason?: string;
  license: string;
  repository_url?: string;
  open_issues?: number;
}

export interface AnalysisReport {
  id: string;
  created_at: string;
  project_name: string;
  ecosystem: "npm" | "pypi" | "mixed";
  total_dependencies: number;
  risk_summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    safe: number;
  };
  overall_score: number;
  overall_risk: RiskLevel;
  dependencies: DependencyRisk[];
  live_signals: DependencySignal[];
  ai_summary: string;
  repair_actions: RepairAction[];
  pipeline_status: PipelineStatus;
}

export interface RepairAction {
  id: string;
  type: "upgrade" | "replace" | "pin" | "mirror" | "remove";
  package: string;
  action: string;
  command?: string;
  priority: "immediate" | "soon" | "monitor";
  reason: string;
}

export interface PipelineStatus {
  nimble_crawl: "running" | "completed" | "pending";
  tower_ingest: "running" | "completed" | "pending";
  dbt_transform: "running" | "completed" | "pending";
  ai_analysis: "running" | "completed" | "pending";
  last_run: string;
}

export interface LiveSignal {
  id: string;
  timestamp: string;
  type: DependencySignal["type"];
  severity: RiskLevel;
  package?: string;
  message: string;
  source: string;
}
