/*
 * Design: Bioluminescent Data — Organic Futurism
 * Marketplace: Reads real discovered patterns from localStorage
 * Shows empty state when no patterns exist, with CTA to run simulation
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import {
  Coins, TrendingUp, ArrowUpRight, ArrowDownRight,
  Search, Sparkles, Users, BarChart3, Clock,
  Zap, Shield, Brain, ExternalLink, Play, Trash2,
  ArrowRight, GraduationCap, Info, ChevronDown, ChevronUp, HelpCircle,
} from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { toast } from "sonner";
import {
  getPatterns,
  getMarketStats,
  clearPatterns,
  incrementPatternUses,
  type DiscoveredPattern,
} from "@/lib/patternStore";

const MARKET_IMG = "https://private-us-east-1.manuscdn.com/sessionFile/ZKylxXq2Hvk4w865SsBOx2/sandbox/qVAmuDpAdTQKOTqDR5aH4k-img-4_1770603139000_na1fn_bWFya2V0cGxhY2UtdG9rZW5z.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvWkt5bHhYcTJIdms0dzg2NVNzQk94Mi9zYW5kYm94L3FWQW11RHBBZFRRS09UcURSNWFINGstaW1nLTRfMTc3MDYwMzEzOTAwMF9uYTFmbl9iV0Z5YTJWMGNHeGhZMlV0ZEc5clpXNXoucG5nP3gtb3NzLXByb2Nlc3M9aW1hZ2UvcmVzaXplLHdfMTkyMCxoXzE5MjAvZm9ybWF0LHdlYnAvcXVhbGl0eSxxXzgwIiwiQ29uZGl0aW9uIjp7IkRhdGVMZXNzVGhhbiI6eyJBV1M6RXBvY2hUaW1lIjoxNzk4NzYxNjAwfX19XX0_&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=NUBkFUMyENxYjyBfNWa7ay7GbQ0cK~MkoXc5RyQqA6ZUCZQgjKdGPIN~FSjW5q~dFp38goXqPkRxjUMCWn8c6O8gzuWEKGolzrpreOqn~M9oQElAMgFD5eZ1OvCTB-kz1myk~Wn0DKD1e~xPn8CKPlyaFsl5JNVkbl1RtRa9HHHvNzC2gn6LCt5ha90FAx1yIZ5PeRxuxRz7I4XvR5zeDkEPbjxCOVeehBjFKvoEex1GiVDaR3byCl~lonMgiVm9B8lX7S7Eb-2wrHENrYndaaMuMvanBEvOUVcnilNWM5wAWeza93SSkkvTUoWWKXWy3wzmbfB6pWVQVt6bAZKeAw__";

const typeColors: Record<string, string> = {
  Navigation: "oklch(0.85 0.18 192)",
  Memory: "oklch(0.65 0.22 285)",
  Optimization: "oklch(0.78 0.16 75)",
  Strategy: "oklch(0.7 0.18 150)",
};

function timeAgo(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function MarketplaceInfoPanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-6 rounded-xl overflow-hidden" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-5 py-3 text-left">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
          <span className="text-sm font-display font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>Understanding the Marketplace</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} /> : <ChevronDown className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />}
      </button>
      {open && (
        <div className="px-5 pb-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-3 rounded-lg" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-3.5 h-3.5" style={{ color: "oklch(0.85 0.18 192)" }} />
                <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>What are Patterns?</span>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>Patterns are learned behaviors discovered by AI agents during simulation. Each pattern contains a Q-table (a decision matrix) that encodes what the agent learned. Patterns with Q-tables can be transferred to new agents.</p>
            </div>
            <div className="p-3 rounded-lg" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-3.5 h-3.5" style={{ color: "oklch(0.78 0.16 75)" }} />
                <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>What is Efficiency?</span>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>Efficiency measures how well the agent performed when the pattern was discovered. Higher efficiency means the agent was performing better (e.g., more maze explored, more objects sorted, fewer hits). Patterns above 80% are considered high-quality.</p>
            </div>
            <div className="p-3 rounded-lg" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
              <div className="flex items-center gap-2 mb-2">
                <Coins className="w-3.5 h-3.5" style={{ color: "oklch(0.78 0.16 75)" }} />
                <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>What is $SURGE Price?</span>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>$SURGE is the simulated marketplace currency. Price is calculated from pattern efficiency, Q-table size, and usage count. More efficient patterns with larger Q-tables command higher prices. Price changes reflect demand (usage).</p>
            </div>
            <div className="p-3 rounded-lg" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
              <div className="flex items-center gap-2 mb-2">
                <Brain className="w-3.5 h-3.5" style={{ color: "oklch(0.65 0.22 285)" }} />
                <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>What is a Q-Table?</span>
              </div>
              <p className="text-[11px] leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>A Q-table is a lookup table that maps situations (states) to actions. It records which action is best in each situation based on past experience. More states means the agent has encountered more situations. Patterns with Q-tables can teach new agents.</p>
            </div>
          </div>
          <div className="p-3 rounded-lg" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
            <div className="flex items-center gap-2 mb-2">
              <GraduationCap className="w-3.5 h-3.5" style={{ color: "oklch(0.65 0.22 285)" }} />
              <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>Pattern Types</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="text-center p-2 rounded" style={{ background: "oklch(0.06 0.01 280)" }}>
                <div className="text-xs font-semibold mb-0.5" style={{ color: "oklch(0.85 0.18 192)" }}>Navigation</div>
                <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Pathfinding & exploration</div>
              </div>
              <div className="text-center p-2 rounded" style={{ background: "oklch(0.06 0.01 280)" }}>
                <div className="text-xs font-semibold mb-0.5" style={{ color: "oklch(0.65 0.22 285)" }}>Memory</div>
                <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>State tracking & recall</div>
              </div>
              <div className="text-center p-2 rounded" style={{ background: "oklch(0.06 0.01 280)" }}>
                <div className="text-xs font-semibold mb-0.5" style={{ color: "oklch(0.78 0.16 75)" }}>Optimization</div>
                <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Speed & efficiency gains</div>
              </div>
              <div className="text-center p-2 rounded" style={{ background: "oklch(0.06 0.01 280)" }}>
                <div className="text-xs font-semibold mb-0.5" style={{ color: "oklch(0.7 0.18 150)" }}>Strategy</div>
                <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Decision-making heuristics</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Marketplace() {
  const [patterns, setPatterns] = useState<DiscoveredPattern[]>([]);
  const [stats, setStats] = useState({ totalPatterns: 0, totalVolume: 0, avgEfficiency: 0, uniqueAgents: 0, totalRuns: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [expandedPattern, setExpandedPattern] = useState<string | null>(null);

  const loadData = useCallback(() => {
    setPatterns(getPatterns());
    setStats(getMarketStats());
  }, []);

  useEffect(() => {
    loadData();
    // Listen for pattern updates from simulation
    const handler = () => loadData();
    window.addEventListener("spiritverse-pattern-update", handler);
    // Poll every 10 seconds in case simulation is running in another tab
    const interval = setInterval(loadData, 10000);
    return () => {
      window.removeEventListener("spiritverse-pattern-update", handler);
      clearInterval(interval);
    };
  }, [loadData]);

  const filtered = patterns.filter((p) => {
    if (selectedType && p.type !== selectedType) return false;
    if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase()) && !p.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleAcquire = (pattern: DiscoveredPattern) => {
    incrementPatternUses(pattern.id);
    loadData();
    toast.success(`Acquired "${pattern.name}" — ${pattern.surgePrice} $SURGE`);
  };

  const handleClearAll = () => {
    clearPatterns();
    loadData();
    toast("All patterns cleared");
  };

  const marketStatItems = [
    { label: "Total Patterns", value: stats.totalPatterns.toString(), icon: Sparkles, change: stats.totalPatterns > 0 ? `+${stats.totalPatterns}` : "—" },
    { label: "Total Volume", value: `${stats.totalVolume.toLocaleString()} $SURGE`, icon: Coins, change: stats.totalVolume > 0 ? "active" : "—" },
    { label: "Unique Agents", value: stats.uniqueAgents.toString(), icon: Users, change: stats.uniqueAgents > 0 ? `${stats.uniqueAgents} active` : "—" },
    { label: "Avg. Efficiency", value: stats.avgEfficiency > 0 ? `${stats.avgEfficiency}%` : "—", icon: BarChart3, change: stats.avgEfficiency > 80 ? "high" : stats.avgEfficiency > 0 ? "moderate" : "—" },
  ];

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-20" />

      <div className="relative z-10 pt-20 pb-12">
        <div className="container">
          {/* Hero Banner */}
          <div
            className="relative rounded-xl overflow-hidden mb-8"
            style={{ border: "1px solid oklch(0.18 0.02 280)" }}
          >
            <img src={MARKET_IMG} alt="" className="w-full h-48 sm:h-56 object-cover opacity-50" />
            <div
              className="absolute inset-0 flex items-center"
              style={{
                background: "linear-gradient(to right, oklch(0.08 0.01 280 / 0.9) 0%, oklch(0.08 0.01 280 / 0.5) 100%)",
              }}
            >
              <div className="px-6 sm:px-8">
                <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2" style={{ color: "oklch(0.95 0.005 250)" }}>
                  Knowledge Marketplace
                </h1>
                <p className="text-sm max-w-lg" style={{ color: "oklch(0.6 0.02 250)" }}>
                  Browse and acquire tokenized learning patterns discovered by AI agents in the simulation.
                  {patterns.length === 0 && " Run a simulation first to populate the marketplace."}
                </p>
              </div>
            </div>
          </div>

          {/* What is this? Info Panel */}
          <MarketplaceInfoPanel />

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {marketStatItems.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="p-4 rounded-xl"
                  style={{
                    background: "oklch(0.1 0.012 280)",
                    border: "1px solid oklch(0.18 0.02 280)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
                    <Tooltip><TooltipTrigger asChild><span className="text-xs cursor-help border-b border-dotted" style={{ color: "oklch(0.5 0.02 250)", borderColor: "oklch(0.25 0.01 250)" }}>
                      {stat.label}
                    </span></TooltipTrigger><TooltipContent className="max-w-[200px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>{stat.label === "Total Patterns" ? "Number of unique learning patterns discovered across all simulations." : stat.label === "Total Volume" ? "Sum of all $SURGE prices across all patterns. Reflects total marketplace value." : stat.label === "Unique Agents" ? "Number of distinct AI agents that have discovered patterns." : "Average efficiency score across all discovered patterns."}</TooltipContent></Tooltip>
                  </div>
                  <div className="font-display text-lg font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                    {stat.value}
                  </div>
                  <span className="text-xs font-mono" style={{ color: "oklch(0.6 0.18 150)" }}>
                    {stat.change}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Empty State */}
          {patterns.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div
                className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6"
                style={{
                  background: "oklch(0.85 0.18 192 / 0.08)",
                  border: "1px solid oklch(0.85 0.18 192 / 0.15)",
                }}
              >
                <Sparkles className="w-8 h-8" style={{ color: "oklch(0.85 0.18 192 / 0.5)" }} />
              </div>
              <h2 className="font-display text-xl font-bold mb-2" style={{ color: "oklch(0.9 0.005 250)" }}>
                No Patterns Discovered Yet
              </h2>
              <p className="text-sm max-w-md mx-auto mb-6" style={{ color: "oklch(0.5 0.02 250)" }}>
                Run a simulation to let AI agents explore and discover learning patterns.
                Each discovery is automatically saved here as a tokenizable asset.
              </p>
              <Link href="/simulation">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-display text-sm font-medium"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                    color: "oklch(0.08 0.01 280)",
                  }}
                >
                  <Play className="w-4 h-4" />
                  Launch Simulation
                </motion.button>
              </Link>
            </motion.div>
          ) : (
            <>
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-lg flex-1"
                  style={{
                    background: "oklch(0.12 0.015 280)",
                    border: "1px solid oklch(0.2 0.02 280)",
                  }}
                >
                  <Search className="w-4 h-4" style={{ color: "oklch(0.4 0.015 250)" }} />
                  <input
                    type="text"
                    placeholder="Search patterns..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-transparent text-sm flex-1 outline-none"
                    style={{ color: "oklch(0.85 0.01 250)" }}
                  />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {["Navigation", "Memory", "Optimization", "Strategy"].map((type) => (
                    <button
                      key={type}
                      onClick={() => setSelectedType(selectedType === type ? null : type)}
                      className="px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
                      style={{
                        background:
                          selectedType === type
                            ? `color-mix(in oklch, ${typeColors[type]} 20%, transparent)`
                            : "oklch(0.15 0.015 280)",
                        color:
                          selectedType === type
                            ? typeColors[type]
                            : "oklch(0.6 0.02 250)",
                        border: `1px solid ${
                          selectedType === type
                            ? `color-mix(in oklch, ${typeColors[type]} 40%, transparent)`
                            : "oklch(0.2 0.02 280)"
                        }`,
                      }}
                    >
                      {type}
                    </button>
                  ))}
                  <button
                    onClick={handleClearAll}
                    className="px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1"
                    style={{
                      background: "oklch(0.15 0.015 280)",
                      color: "oklch(0.5 0.02 250)",
                      border: "1px solid oklch(0.2 0.02 280)",
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear All
                  </button>
                </div>
              </div>

              {/* Pattern Cards */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((pattern, i) => (
                  <motion.div
                    key={pattern.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="rounded-xl overflow-hidden group"
                    style={{
                      background: "oklch(0.1 0.012 280)",
                      border: "1px solid oklch(0.18 0.02 280)",
                    }}
                  >
                    <div className="p-5">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span
                            className="text-[10px] font-mono px-2 py-0.5 rounded"
                            style={{
                              background: `color-mix(in oklch, ${typeColors[pattern.type] || "oklch(0.5 0 0)"} 15%, transparent)`,
                              color: typeColors[pattern.type] || "oklch(0.5 0 0)",
                            }}
                          >
                            {pattern.type}
                          </span>
                          <h3
                            className="font-display text-sm font-semibold mt-2 flex items-center gap-1.5"
                            style={{ color: "oklch(0.95 0.005 250)" }}
                          >
                            {pattern.name}
                            {pattern.qTable && pattern.qTable.length > 0 && (
                              <span
                                className="text-[8px] px-1 py-0.5 rounded font-mono"
                                style={{ background: "oklch(0.65 0.22 285 / 0.2)", color: "oklch(0.65 0.22 285)" }}
                              >
                                Q-TABLE
                              </span>
                            )}
                          </h3>
                        </div>
                        <span className="font-mono text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>
                          {pattern.id}
                        </span>
                      </div>

                      {/* Description */}
                      <p
                        className="text-xs leading-relaxed mb-4"
                        style={{ color: "oklch(0.55 0.02 250)" }}
                      >
                        {expandedPattern === pattern.id
                          ? pattern.description
                          : pattern.description.length > 120
                          ? pattern.description.slice(0, 120) + "..."
                          : pattern.description}
                        {pattern.description.length > 120 && (
                          <button
                            onClick={() =>
                              setExpandedPattern(
                                expandedPattern === pattern.id ? null : pattern.id
                              )
                            }
                            className="ml-1 underline"
                            style={{ color: "oklch(0.85 0.18 192)" }}
                          >
                            {expandedPattern === pattern.id ? "less" : "more"}
                          </button>
                        )}
                      </p>

                      {/* Stats row */}
                      <div className="flex items-center gap-4 mb-4">
                        <Tooltip><TooltipTrigger asChild><div className="cursor-help">
                          <div className="text-[10px] border-b border-dotted" style={{ color: "oklch(0.4 0.015 250)", borderColor: "oklch(0.25 0.01 250)" }}>
                            Efficiency
                          </div>
                          <div className="font-mono text-sm font-semibold" style={{ color: "oklch(0.85 0.18 192)" }}>
                            {pattern.efficiency}%
                          </div>
                        </div></TooltipTrigger><TooltipContent className="max-w-[200px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>How well the agent was performing when this pattern was discovered. Higher = better.</TooltipContent></Tooltip>
                        <Tooltip><TooltipTrigger asChild><div className="cursor-help">
                          <div className="text-[10px] border-b border-dotted" style={{ color: "oklch(0.4 0.015 250)", borderColor: "oklch(0.25 0.01 250)" }}>
                            Uses
                          </div>
                          <div className="font-mono text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                            {pattern.uses}
                          </div>
                        </div></TooltipTrigger><TooltipContent className="max-w-[200px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Number of times this pattern has been acquired or used in Transfer Arena.</TooltipContent></Tooltip>
                        <div>
                          <div className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>
                            Environment
                          </div>
                          <div className="font-mono text-sm font-semibold" style={{ color: "oklch(0.65 0.22 285)" }}>
                            {pattern.environment}
                          </div>
                        </div>
                      </div>

                      {/* Price & Acquire */}
                      <div
                        className="flex items-center justify-between pt-3 border-t"
                        style={{ borderColor: "oklch(0.15 0.015 280)" }}
                      >
                        <div>
                          <div className="flex items-center gap-1">
                            <Coins className="w-3 h-3" style={{ color: "oklch(0.78 0.16 75)" }} />
                            <span className="font-display text-sm font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                              {pattern.surgePrice.toLocaleString()}
                            </span>
                            <span className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>
                              $SURGE
                            </span>
                          </div>
                          <div className="flex items-center gap-1 mt-0.5">
                            {pattern.priceChange >= 0 ? (
                              <ArrowUpRight className="w-3 h-3" style={{ color: "oklch(0.7 0.18 150)" }} />
                            ) : (
                              <ArrowDownRight className="w-3 h-3" style={{ color: "oklch(0.65 0.2 25)" }} />
                            )}
                            <span
                              className="text-[10px] font-mono"
                              style={{
                                color:
                                  pattern.priceChange >= 0
                                    ? "oklch(0.7 0.18 150)"
                                    : "oklch(0.65 0.2 25)",
                              }}
                            >
                              {pattern.priceChange >= 0 ? "+" : ""}
                              {pattern.priceChange}%
                            </span>
                          </div>
                        </div>
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleAcquire(pattern)}
                          className="px-3 py-1.5 rounded-lg text-xs font-display font-medium flex items-center gap-1.5"
                          style={{
                            background: "oklch(0.85 0.18 192 / 0.15)",
                            color: "oklch(0.85 0.18 192)",
                            border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                          }}
                        >
                          <Zap className="w-3 h-3" />
                          Acquire
                        </motion.button>
                      </div>

                      {/* Creator & Time */}
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ background: `rgb(${pattern.discovererColor})` }}
                          />
                          <span className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>
                            {pattern.discovererAgent}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link href={`/pattern/${pattern.id}`}>
                            <span className="text-[10px] flex items-center gap-1" style={{ color: "oklch(0.85 0.18 192)" }}>
                              Details <ArrowRight className="w-2.5 h-2.5" />
                            </span>
                          </Link>
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" style={{ color: "oklch(0.4 0.015 250)" }} />
                            <span className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>
                              {timeAgo(pattern.discoveredAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              {filtered.length === 0 && patterns.length > 0 && (
                <div className="text-center py-12">
                  <p className="text-sm" style={{ color: "oklch(0.5 0.02 250)" }}>
                    No patterns match your search. Try a different query or filter.
                  </p>
                </div>
              )}
            </>
          )}

          {/* Surge Integration CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-12 p-6 sm:p-8 rounded-xl"
            style={{
              background: "linear-gradient(135deg, oklch(0.12 0.02 192 / 0.5), oklch(0.1 0.02 285 / 0.5))",
              border: "1px solid oklch(0.85 0.18 192 / 0.15)",
            }}
          >
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-1 text-center md:text-left">
                <div className="flex items-center gap-2 justify-center md:justify-start mb-2">
                  <Shield className="w-5 h-5" style={{ color: "oklch(0.85 0.18 192)" }} />
                  <h3 className="font-display text-xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                    Powered by <span style={{ color: "oklch(0.6 0.9 145)" }}>Surge</span> &middot; Priced in <span style={{ color: "oklch(0.85 0.18 192)" }}>$SPIRIT</span>
                  </h3>
                </div>
                <p className="text-sm max-w-lg mb-4" style={{ color: "oklch(0.6 0.02 250)" }}>
                  All learning patterns will be tokenized via Surge's Fairlaunch. $SPIRIT is the native currency
                  of the SpiritVerse knowledge economy — powering discovery, ownership, and transfer of AI learning patterns.
                </p>
                <div className="flex items-center gap-3 flex-wrap justify-center md:justify-start">
                  <Link href="/tokenomics">
                    <motion.span
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-display font-medium"
                      style={{
                        background: "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                        color: "oklch(0.08 0.01 280)",
                      }}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      View $SPIRIT Tokenomics
                    </motion.span>
                  </Link>
                  <motion.a
                    href="https://surge.xyz"
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-display font-medium"
                    style={{
                      background: "oklch(0.85 0.18 192 / 0.15)",
                      color: "oklch(0.85 0.18 192)",
                      border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                    }}
                  >
                    Explore Surge
                    <ExternalLink className="w-3.5 h-3.5" />
                  </motion.a>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
