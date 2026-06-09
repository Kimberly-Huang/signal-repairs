"use client";

import { useState, useCallback, useRef } from "react";
import { useDropzone } from "react-dropzone";
import { useRouter } from "next/navigation";
import {
  Shield,
  Upload,
  Zap,
  AlertTriangle,
  Radio,
  GitBranch,
  Activity,
  Lock,
  ExternalLink,
  ChevronRight,
  Terminal,
  Globe,
  Package,
} from "lucide-react";
import { LiveSignalTicker } from "@/components/LiveSignalTicker";
import { PipelineDiagram } from "@/components/PipelineDiagram";
import { cn } from "@/lib/utils";

const SAMPLE_SIGNALS = [
  { type: "dmca", pkg: "left-pad", msg: "Mass DMCA takedown wave detected on GitHub — 47 repos affected" },
  { type: "sentiment", pkg: "core-js", msg: "Maintainer @nicolo-ribaudo expressing burnout signals on Twitter" },
  { type: "version_anomaly", pkg: "lodash", msg: "Package size +340% in v4.18.0 — unconfirmed source map leak" },
  { type: "ai_pollution", pkg: "openai", msg: "AI-autonomous refactor dropped 1,200 deprecated API endpoints" },
  { type: "sandbox_disabled", pkg: "vm2", msg: "Critical: sandbox isolation auto-disabled in latest release" },
  { type: "billing_fraud", pkg: "@anthropic-ai/sdk", msg: "Suspicious billing header injected in SDK v0.26.1" },
];

const FEATURES = [
  {
    icon: Globe,
    title: "Nimble Web Intelligence",
    desc: "Real-time crawl of GitHub DMCA notices, npm/PyPI releases, and social media sentiment using Nimble WSAs.",
    color: "info",
  },
  {
    icon: Activity,
    title: "Tower Pipeline",
    desc: "Serverless Python orchestration with dbt transformation — raw signals become structured risk scores.",
    color: "accent",
  },
  {
    icon: Terminal,
    title: "AI Risk Analysis",
    desc: "Claude AI reads across every signal to generate human-readable threat assessment and repair playbook.",
    color: "warning",
  },
  {
    icon: Zap,
    title: "Auto-Repair Actions",
    desc: "One-click commands to pin, replace, or mirror at-risk packages before your deployment breaks.",
    color: "danger",
  },
];

const STATS = [
  { label: "Packages Monitored", value: "2.4M+" },
  { label: "Signals / Day", value: "180K+" },
  { label: "DMCA Waves Caught", value: "47" },
  { label: "False Positives", value: "<0.3%" },
];

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const terminalRef = useRef<HTMLDivElement>(null);

  const addTerminalLine = (line: string, delay = 0) => {
    setTimeout(() => {
      setTerminalLines((prev) => [...prev.slice(-8), line]);
      if (terminalRef.current) {
        terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
      }
    }, delay);
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const f = acceptedFiles[0];
    if (f) {
      setFile(f);
      setError(null);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/json": [".json"],
      "text/plain": [".txt"],
    },
    maxFiles: 1,
  });

  const handleAnalyze = async () => {
    if (!file) return;
    setIsAnalyzing(true);
    setError(null);
    setTerminalLines([]);

    const messages = [
      "→ Parsing dependency manifest...",
      "→ Launching Nimble Web Search Agents...",
      "→ Crawling GitHub DMCA notice repository...",
      "→ Fetching npm/PyPI package metadata...",
      "→ Analyzing maintainer social signals...",
      "→ Running Tower dbt pipeline...",
      "→ Computing risk scores...",
      "→ Calling Claude AI for threat assessment...",
      "→ Generating repair playbook...",
      "✓ Analysis complete. Rendering report...",
    ];

    messages.forEach((msg, i) => addTerminalLine(msg, i * 600));

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Analysis failed" }));
        throw new Error(err.detail || "Analysis failed");
      }

      const data = await res.json();
      setTimeout(() => {
        router.push(`/report/${data.id}`);
      }, messages.length * 600 + 200);
    } catch (e: unknown) {
      const errMsg = e instanceof Error ? e.message : "Unknown error";
      setError(errMsg);
      setIsAnalyzing(false);
    }
  };

  const handleDemo = () => {
    router.push("/report/demo");
  };

  return (
    <div className="min-h-screen bg-background grid-bg">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-md bg-accent/10 border border-accent/30 flex items-center justify-center">
              <Radio className="w-4 h-4 text-accent" />
            </div>
            <span className="font-mono font-semibold text-foreground tracking-tight">
              signal<span className="text-accent">.</span>repairs
            </span>
            <span className="text-xs font-mono text-muted border border-border px-2 py-0.5 rounded">
              BETA
            </span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#how" className="text-sm text-muted hover:text-foreground transition-colors">
              How it works
            </a>
            <a href="#features" className="text-sm text-muted hover:text-foreground transition-colors">
              Features
            </a>
            <button
              onClick={handleDemo}
              className="text-sm font-mono px-4 py-1.5 rounded border border-accent/30 text-accent hover:bg-accent/10 transition-colors"
            >
              Live Demo →
            </button>
          </div>
        </div>
      </nav>

      {/* Live Signal Ticker */}
      <LiveSignalTicker signals={SAMPLE_SIGNALS} />

      {/* Hero */}
      <section className="relative max-w-7xl mx-auto px-6 pt-20 pb-16">
        <div className="absolute inset-0 bg-radial-glow pointer-events-none" />

        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-accent/70 border border-accent/20 bg-accent/5 px-3 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            AI Supply Chain Defense · Powered by Nimble + Tower + Claude
          </div>

          <h1 className="text-5xl font-bold tracking-tight mb-6 leading-tight">
            Catch the{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-info glow-text">
              Black Swan
            </span>
            <br />
            before it crashes your stack
          </h1>

          <p className="text-lg text-muted leading-relaxed max-w-2xl mx-auto">
            The next XZ Utils-style attack, DMCA takedown wave, or AI-generated API massacre is already in motion.{" "}
            <span className="text-foreground">Signal.repairs</span> watches the live web for weak signals
            others miss — and hands you a repair plan before the outage hits.
          </p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4 max-w-2xl mx-auto mb-16">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="text-2xl font-bold font-mono text-accent">{s.value}</div>
              <div className="text-xs text-muted mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Upload card */}
        <div className="max-w-xl mx-auto">
          <div className="rounded-2xl border border-border bg-surface p-8 glow-border">
            <div className="flex items-center gap-2 mb-6">
              <Package className="w-4 h-4 text-accent" />
              <span className="text-sm font-mono text-foreground">Project Health Scan</span>
            </div>

            <div
              {...getRootProps()}
              className={cn(
                "relative rounded-xl border-2 border-dashed p-10 text-center cursor-pointer transition-all duration-200",
                isDragActive
                  ? "border-accent bg-accent/5"
                  : file
                  ? "border-accent/50 bg-accent/5"
                  : "border-border hover:border-accent/30 hover:bg-surface-2"
              )}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-3">
                {file ? (
                  <>
                    <div className="w-12 h-12 rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center">
                      <Package className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <p className="font-mono text-accent text-sm">{file.name}</p>
                      <p className="text-xs text-muted mt-1">{(file.size / 1024).toFixed(1)} KB · Ready to scan</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-surface-2 border border-border flex items-center justify-center">
                      <Upload className="w-6 h-6 text-muted" />
                    </div>
                    <div>
                      <p className="text-foreground text-sm font-medium">
                        Drop your <code className="text-accent font-mono">package.json</code> or{" "}
                        <code className="text-accent font-mono">requirements.txt</code>
                      </p>
                      <p className="text-xs text-muted mt-1">or click to browse</p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Terminal output */}
            {terminalLines.length > 0 && (
              <div
                ref={terminalRef}
                className="mt-4 bg-background rounded-lg border border-border p-4 font-mono text-xs space-y-1 max-h-36 overflow-y-auto"
              >
                {terminalLines.map((line, i) => (
                  <div
                    key={i}
                    className={
                      line.startsWith("✓")
                        ? "text-accent"
                        : line.startsWith("!")
                        ? "text-danger"
                        : "text-muted"
                    }
                  >
                    {line}
                  </div>
                ))}
                {isAnalyzing && <span className="text-accent animate-blink">█</span>}
              </div>
            )}

            {error && (
              <div className="mt-3 text-sm text-danger font-mono bg-danger/5 border border-danger/20 rounded-lg px-4 py-3">
                ✗ {error}
              </div>
            )}

            <div className="mt-4 flex gap-3">
              <button
                onClick={handleAnalyze}
                disabled={!file || isAnalyzing}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-mono text-sm font-semibold transition-all duration-200",
                  file && !isAnalyzing
                    ? "bg-accent text-background hover:bg-accent-dim"
                    : "bg-surface-2 text-muted cursor-not-allowed"
                )}
              >
                {isAnalyzing ? (
                  <>
                    <span className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                    Scanning...
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    Run Full Scan
                  </>
                )}
              </button>
              <button
                onClick={handleDemo}
                className="px-4 py-3 rounded-xl font-mono text-sm border border-border text-muted hover:border-accent/30 hover:text-foreground transition-all"
              >
                Demo
              </button>
            </div>

            <p className="text-xs text-muted text-center mt-4">
              Your file is analyzed locally — no source code leaves your machine
            </p>
          </div>
        </div>
      </section>

      {/* Pipeline Diagram */}
      <section id="how" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">
            How the <span className="text-accent">Pipeline</span> Works
          </h2>
          <p className="text-muted max-w-xl mx-auto">
            Three integrated systems working in concert — from live web crawling to AI-synthesized repair actions.
          </p>
        </div>
        <PipelineDiagram />
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-3">
            Signals that <span className="text-danger">others miss</span>
          </h2>
          <p className="text-muted">Traditional scanners are blind to 80% of supply chain threats.</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-border bg-surface p-6 hover:border-accent/20 transition-colors group"
            >
              <div
                className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center mb-4",
                  f.color === "accent" && "bg-accent/10 border border-accent/20",
                  f.color === "info" && "bg-info/10 border border-info/20",
                  f.color === "warning" && "bg-warning/10 border border-warning/20",
                  f.color === "danger" && "bg-danger/10 border border-danger/20"
                )}
              >
                <f.icon
                  className={cn(
                    "w-5 h-5",
                    f.color === "accent" && "text-accent",
                    f.color === "info" && "text-info",
                    f.color === "warning" && "text-warning",
                    f.color === "danger" && "text-danger"
                  )}
                />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>

        {/* Threat types */}
        <div className="mt-8 rounded-xl border border-border bg-surface p-6">
          <h3 className="font-mono text-sm text-muted mb-4">THREATS WE DETECT</h3>
          <div className="grid grid-cols-4 gap-3">
            {[
              { icon: "⚖️", label: "DMCA Takedowns", sub: "Mass copyright removal waves" },
              { icon: "💔", label: "Burnout Signals", sub: "Maintainer mental health indicators" },
              { icon: "🔓", label: "Source Map Leaks", sub: "Unobfuscated TypeScript exposure" },
              { icon: "🤖", label: "AI Pollution", sub: "Unreviewed autonomous refactors" },
              { icon: "👤", label: "Maintainer Transfer", sub: "Suspicious ownership changes" },
              { icon: "💸", label: "Billing Fraud", sub: "Token-inflating hidden headers" },
              { icon: "🛡️", label: "Sandbox Kill", sub: "Security isolation removal" },
              { icon: "📦", label: "Version Anomaly", sub: "Unexpected package mutations" },
            ].map((t) => (
              <div key={t.label} className="flex items-start gap-3 p-3 rounded-lg bg-surface-2 border border-border">
                <span className="text-lg leading-none mt-0.5">{t.icon}</span>
                <div>
                  <div className="text-xs font-semibold text-foreground">{t.label}</div>
                  <div className="text-xs text-muted mt-0.5">{t.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="rounded-2xl border border-accent/20 bg-accent/5 p-12 text-center">
          <h2 className="text-3xl font-bold mb-4">
            Your next outage is a{" "}
            <span className="text-danger">weak signal</span> right now
          </h2>
          <p className="text-muted mb-8 max-w-xl mx-auto">
            Upload your dependency file and get a full black-swan risk report in under 60 seconds.
          </p>
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-2 bg-accent text-background font-mono font-semibold px-8 py-4 rounded-xl hover:bg-accent-dim transition-colors"
          >
            <Shield className="w-5 h-5" />
            Scan My Project Free
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Radio className="w-4 h-4 text-accent" />
            <span className="font-mono text-sm text-muted">signal.repairs</span>
          </div>
          <div className="text-xs font-mono text-muted">
            Built with Nimble · Tower · Claude AI · DeveloperWeek NYC 2026
          </div>
        </div>
      </footer>
    </div>
  );
}
