/*
 * Design: Bioluminescent Data — Organic Futurism
 * Pattern Detail: Full view of a discovered pattern with trace replay,
 * Q-table visualization, and JSON export for transfer learning.
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, Link } from "wouter";
import {
  ArrowLeft, Download, Play, Pause, RotateCcw,
  Brain, Sparkles, TrendingUp, Zap, Map, Table2,
  Copy, CheckCircle, GraduationCap, Clock, Coins, HelpCircle,
} from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

const STAT_TIPS: Record<string, string> = {
  "Efficiency": "How well the agent was performing when this pattern was discovered. Higher = better quality pattern.",
  "Environment": "Which simulation environment this pattern was discovered in (Maze, Sorting, Obstacle, or Coordination).",
  "Discoverer": "The AI agent that discovered this pattern during simulation.",
  "Discovered": "When this pattern was first discovered.",
  "Price": "Simulated marketplace price in $SURGE tokens. Based on efficiency, Q-table size, and demand.",
  "Q-States": "Number of unique situations the agent has learned about. More states = more comprehensive knowledge.",
};
import { toast } from "sonner";
import {
  getPatternById,
  exportPatternJSON,
  type DiscoveredPattern,
  type QEntry,
  type TraceEntry,
} from "@/lib/patternStore";

const typeColors: Record<string, string> = {
  Navigation: "oklch(0.85 0.18 192)",
  Memory: "oklch(0.65 0.22 285)",
  Optimization: "oklch(0.78 0.16 75)",
  Strategy: "oklch(0.7 0.18 150)",
  Transfer: "oklch(0.7 0.15 50)",
};

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ---- Trace Replay Canvas ----
function TraceReplay({ trace, mazeConfig }: { trace: TraceEntry[]; mazeConfig?: { cols: number; rows: number } }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [playing, setPlaying] = useState(false);
  const [frame, setFrame] = useState(0);
  const playingRef = useRef(false);
  const frameRef = useRef(0);

  const cols = mazeConfig?.cols || 32;
  const rows = mazeConfig?.rows || 22;
  const cell = 14;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = cols * cell;
    canvas.height = rows * cell;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = "oklch(0.04 0.005 280)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid lines
    ctx.strokeStyle = "rgba(255,255,255,0.03)";
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= cols; x++) {
      ctx.beginPath();
      ctx.moveTo(x * cell, 0);
      ctx.lineTo(x * cell, rows * cell);
      ctx.stroke();
    }
    for (let y = 0; y <= rows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * cell);
      ctx.lineTo(cols * cell, y * cell);
      ctx.stroke();
    }

    // Draw trace up to current frame
    const currentFrame = frameRef.current;
    const visibleTrace = trace.slice(0, currentFrame + 1);

    if (visibleTrace.length > 1) {
      // Trail with gradient
      for (let i = 1; i < visibleTrace.length; i++) {
        const alpha = 0.1 + (i / visibleTrace.length) * 0.5;
        const reward = visibleTrace[i].reward;
        const color = reward > 0
          ? `rgba(0, 240, 255, ${alpha})`
          : `rgba(255, 100, 150, ${alpha * 0.5})`;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(visibleTrace[i - 1].x * cell + cell / 2, visibleTrace[i - 1].y * cell + cell / 2);
        ctx.lineTo(visibleTrace[i].x * cell + cell / 2, visibleTrace[i].y * cell + cell / 2);
        ctx.stroke();
      }
    }

    // Draw start marker
    if (trace.length > 0) {
      ctx.fillStyle = "rgba(100, 255, 180, 0.5)";
      ctx.beginPath();
      ctx.arc(trace[0].x * cell + cell / 2, trace[0].y * cell + cell / 2, cell / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(100, 255, 180, 0.9)";
      ctx.font = "bold 8px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("S", trace[0].x * cell + cell / 2, trace[0].y * cell + cell / 2);
    }

    // Draw current position
    if (currentFrame < trace.length) {
      const pos = trace[currentFrame];
      // Glow
      ctx.fillStyle = "rgba(0, 240, 255, 0.15)";
      ctx.beginPath();
      ctx.arc(pos.x * cell + cell / 2, pos.y * cell + cell / 2, cell, 0, Math.PI * 2);
      ctx.fill();
      // Core
      ctx.fillStyle = "rgba(0, 240, 255, 0.9)";
      ctx.beginPath();
      ctx.arc(pos.x * cell + cell / 2, pos.y * cell + cell / 2, cell / 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw goal
    ctx.fillStyle = "rgba(245, 158, 11, 0.3)";
    ctx.beginPath();
    ctx.arc((cols - 2) * cell + cell / 2, (rows - 2) * cell + cell / 2, cell, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(245, 158, 11, 0.9)";
    ctx.beginPath();
    ctx.arc((cols - 2) * cell + cell / 2, (rows - 2) * cell + cell / 2, cell / 2.5, 0, Math.PI * 2);
    ctx.fill();
  }, [trace, cols, rows, cell]);

  useEffect(() => {
    draw();
  }, [draw, frame]);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      if (frameRef.current < trace.length - 1) {
        frameRef.current++;
        setFrame(frameRef.current);
      } else {
        setPlaying(false);
        playingRef.current = false;
      }
    }, 30);
    return () => clearInterval(interval);
  }, [playing, trace.length]);

  const togglePlay = () => {
    if (frameRef.current >= trace.length - 1) {
      frameRef.current = 0;
      setFrame(0);
    }
    playingRef.current = !playingRef.current;
    setPlaying(!playing);
  };

  const resetReplay = () => {
    playingRef.current = false;
    setPlaying(false);
    frameRef.current = 0;
    setFrame(0);
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Map className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
        <span className="font-display text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
          Trace Replay
        </span>
        <span className="ml-auto font-mono text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>
          Step {frame + 1} / {trace.length}
        </span>
      </div>
      <div className="rounded-lg overflow-hidden mb-3" style={{ background: "oklch(0.04 0.005 280)" }}>
        <canvas ref={canvasRef} className="w-full" style={{ imageRendering: "pixelated" }} />
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={togglePlay}
          className="px-3 py-1.5 rounded-md text-xs font-display font-medium flex items-center gap-1.5"
          style={{
            background: playing ? "oklch(0.85 0.18 192 / 0.15)" : "oklch(0.85 0.18 192 / 0.2)",
            color: "oklch(0.85 0.18 192)",
            border: "1px solid oklch(0.85 0.18 192 / 0.3)",
          }}
        >
          {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {playing ? "Pause" : "Play"}
        </button>
        <button
          onClick={resetReplay}
          className="px-3 py-1.5 rounded-md text-xs font-display font-medium flex items-center gap-1.5"
          style={{
            background: "oklch(0.15 0.015 280)",
            color: "oklch(0.6 0.02 250)",
            border: "1px solid oklch(0.2 0.02 280)",
          }}
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
        {/* Scrubber */}
        <input
          type="range"
          min={0}
          max={trace.length - 1}
          value={frame}
          onChange={(e) => {
            const v = parseInt(e.target.value);
            frameRef.current = v;
            setFrame(v);
          }}
          className="flex-1 accent-cyan-400 h-1"
        />
      </div>
    </div>
  );
}

// ---- Q-Table Heatmap ----
function QTableView({ qTable }: { qTable: QEntry[] }) {
  const [sortBy, setSortBy] = useState<"visits" | "value">("visits");
  const sorted = [...qTable].sort((a, b) =>
    sortBy === "visits" ? b.visits - a.visits : b.value - a.value
  );
  const top = sorted.slice(0, 40);
  const maxVisits = Math.max(...top.map((e) => e.visits), 1);
  const maxValue = Math.max(...top.map((e) => Math.abs(e.value)), 0.01);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Table2 className="w-4 h-4" style={{ color: "oklch(0.65 0.22 285)" }} />
        <span className="font-display text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
          Q-Table ({qTable.length} states)
        </span>
        <div className="ml-auto flex gap-1">
          {(["visits", "value"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSortBy(s)}
              className="px-2 py-0.5 rounded text-[10px] font-mono"
              style={{
                background: sortBy === s ? "oklch(0.65 0.22 285 / 0.15)" : "oklch(0.15 0.015 280)",
                color: sortBy === s ? "oklch(0.65 0.22 285)" : "oklch(0.5 0.02 250)",
              }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[10px] font-mono">
          <thead>
            <tr style={{ color: "oklch(0.5 0.02 250)" }}>
              <th className="text-left py-1 px-2"><Tooltip><TooltipTrigger asChild><span className="cursor-help border-b border-dotted" style={{ borderColor: "oklch(0.25 0.01 250)" }}>State</span></TooltipTrigger><TooltipContent style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Encoded representation of the situation the agent was in.</TooltipContent></Tooltip></th>
              <th className="text-left py-1 px-2"><Tooltip><TooltipTrigger asChild><span className="cursor-help border-b border-dotted" style={{ borderColor: "oklch(0.25 0.01 250)" }}>Action</span></TooltipTrigger><TooltipContent style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>The action the agent took in this state (e.g., direction to move).</TooltipContent></Tooltip></th>
              <th className="text-right py-1 px-2"><Tooltip><TooltipTrigger asChild><span className="cursor-help border-b border-dotted" style={{ borderColor: "oklch(0.25 0.01 250)" }}>Q-Value</span></TooltipTrigger><TooltipContent className="max-w-[200px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Expected future reward for taking this action. Higher = better choice.</TooltipContent></Tooltip></th>
              <th className="text-right py-1 px-2"><Tooltip><TooltipTrigger asChild><span className="cursor-help border-b border-dotted" style={{ borderColor: "oklch(0.25 0.01 250)" }}>Visits</span></TooltipTrigger><TooltipContent style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>How many times the agent encountered this state-action pair.</TooltipContent></Tooltip></th>
              <th className="py-1 px-2 w-20"><Tooltip><TooltipTrigger asChild><span className="cursor-help border-b border-dotted" style={{ borderColor: "oklch(0.25 0.01 250)" }}>Intensity</span></TooltipTrigger><TooltipContent style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Visual indicator of relative importance (by visits or value).</TooltipContent></Tooltip></th>
            </tr>
          </thead>
          <tbody>
            {top.map((entry, i) => {
              const intensity = sortBy === "visits"
                ? entry.visits / maxVisits
                : Math.abs(entry.value) / maxValue;
              return (
                <tr
                  key={i}
                  className="border-t"
                  style={{ borderColor: "oklch(0.15 0.015 280)" }}
                >
                  <td className="py-1.5 px-2" style={{ color: "oklch(0.7 0.015 250)" }}>
                    {entry.state}
                  </td>
                  <td className="py-1.5 px-2">
                    <span
                      className="px-1.5 py-0.5 rounded"
                      style={{
                        background: "oklch(0.85 0.18 192 / 0.1)",
                        color: "oklch(0.85 0.18 192)",
                      }}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td
                    className="py-1.5 px-2 text-right"
                    style={{
                      color: entry.value >= 0 ? "oklch(0.7 0.18 150)" : "oklch(0.65 0.2 25)",
                    }}
                  >
                    {entry.value.toFixed(3)}
                  </td>
                  <td className="py-1.5 px-2 text-right" style={{ color: "oklch(0.65 0.22 285)" }}>
                    {entry.visits}
                  </td>
                  <td className="py-1.5 px-2">
                    <div
                      className="h-2 rounded-full"
                      style={{ background: "oklch(0.15 0.015 280)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${intensity * 100}%`,
                          background: entry.value >= 0
                            ? `oklch(0.85 0.18 192 / ${0.3 + intensity * 0.7})`
                            : `oklch(0.65 0.2 25 / ${0.3 + intensity * 0.7})`,
                        }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {qTable.length > 40 && (
        <p className="text-[10px] mt-2 text-center" style={{ color: "oklch(0.4 0.015 250)" }}>
          Showing top 40 of {qTable.length} states
        </p>
      )}
    </div>
  );
}

// ---- Main Component ----
export default function PatternDetail() {
  const params = useParams<{ id: string }>();
  const [pattern, setPattern] = useState<DiscoveredPattern | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"replay" | "qtable" | "export">("replay");

  useEffect(() => {
    if (params.id) {
      const p = getPatternById(params.id);
      setPattern(p);
      // Default to qtable tab if no trace
      if (p && (!p.trace || p.trace.length === 0) && p.qTable && p.qTable.length > 0) {
        setActiveTab("qtable");
      }
    }
  }, [params.id]);

  const handleExport = () => {
    if (!pattern) return;
    const json = exportPatternJSON(pattern);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${pattern.id}-${pattern.name.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Pattern exported as JSON");
  };

  const handleCopyJSON = () => {
    if (!pattern) return;
    const json = exportPatternJSON(pattern);
    navigator.clipboard.writeText(json);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("JSON copied to clipboard");
  };

  if (!pattern) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "oklch(0.08 0.01 280)" }}>
        <Navigation />
        <div className="text-center">
          <Sparkles className="w-10 h-10 mx-auto mb-4" style={{ color: "oklch(0.3 0.015 250)" }} />
          <h1 className="font-display text-xl font-bold mb-2" style={{ color: "oklch(0.9 0.005 250)" }}>
            Pattern Not Found
          </h1>
          <p className="text-sm mb-4" style={{ color: "oklch(0.5 0.02 250)" }}>
            This pattern may have been cleared or doesn't exist.
          </p>
          <Link href="/marketplace">
            <motion.button
              whileHover={{ scale: 1.05 }}
              className="px-4 py-2 rounded-lg text-sm font-display font-medium"
              style={{
                background: "oklch(0.85 0.18 192 / 0.15)",
                color: "oklch(0.85 0.18 192)",
                border: "1px solid oklch(0.85 0.18 192 / 0.3)",
              }}
            >
              Back to Marketplace
            </motion.button>
          </Link>
        </div>
      </div>
    );
  }

  const typeColor = typeColors[pattern.type] || "oklch(0.5 0 0)";
  const hasTrace = pattern.trace && pattern.trace.length > 0;
  const hasQTable = pattern.qTable && pattern.qTable.length > 0;

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-15" />

      <div className="relative z-10 pt-20 pb-12">
        <div className="container max-w-5xl">
          {/* Back link */}
          <Link href="/marketplace">
            <motion.div
              whileHover={{ x: -3 }}
              className="inline-flex items-center gap-1.5 text-sm mb-6"
              style={{ color: "oklch(0.6 0.02 250)" }}
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Marketplace
            </motion.div>
          </Link>

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span
                  className="text-xs font-mono px-2.5 py-1 rounded"
                  style={{
                    background: `color-mix(in oklch, ${typeColor} 15%, transparent)`,
                    color: typeColor,
                  }}
                >
                  {pattern.type}
                </span>
                <span className="font-mono text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>
                  {pattern.id}
                </span>
                {hasQTable && (
                  <span
                    className="text-[10px] font-mono px-2 py-0.5 rounded flex items-center gap-1"
                    style={{
                      background: "oklch(0.65 0.22 285 / 0.15)",
                      color: "oklch(0.65 0.22 285)",
                      border: "1px solid oklch(0.65 0.22 285 / 0.2)",
                    }}
                  >
                    <GraduationCap className="w-3 h-3" />
                    TRANSFERABLE
                  </span>
                )}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2" style={{ color: "oklch(0.95 0.005 250)" }}>
                {pattern.name}
              </h1>
              <p className="text-sm leading-relaxed max-w-2xl" style={{ color: "oklch(0.55 0.02 250)" }}>
                {pattern.description}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleCopyJSON}
                className="px-3 py-2 rounded-lg text-xs font-display font-medium flex items-center gap-1.5"
                style={{
                  background: "oklch(0.15 0.015 280)",
                  color: "oklch(0.7 0.015 250)",
                  border: "1px solid oklch(0.2 0.02 280)",
                }}
              >
                {copied ? <CheckCircle className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy JSON"}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleExport}
                className="px-3 py-2 rounded-lg text-xs font-display font-medium flex items-center gap-1.5"
                style={{
                  background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                  color: "oklch(0.08 0.01 280)",
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </motion.button>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-8">
            {[
              { label: "Efficiency", value: `${pattern.efficiency}%`, icon: TrendingUp, color: "oklch(0.78 0.16 75)" },
              { label: "Environment", value: pattern.environment, icon: Brain, color: "oklch(0.65 0.22 285)" },
              { label: "Discoverer", value: pattern.discovererAgent, icon: Zap, color: `rgb(${pattern.discovererColor})` },
              { label: "Discovered", value: timeAgo(pattern.discoveredAt), icon: Clock, color: "oklch(0.5 0.02 250)" },
              { label: "Price", value: `${pattern.surgePrice} $SURGE`, icon: Coins, color: "oklch(0.78 0.16 75)" },
              { label: "Q-States", value: hasQTable ? `${pattern.qTable!.length}` : "—", icon: Table2, color: "oklch(0.65 0.22 285)" },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="p-3 rounded-xl"
                  style={{
                    background: "oklch(0.1 0.012 280)",
                    border: "1px solid oklch(0.18 0.02 280)",
                  }}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Icon className="w-3 h-3" style={{ color: stat.color }} />
                    <Tooltip><TooltipTrigger asChild><span className="text-[10px] cursor-help border-b border-dotted" style={{ color: "oklch(0.5 0.02 250)", borderColor: "oklch(0.25 0.01 250)" }}>{stat.label}</span></TooltipTrigger><TooltipContent className="max-w-[200px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>{STAT_TIPS[stat.label] || stat.label}</TooltipContent></Tooltip>
                  </div>
                  <div className="font-display text-sm font-bold truncate" style={{ color: "oklch(0.95 0.005 250)" }}>
                    {stat.value}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Transfer Stats */}
          {pattern.transferStats && (
            <div
              className="p-4 rounded-xl mb-8"
              style={{
                background: "linear-gradient(135deg, oklch(0.1 0.02 285 / 0.3), oklch(0.1 0.012 280))",
                border: "1px solid oklch(0.65 0.22 285 / 0.15)",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <GraduationCap className="w-4 h-4" style={{ color: "oklch(0.65 0.22 285)" }} />
                <span className="font-display text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                  Transfer Learning Stats
                </span>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Source Efficiency</div>
                  <div className="font-display text-lg font-bold" style={{ color: "oklch(0.85 0.18 192)" }}>
                    {pattern.transferStats.sourceEfficiency}%
                  </div>
                </div>
                {pattern.transferStats.transferSuccessRate !== undefined && (
                  <div>
                    <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Transfer Success</div>
                    <div className="font-display text-lg font-bold" style={{ color: "oklch(0.7 0.18 150)" }}>
                      {pattern.transferStats.transferSuccessRate}%
                    </div>
                  </div>
                )}
                {pattern.transferStats.speedupFactor !== undefined && (
                  <div>
                    <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Speedup Factor</div>
                    <div className="font-display text-lg font-bold" style={{ color: "oklch(0.78 0.16 75)" }}>
                      {pattern.transferStats.speedupFactor}x
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-1 mb-6">
            {[
              { key: "replay" as const, label: "Trace Replay", icon: Play, disabled: !hasTrace },
              { key: "qtable" as const, label: "Q-Table", icon: Table2, disabled: !hasQTable },
              { key: "export" as const, label: "Export Preview", icon: Download, disabled: false },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  onClick={() => !tab.disabled && setActiveTab(tab.key)}
                  className="px-4 py-2 rounded-lg text-xs font-display font-medium flex items-center gap-1.5 transition-colors"
                  style={{
                    background: activeTab === tab.key ? "oklch(0.85 0.18 192 / 0.15)" : "oklch(0.12 0.015 280)",
                    color: tab.disabled
                      ? "oklch(0.3 0.015 250)"
                      : activeTab === tab.key
                      ? "oklch(0.85 0.18 192)"
                      : "oklch(0.6 0.02 250)",
                    border: activeTab === tab.key
                      ? "1px solid oklch(0.85 0.18 192 / 0.3)"
                      : "1px solid oklch(0.18 0.02 280)",
                    cursor: tab.disabled ? "not-allowed" : "pointer",
                    opacity: tab.disabled ? 0.5 : 1,
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab Content */}
          <div
            className="rounded-xl p-5"
            style={{
              background: "oklch(0.1 0.012 280)",
              border: "1px solid oklch(0.18 0.02 280)",
            }}
          >
            {activeTab === "replay" && hasTrace && (
              <TraceReplay trace={pattern.trace!} mazeConfig={pattern.mazeConfig} />
            )}
            {activeTab === "replay" && !hasTrace && (
              <div className="text-center py-12">
                <Map className="w-8 h-8 mx-auto mb-3" style={{ color: "oklch(0.3 0.015 250)" }} />
                <p className="text-sm" style={{ color: "oklch(0.5 0.02 250)" }}>
                  No trace data available for this pattern.
                </p>
              </div>
            )}
            {activeTab === "qtable" && hasQTable && (
              <QTableView qTable={pattern.qTable!} />
            )}
            {activeTab === "qtable" && !hasQTable && (
              <div className="text-center py-12">
                <Table2 className="w-8 h-8 mx-auto mb-3" style={{ color: "oklch(0.3 0.015 250)" }} />
                <p className="text-sm" style={{ color: "oklch(0.5 0.02 250)" }}>
                  No Q-table data available for this pattern.
                </p>
              </div>
            )}
            {activeTab === "export" && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-display text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                    Export JSON Preview
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={handleCopyJSON}
                      className="px-2 py-1 rounded text-[10px] font-mono flex items-center gap-1"
                      style={{
                        background: "oklch(0.15 0.015 280)",
                        color: "oklch(0.6 0.02 250)",
                        border: "1px solid oklch(0.2 0.02 280)",
                      }}
                    >
                      {copied ? <CheckCircle className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copied ? "Copied!" : "Copy"}
                    </button>
                    <button
                      onClick={handleExport}
                      className="px-2 py-1 rounded text-[10px] font-mono flex items-center gap-1"
                      style={{
                        background: "oklch(0.85 0.18 192 / 0.15)",
                        color: "oklch(0.85 0.18 192)",
                        border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                      }}
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </button>
                  </div>
                </div>
                <pre
                  className="text-[11px] font-mono leading-relaxed overflow-auto max-h-[500px] p-4 rounded-lg"
                  style={{
                    background: "oklch(0.06 0.008 280)",
                    color: "oklch(0.7 0.015 250)",
                    border: "1px solid oklch(0.15 0.015 280)",
                  }}
                >
                  {exportPatternJSON(pattern)}
                </pre>
              </div>
            )}
          </div>

          {/* Usage Guide */}
          <div
            className="mt-8 p-5 rounded-xl"
            style={{
              background: "oklch(0.1 0.012 280)",
              border: "1px solid oklch(0.18 0.02 280)",
            }}
          >
            <h3 className="font-display text-base font-semibold mb-3" style={{ color: "oklch(0.9 0.005 250)" }}>
              How to Use This Pattern
            </h3>
            <div className="space-y-3 text-xs leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>
              <p>
                <strong style={{ color: "oklch(0.85 0.18 192)" }}>For Transfer Learning:</strong> Load the Q-table entries into your agent.
                For each state your agent encounters, look up the matching state key and execute the recommended action.
                States are encoded as <code className="px-1 py-0.5 rounded" style={{ background: "oklch(0.15 0.015 280)", color: "oklch(0.7 0.015 250)" }}>x,y|walls:UDLR</code> where
                UDLR is a binary string indicating wall presence (1) or absence (0).
              </p>
              <p>
                <strong style={{ color: "oklch(0.65 0.22 285)" }}>For Behavioral Cloning:</strong> Use the trace data to train a supervised learning model.
                Each trace entry contains the agent's position, chosen action, and reward signal.
              </p>
              <p>
                <strong style={{ color: "oklch(0.78 0.16 75)" }}>In the Transfer Arena:</strong> Select this pattern from the simulation page to watch
                taught students use this knowledge against self-taught students in real-time.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
