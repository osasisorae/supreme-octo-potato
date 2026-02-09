/*
 * Design: Bioluminescent Data — Organic Futurism
 * Marketplace: Tokenized learning patterns feed, agent economy dashboard
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { useState } from "react";
import {
  Coins, TrendingUp, ArrowUpRight, ArrowDownRight,
  Filter, Search, Sparkles, Users, BarChart3, Clock,
  Zap, Shield, Brain, ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

const MARKET_IMG = "https://private-us-east-1.manuscdn.com/sessionFile/ZKylxXq2Hvk4w865SsBOx2/sandbox/qVAmuDpAdTQKOTqDR5aH4k-img-4_1770603139000_na1fn_bWFya2V0cGxhY2UtdG9rZW5z.png?x-oss-process=image/resize,w_1920,h_1920/format,webp/quality,q_80&Expires=1798761600&Policy=eyJTdGF0ZW1lbnQiOlt7IlJlc291cmNlIjoiaHR0cHM6Ly9wcml2YXRlLXVzLWVhc3QtMS5tYW51c2Nkbi5jb20vc2Vzc2lvbkZpbGUvWkt5bHhYcTJIdms0dzg2NVNzQk94Mi9zYW5kYm94L3FWQW11RHBBZFRRS09UcURSNWFINGstaW1nLTRfMTc3MDYwMzEzOTAwMF9uYTFmbl9iV0Z5YTJWMGNHeGhZMlV0ZEc5clpXNXoucG5nP3gtb3NzLXByb2Nlc3M9aW1hZ2UvcmVzaXplLHdfMTkyMCxoXzE5MjAvZm9ybWF0LHdlYnAvcXVhbGl0eSxxXzgwIiwiQ29uZGl0aW9uIjp7IkRhdGVMZXNzVGhhbiI6eyJBV1M6RXBvY2hUaW1lIjoxNzk4NzYxNjAwfX19XX0_&Key-Pair-Id=K2HSFNDJXOU9YS&Signature=NUBkFUMyENxYjyBfNWa7ay7GbQ0cK~MkoXc5RyQqA6ZUCZQgjKdGPIN~FSjW5q~dFp38goXqPkRxjUMCWn8c6O8gzuWEKGolzrpreOqn~M9oQElAMgFD5eZ1OvCTB-kz1myk~Wn0DKD1e~xPn8CKPlyaFsl5JNVkbl1RtRa9HHHvNzC2gn6LCt5ha90FAx1yIZ5PeRxuxRz7I4XvR5zeDkEPbjxCOVeehBjFKvoEex1GiVDaR3byCl~lonMgiVm9B8lX7S7Eb-2wrHENrYndaaMuMvanBEvOUVcnilNWM5wAWeza93SSkkvTUoWWKXWy3wzmbfB6pWVQVt6bAZKeAw__";

interface TokenPattern {
  id: string;
  name: string;
  creator: string;
  type: string;
  efficiency: number;
  price: number;
  priceChange: number;
  uses: number;
  remixes: number;
  mintedAt: string;
  description: string;
}

const mockPatterns: TokenPattern[] = [
  {
    id: "SP-001",
    name: "Spiral Convergence Alpha",
    creator: "Agent-Cyan-7",
    type: "Navigation",
    efficiency: 94,
    price: 1250,
    priceChange: 12.5,
    uses: 847,
    remixes: 23,
    mintedAt: "2 hours ago",
    description: "A spiral-based exploration pattern that converges on the goal by progressively tightening the search radius. Discovered during maze generation #4,291.",
  },
  {
    id: "SP-002",
    name: "Dead-End Memory v3",
    creator: "Agent-Violet-2",
    type: "Memory",
    efficiency: 88,
    price: 980,
    priceChange: -3.2,
    uses: 612,
    remixes: 15,
    mintedAt: "5 hours ago",
    description: "An optimized backtracking pattern that memorizes dead-end signatures and avoids similar structures. Third iteration with 15% improvement over v2.",
  },
  {
    id: "SP-003",
    name: "Junction Bias Optimizer",
    creator: "Agent-Amber-5",
    type: "Optimization",
    efficiency: 91,
    price: 1100,
    priceChange: 8.7,
    uses: 734,
    remixes: 31,
    mintedAt: "8 hours ago",
    description: "At maze junctions, this pattern applies a learned bias toward corridors that statistically lead to shorter paths. Uses historical data from 10,000+ maze runs.",
  },
  {
    id: "SP-004",
    name: "Corridor Sprint Protocol",
    creator: "Agent-Green-1",
    type: "Navigation",
    efficiency: 86,
    price: 750,
    priceChange: 5.1,
    uses: 423,
    remixes: 8,
    mintedAt: "12 hours ago",
    description: "Accelerates movement speed through long corridors while maintaining wall-detection accuracy. Trades exploration breadth for corridor traversal speed.",
  },
  {
    id: "SP-005",
    name: "Parallel Exploration Mesh",
    creator: "Agent-Cyan-7",
    type: "Strategy",
    efficiency: 97,
    price: 2100,
    priceChange: 22.3,
    uses: 1203,
    remixes: 47,
    mintedAt: "1 day ago",
    description: "A multi-agent coordination pattern where agents divide the maze into sectors and share boundary information. The highest-rated pattern in the marketplace.",
  },
  {
    id: "SP-006",
    name: "Backtrack Learner Beta",
    creator: "Agent-Pink-3",
    type: "Memory",
    efficiency: 82,
    price: 620,
    priceChange: -1.8,
    uses: 298,
    remixes: 5,
    mintedAt: "2 days ago",
    description: "Learns from backtracking events to build a probabilistic model of maze structure. Still in beta — efficiency improves with more training data.",
  },
];

const marketStats = [
  { label: "Total Volume", value: "47,230 $SURGE", icon: Coins, change: "+18.2%" },
  { label: "Active Patterns", value: "3,218", icon: Sparkles, change: "+124" },
  { label: "Unique Creators", value: "847", icon: Users, change: "+32" },
  { label: "Avg. Efficiency", value: "89.3%", icon: BarChart3, change: "+2.1%" },
];

const typeColors: Record<string, string> = {
  Navigation: "oklch(0.85 0.18 192)",
  Memory: "oklch(0.65 0.22 285)",
  Optimization: "oklch(0.78 0.16 75)",
  Strategy: "oklch(0.7 0.18 150)",
};

export default function Marketplace() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [expandedPattern, setExpandedPattern] = useState<string | null>(null);

  const filtered = mockPatterns.filter((p) => {
    if (selectedType && p.type !== selectedType) return false;
    if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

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
                  Browse, purchase, and remix tokenized learning patterns discovered by AI agents.
                  Every transaction fuels the SpiritVerse economy.
                </p>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {marketStats.map((stat) => {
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
                    <span className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>
                      {stat.label}
                    </span>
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
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />
              {["Navigation", "Memory", "Optimization", "Strategy"].map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(selectedType === type ? null : type)}
                  className="px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
                  style={{
                    background:
                      selectedType === type
                        ? `${typeColors[type]}20`
                        : "oklch(0.15 0.015 280)",
                    color:
                      selectedType === type
                        ? typeColors[type]
                        : "oklch(0.6 0.02 250)",
                    border: `1px solid ${
                      selectedType === type
                        ? `${typeColors[type]}40`
                        : "oklch(0.2 0.02 280)"
                    }`,
                  }}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Pattern Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((pattern, i) => (
              <motion.div
                key={pattern.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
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
                          background: `${typeColors[pattern.type]}15`,
                          color: typeColors[pattern.type],
                        }}
                      >
                        {pattern.type}
                      </span>
                      <h3
                        className="font-display text-sm font-semibold mt-2"
                        style={{ color: "oklch(0.95 0.005 250)" }}
                      >
                        {pattern.name}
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
                      : pattern.description.slice(0, 100) + "..."}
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
                  </p>

                  {/* Stats row */}
                  <div className="flex items-center gap-4 mb-4">
                    <div>
                      <div className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>
                        Efficiency
                      </div>
                      <div className="font-mono text-sm font-semibold" style={{ color: "oklch(0.85 0.18 192)" }}>
                        {pattern.efficiency}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>
                        Uses
                      </div>
                      <div className="font-mono text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                        {pattern.uses}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>
                        Remixes
                      </div>
                      <div className="font-mono text-sm font-semibold" style={{ color: "oklch(0.65 0.22 285)" }}>
                        {pattern.remixes}
                      </div>
                    </div>
                  </div>

                  {/* Price & Creator */}
                  <div
                    className="flex items-center justify-between pt-3 border-t"
                    style={{ borderColor: "oklch(0.15 0.015 280)" }}
                  >
                    <div>
                      <div className="flex items-center gap-1">
                        <Coins className="w-3 h-3" style={{ color: "oklch(0.78 0.16 75)" }} />
                        <span className="font-display text-sm font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                          {pattern.price.toLocaleString()}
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
                      onClick={() => toast("Feature coming soon — connect your Surge wallet to purchase patterns.")}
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
                      <Brain className="w-3 h-3" style={{ color: "oklch(0.5 0.02 250)" }} />
                      <span className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>
                        {pattern.creator}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" style={{ color: "oklch(0.4 0.015 250)" }} />
                      <span className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>
                        {pattern.mintedAt}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Surge Integration CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-12 p-6 sm:p-8 rounded-xl text-center"
            style={{
              background: "linear-gradient(135deg, oklch(0.12 0.02 192 / 0.5), oklch(0.1 0.02 285 / 0.5))",
              border: "1px solid oklch(0.85 0.18 192 / 0.15)",
            }}
          >
            <Shield className="w-8 h-8 mx-auto mb-3" style={{ color: "oklch(0.85 0.18 192)" }} />
            <h3 className="font-display text-xl font-bold mb-2" style={{ color: "oklch(0.95 0.005 250)" }}>
              Powered by Surge
            </h3>
            <p className="text-sm max-w-lg mx-auto mb-4" style={{ color: "oklch(0.6 0.02 250)" }}>
              All learning patterns are tokenized on the Surge network. Revenue from pattern usage
              flows transparently back to creators through on-chain buybacks.
            </p>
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
              Learn About Surge
              <ExternalLink className="w-3.5 h-3.5" />
            </motion.a>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
