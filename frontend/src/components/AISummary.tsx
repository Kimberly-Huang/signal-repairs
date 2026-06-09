"use client";

import { useState, useEffect } from "react";
import { Cpu } from "lucide-react";

export function AISummary({ summary, projectName }: { summary: string; projectName: string }) {
  const [displayed, setDisplayed] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i >= summary.length) {
        clearInterval(timer);
        setDone(true);
        return;
      }
      setDisplayed(summary.slice(0, i + 1));
      i += 3;
    }, 20);
    return () => clearInterval(timer);
  }, [summary]);

  return (
    <div className="rounded-xl border border-accent/20 bg-accent/5 p-6">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded bg-accent/10 border border-accent/30 flex items-center justify-center">
          <Cpu className="w-3.5 h-3.5 text-accent" />
        </div>
        <span className="text-xs font-mono text-accent uppercase tracking-wider">Claude AI · Threat Assessment</span>
        {!done && <span className="text-xs font-mono text-muted animate-pulse">Generating...</span>}
      </div>
      <p className="text-sm text-foreground/90 leading-relaxed font-mono">
        {displayed}
        {!done && <span className="animate-blink text-accent">█</span>}
      </p>
    </div>
  );
}
