"use client";

import { Globe, Database, Cpu, Zap, ArrowRight, CheckCircle } from "lucide-react";

const STEPS = [
  {
    id: 1,
    icon: Globe,
    color: "info",
    label: "Nimble WSA",
    title: "Live Web Crawl",
    items: [
      "GitHub DMCA repository",
      "npm / PyPI releases",
      "Twitter / Reddit / Issues",
      "Security advisories",
    ],
  },
  {
    id: 2,
    icon: Database,
    color: "accent",
    label: "Tower Lakehouse",
    title: "S3 Data Lake",
    items: [
      "Raw HTML → structured JSON",
      "dbt transformation models",
      "Sentiment scoring pipeline",
      "Version diff analysis",
    ],
  },
  {
    id: 3,
    icon: Cpu,
    color: "warning",
    label: "Claude AI",
    title: "Threat Intelligence",
    items: [
      "Cross-signal correlation",
      "Risk score computation",
      "Natural language summary",
      "Repair playbook gen",
    ],
  },
  {
    id: 4,
    icon: Zap,
    color: "danger",
    label: "Auto-Repair",
    title: "1-Click Actions",
    items: [
      "Pin to safe version",
      "Replace with alternative",
      "Private mirror snapshot",
      "CI/CD circuit breaker",
    ],
  },
];

const COLOR_MAP = {
  info: { bg: "bg-info/10", border: "border-info/30", text: "text-info", dot: "bg-info" },
  accent: { bg: "bg-accent/10", border: "border-accent/30", text: "text-accent", dot: "bg-accent" },
  warning: { bg: "bg-warning/10", border: "border-warning/30", text: "text-warning", dot: "bg-warning" },
  danger: { bg: "bg-danger/10", border: "border-danger/30", text: "text-danger", dot: "bg-danger" },
};

export function PipelineDiagram() {
  return (
    <div className="flex items-stretch gap-2">
      {STEPS.map((step, i) => {
        const c = COLOR_MAP[step.color as keyof typeof COLOR_MAP];
        return (
          <div key={step.id} className="flex items-center gap-2 flex-1">
            <div className={`flex-1 rounded-xl border ${c.border} ${c.bg} p-5`}>
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-xs font-mono ${c.text} uppercase tracking-wider`}>
                  {step.label}
                </span>
              </div>
              <div
                className={`w-10 h-10 rounded-lg ${c.bg} border ${c.border} flex items-center justify-center mb-4`}
              >
                <step.icon className={`w-5 h-5 ${c.text}`} />
              </div>
              <h3 className="font-semibold text-foreground mb-3 text-sm">{step.title}</h3>
              <ul className="space-y-1.5">
                {step.items.map((item) => (
                  <li key={item} className="flex items-center gap-2 text-xs text-muted">
                    <span className={`w-1 h-1 rounded-full ${c.dot} shrink-0`} />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            {i < STEPS.length - 1 && (
              <ArrowRight className="w-4 h-4 text-muted shrink-0" />
            )}
          </div>
        );
      })}
    </div>
  );
}
