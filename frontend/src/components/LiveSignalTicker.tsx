"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface Signal {
  type: string;
  pkg: string;
  msg: string;
}

const TYPE_COLORS: Record<string, string> = {
  dmca: "text-danger",
  sentiment: "text-orange-400",
  version_anomaly: "text-warning",
  ai_pollution: "text-purple-400",
  sandbox_disabled: "text-danger",
  billing_fraud: "text-orange-400",
};

const TYPE_ICONS: Record<string, string> = {
  dmca: "⚖️",
  sentiment: "💔",
  version_anomaly: "📦",
  ai_pollution: "🤖",
  sandbox_disabled: "🛡️",
  billing_fraud: "💸",
};

export function LiveSignalTicker({ signals }: { signals: Signal[] }) {
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIdx((i) => (i + 1) % signals.length);
        setVisible(true);
      }, 300);
    }, 4000);
    return () => clearInterval(interval);
  }, [signals.length]);

  const current = signals[idx];

  return (
    <div className="bg-surface-2 border-b border-border px-6 py-2 flex items-center gap-4">
      <div className="flex items-center gap-2 shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse" />
        <span className="text-xs font-mono text-muted uppercase tracking-wider">Live Signals</span>
      </div>
      <div className="h-4 w-px bg-border" />
      <div
        className={cn(
          "flex items-center gap-3 flex-1 min-w-0 transition-opacity duration-300",
          visible ? "opacity-100" : "opacity-0"
        )}
      >
        <span className="text-sm">{TYPE_ICONS[current.type]}</span>
        <span className={cn("text-xs font-mono font-semibold shrink-0", TYPE_COLORS[current.type])}>
          {current.type.toUpperCase().replace("_", "-")}
        </span>
        <span className="text-xs font-mono text-accent shrink-0">[{current.pkg}]</span>
        <span className="text-xs text-muted truncate">{current.msg}</span>
      </div>
      <div className="text-xs font-mono text-muted shrink-0">
        {new Date().toLocaleTimeString()}
      </div>
    </div>
  );
}
