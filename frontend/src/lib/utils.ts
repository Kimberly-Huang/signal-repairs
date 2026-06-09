import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { RiskLevel } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRiskColor(level: RiskLevel): string {
  switch (level) {
    case "critical": return "text-danger";
    case "high": return "text-orange-400";
    case "medium": return "text-warning";
    case "low": return "text-yellow-300";
    case "safe": return "text-accent";
  }
}

export function getRiskBg(level: RiskLevel): string {
  switch (level) {
    case "critical": return "bg-danger/10 border-danger/30";
    case "high": return "bg-orange-500/10 border-orange-500/30";
    case "medium": return "bg-warning/10 border-warning/30";
    case "low": return "bg-yellow-300/10 border-yellow-300/30";
    case "safe": return "bg-accent/10 border-accent/30";
  }
}

export function getRiskBadge(level: RiskLevel): string {
  switch (level) {
    case "critical": return "bg-danger/20 text-danger border border-danger/40";
    case "high": return "bg-orange-500/20 text-orange-400 border border-orange-500/40";
    case "medium": return "bg-warning/20 text-warning border border-warning/40";
    case "low": return "bg-yellow-300/20 text-yellow-300 border border-yellow-300/40";
    case "safe": return "bg-accent/20 text-accent border border-accent/40";
  }
}

export function getSignalIcon(type: string): string {
  const icons: Record<string, string> = {
    dmca: "⚖️",
    sentiment: "💔",
    version_anomaly: "📦",
    source_map_leak: "🔓",
    sandbox_disabled: "🛡️",
    billing_fraud: "💸",
    maintainer_transfer: "👤",
    ai_pollution: "🤖",
  };
  return icons[type] || "⚠️";
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toString();
}

export function scoreToLabel(score: number): RiskLevel {
  if (score >= 80) return "critical";
  if (score >= 60) return "high";
  if (score >= 40) return "medium";
  if (score >= 20) return "low";
  return "safe";
}
