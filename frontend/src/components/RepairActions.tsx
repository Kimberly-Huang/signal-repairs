"use client";

import { useState } from "react";
import { Zap, Copy, Check, AlertTriangle, Clock, Eye } from "lucide-react";
import type { RepairAction } from "@/lib/types";
import { cn } from "@/lib/utils";

const PRIORITY_STYLES = {
  immediate: {
    badge: "bg-danger/10 text-danger border-danger/30",
    icon: "text-danger",
    label: "IMMEDIATE",
  },
  soon: {
    badge: "bg-warning/10 text-warning border-warning/30",
    icon: "text-warning",
    label: "SOON",
  },
  monitor: {
    badge: "bg-muted/10 text-muted border-border",
    icon: "text-muted",
    label: "MONITOR",
  },
};

const TYPE_ICONS: Record<string, string> = {
  upgrade: "⬆️",
  replace: "🔄",
  pin: "📌",
  mirror: "🪞",
  remove: "🗑️",
};

function ActionCard({ action }: { action: RepairAction }) {
  const [copied, setCopied] = useState(false);
  const style = PRIORITY_STYLES[action.priority];

  const handleCopy = () => {
    if (action.command) {
      navigator.clipboard.writeText(action.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={cn(
        "rounded-xl border p-5 transition-colors",
        action.priority === "immediate"
          ? "border-danger/30 bg-danger/5"
          : action.priority === "soon"
          ? "border-warning/30 bg-warning/5"
          : "border-border bg-surface"
      )}
    >
      <div className="flex items-start gap-3">
        <span className="text-xl leading-none mt-0.5">{TYPE_ICONS[action.type] || "🔧"}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span
              className={cn(
                "text-xs font-mono px-2 py-0.5 rounded border",
                style.badge
              )}
            >
              {style.label}
            </span>
            <span className="text-xs font-mono text-muted">{action.type.toUpperCase()}</span>
            <span className="text-xs font-mono text-accent ml-1">{action.package}</span>
          </div>

          <div className="font-semibold text-sm text-foreground mb-1">{action.action}</div>
          <p className="text-xs text-muted mb-3">{action.reason}</p>

          {action.command && (
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-background rounded-lg border border-border px-3 py-2 font-mono text-xs text-accent overflow-x-auto">
                <span className="text-muted select-none">$ </span>
                {action.command}
              </div>
              <button
                onClick={handleCopy}
                className={cn(
                  "shrink-0 p-2 rounded-lg border transition-colors",
                  copied
                    ? "border-accent/40 bg-accent/10 text-accent"
                    : "border-border text-muted hover:text-foreground hover:border-accent/20"
                )}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function RepairActions({ actions }: { actions: RepairAction[] }) {
  const immediate = actions.filter((a) => a.priority === "immediate");
  const soon = actions.filter((a) => a.priority === "soon");
  const monitor = actions.filter((a) => a.priority === "monitor");

  return (
    <div className="space-y-6">
      {immediate.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-danger" />
            <h3 className="text-sm font-semibold text-danger font-mono">Immediate Actions ({immediate.length})</h3>
          </div>
          <div className="space-y-3">
            {immediate.map((a) => <ActionCard key={a.id} action={a} />)}
          </div>
        </div>
      )}

      {soon.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Clock className="w-4 h-4 text-warning" />
            <h3 className="text-sm font-semibold text-warning font-mono">Do Soon ({soon.length})</h3>
          </div>
          <div className="space-y-3">
            {soon.map((a) => <ActionCard key={a.id} action={a} />)}
          </div>
        </div>
      )}

      {monitor.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-muted" />
            <h3 className="text-sm font-semibold text-muted font-mono">Monitor ({monitor.length})</h3>
          </div>
          <div className="space-y-3">
            {monitor.map((a) => <ActionCard key={a.id} action={a} />)}
          </div>
        </div>
      )}
    </div>
  );
}
