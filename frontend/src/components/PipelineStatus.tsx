"use client";

import { Globe, Database, Cpu, Zap, CheckCircle, Loader } from "lucide-react";
import type { PipelineStatus as TPipelineStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "nimble_crawl", icon: Globe, label: "Nimble WSA", sub: "Web crawl" },
  { key: "tower_ingest", icon: Database, label: "Tower Lakehouse", sub: "S3 ingest" },
  { key: "dbt_transform", icon: Cpu, label: "dbt Pipeline", sub: "Transform" },
  { key: "ai_analysis", icon: Zap, label: "Claude AI", sub: "Analysis" },
] as const;

export function PipelineStatus({ status }: { status: TPipelineStatus }) {
  return (
    <div className="flex items-center gap-6 py-2.5 overflow-x-auto">
      {STEPS.map((step, i) => {
        const state = status[step.key];
        return (
          <div key={step.key} className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  "w-6 h-6 rounded flex items-center justify-center",
                  state === "completed" ? "bg-accent/10 border border-accent/30" :
                  state === "running" ? "bg-info/10 border border-info/30" :
                  "bg-surface-2 border border-border"
                )}
              >
                {state === "running" ? (
                  <Loader className="w-3.5 h-3.5 text-info animate-spin" />
                ) : state === "completed" ? (
                  <CheckCircle className="w-3.5 h-3.5 text-accent" />
                ) : (
                  <step.icon className="w-3.5 h-3.5 text-muted" />
                )}
              </div>
              <div>
                <div className={cn(
                  "text-xs font-mono font-semibold",
                  state === "completed" ? "text-accent" :
                  state === "running" ? "text-info" :
                  "text-muted"
                )}>
                  {step.label}
                </div>
                <div className="text-xs text-muted/60 font-mono">{step.sub}</div>
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div className={cn(
                "w-8 h-px",
                state === "completed" ? "bg-accent/30" : "bg-border"
              )} />
            )}
          </div>
        );
      })}
      <div className="ml-auto text-xs font-mono text-muted shrink-0">
        Last run: {new Date(status.last_run).toLocaleTimeString()}
      </div>
    </div>
  );
}
