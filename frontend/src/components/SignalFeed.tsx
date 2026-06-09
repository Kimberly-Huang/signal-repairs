"use client";

import { useState, useEffect } from "react";
import type { DependencySignal } from "@/lib/types";
import { cn, getRiskBadge, getRiskColor, getSignalIcon } from "@/lib/utils";
import { Radio } from "lucide-react";

const NEW_SIGNALS = [
  {
    type: "dmca" as const,
    severity: "critical" as const,
    title: "GitHub DMCA Wave Detected",
    description: "78 repositories matching your dependency graph taken down in the last 2 hours by automated DMCA script",
    source: "Nimble GitHub Crawler · github.com/github/dmca",
    detected_at: new Date().toISOString(),
    evidence: "Repository node_modules/left-pad cited in 23 takedown notices",
  },
  {
    type: "sentiment" as const,
    severity: "high" as const,
    title: "Core Maintainer Burnout Signal",
    description: "Primary maintainer of @babel/core posted thread indicating consideration of abandonment",
    source: "Nimble Twitter WSA · twitter.com",
    detected_at: new Date(Date.now() - 3600000).toISOString(),
    evidence: '"I have been maintaining this for 9 years with zero compensation. I cannot continue."',
  },
];

export function SignalFeed({ signals }: { signals: DependencySignal[] }) {
  const [liveSignals, setLiveSignals] = useState<DependencySignal[]>(signals);
  const [newCount, setNewCount] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      const sig = NEW_SIGNALS[Math.floor(Math.random() * NEW_SIGNALS.length)];
      setLiveSignals((prev) => [{ ...sig, detected_at: new Date().toISOString() }, ...prev]);
      setNewCount((c) => c + 1);
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-danger animate-pulse" />
          <span className="text-xs font-mono text-muted uppercase">Live Signal Feed</span>
        </div>
        {newCount > 0 && (
          <span className="text-xs font-mono bg-danger/10 text-danger border border-danger/20 px-2 py-0.5 rounded">
            +{newCount} new
          </span>
        )}
        <span className="ml-auto text-xs text-muted font-mono flex items-center gap-1">
          <Radio className="w-3 h-3" />
          Nimble WSA streaming
        </span>
      </div>

      <div className="space-y-3">
        {liveSignals.map((signal, i) => (
          <div
            key={i}
            className={cn(
              "rounded-xl border p-4 transition-all animate-fade-in",
              signal.severity === "critical"
                ? "border-danger/30 bg-danger/5"
                : signal.severity === "high"
                ? "border-orange-500/30 bg-orange-500/5"
                : signal.severity === "medium"
                ? "border-warning/30 bg-warning/5"
                : "border-border bg-surface"
            )}
          >
            <div className="flex items-start gap-3">
              <span className="text-xl leading-none mt-0.5 shrink-0">{getSignalIcon(signal.type)}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className={cn("text-xs font-mono px-2 py-0.5 rounded", getRiskBadge(signal.severity))}>
                    {signal.severity.toUpperCase()}
                  </span>
                  <span className="text-xs font-mono text-muted">
                    {signal.type.replace("_", "-").toUpperCase()}
                  </span>
                  <span className="text-xs text-muted ml-auto font-mono">
                    {new Date(signal.detected_at).toLocaleTimeString()}
                  </span>
                </div>
                <div className={cn("font-semibold text-sm mb-1", getRiskColor(signal.severity))}>
                  {signal.title}
                </div>
                <p className="text-xs text-muted leading-relaxed">{signal.description}</p>
                {signal.evidence && (
                  <div className="mt-2 bg-surface/50 border border-border rounded px-3 py-2 font-mono text-xs text-muted/80 italic">
                    "{signal.evidence}"
                  </div>
                )}
                <div className="mt-2 text-xs text-muted/60 font-mono">↳ {signal.source}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
