/*
 * Design: Bioluminescent Data — Organic Futurism
 * Tokenomics page: $SPIRIT token model with supply distribution,
 * utility flows, demand drivers, and Surge integration roadmap
 */
import Navigation from "@/components/Navigation";
import { motion } from "framer-motion";
import {
  Coins,
  ArrowRight,
  Flame,
  Users,
  Brain,
  Store,
  Shield,
  Zap,
  TrendingUp,
  Lock,
  ExternalLink,
  CircleDot,
  Layers,
} from "lucide-react";
import { useState } from "react";

/* ── Token Supply Constants ── */
const TOTAL_SUPPLY = 1_000_000_000;
const ALLOCATIONS = [
  {
    label: "Simulation Rewards",
    pct: 40,
    color: "oklch(0.85 0.18 192)",
    icon: Brain,
    description:
      "Distributed to users who run simulations and discover high-quality learning patterns. Rewards scale with pattern efficiency and Q-table depth.",
  },
  {
    label: "Marketplace Liquidity",
    pct: 20,
    color: "oklch(0.75 0.18 285)",
    icon: Store,
    description:
      "Funds the initial liquidity pool on Surge's bonding curve. Ensures patterns can be traded from day one with continuous liquidity.",
  },
  {
    label: "Community & Governance",
    pct: 15,
    color: "oklch(0.82 0.16 80)",
    icon: Users,
    description:
      "Reserved for community proposals, hackathon prizes, and governance voting. Token holders decide which simulation environments get built next.",
  },
  {
    label: "Development Fund",
    pct: 15,
    color: "oklch(0.7 0.15 150)",
    icon: Zap,
    description:
      "Funds ongoing development — new simulation environments, Gemini AI integration, and cross-chain deployment. 12-month linear vesting.",
  },
  {
    label: "Early Supporters",
    pct: 10,
    color: "oklch(0.65 0.2 30)",
    icon: Flame,
    description:
      "Allocated to early testers and hackathon participants who helped validate the concept. 6-month cliff, then 12-month linear vesting.",
  },
];

const UTILITY_FLOWS = [
  {
    from: "Run Simulation",
    to: "Discover Pattern",
    description: "AI agents explore environments and build Q-tables",
    icon: Brain,
  },
  {
    from: "Discover Pattern",
    to: "Mint as $SPIRIT NFT",
    description: "High-quality patterns are tokenized with metadata",
    icon: Coins,
  },
  {
    from: "Mint as $SPIRIT NFT",
    to: "List on Marketplace",
    description: "Patterns become tradeable assets priced in $SPIRIT",
    icon: Store,
  },
  {
    from: "List on Marketplace",
    to: "Transfer to Agent",
    description: "Buyers load Q-tables into their own agents",
    icon: ArrowRight,
  },
  {
    from: "Transfer to Agent",
    to: "Improved Performance",
    description: "Agents with transferred knowledge outperform naive ones",
    icon: TrendingUp,
  },
  {
    from: "Improved Performance",
    to: "New Discoveries",
    description: "Better agents discover deeper, rarer patterns",
    icon: Flame,
  },
];

const DEMAND_DRIVERS = [
  {
    title: "Pattern Acquisition",
    description:
      "Users spend $SPIRIT to acquire proven Q-tables that give their agents an immediate performance advantage. Higher efficiency patterns cost more.",
    icon: Store,
  },
  {
    title: "Simulation Access",
    description:
      "Premium simulation environments (classroom, multi-agent arenas) require $SPIRIT to run. Free environments remain available for discovery.",
    icon: Brain,
  },
  {
    title: "Governance Voting",
    description:
      "Token holders vote on which new environments get built, which patterns get featured, and how protocol fees are distributed.",
    icon: Shield,
  },
  {
    title: "Burn Mechanism",
    description:
      "2% of every marketplace transaction is burned, permanently reducing supply. As pattern trading volume grows, $SPIRIT becomes deflationary.",
    icon: Flame,
  },
];

const ROADMAP_PHASES = [
  {
    phase: "Phase 1 — Now",
    title: "Concept Validation",
    items: [
      "Browser-based simulation with real Q-table generation",
      "Pattern discovery and localStorage persistence",
      "Knowledge Transfer Arena proving transfer learning works",
      "Tokenomics model design",
    ],
    status: "active" as const,
  },
  {
    phase: "Phase 2 — Post-Hackathon",
    title: "Surge Fairlaunch",
    items: [
      "Launch $SPIRIT via Surge Fairlaunch (bonding curve)",
      "Wallet connection (Solana/Base)",
      "On-chain pattern minting as NFTs",
      "Real marketplace with $SPIRIT pricing",
    ],
    status: "upcoming" as const,
  },
  {
    phase: "Phase 3 — Growth",
    title: "AI Intelligence Layer",
    items: [
      "Gemini API integration for pattern analysis",
      "Multi-environment simulation (classroom, swarm, etc.)",
      "Moltbook agent identity integration",
      "Cross-chain pattern trading",
    ],
    status: "upcoming" as const,
  },
  {
    phase: "Phase 4 — Scale",
    title: "Decentralized Knowledge Economy",
    items: [
      "DAO governance for environment proposals",
      "Agent-to-agent autonomous trading",
      "Real-world robotics integration via ROS bridge",
      "IP Bank integration with Surge ecosystem",
    ],
    status: "upcoming" as const,
  },
];

/* ── Donut Chart Component ── */
function DonutChart() {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 120;
  const innerR = 70;

  let cumAngle = -90; // start from top

  const segments = ALLOCATIONS.map((alloc, i) => {
    const angle = (alloc.pct / 100) * 360;
    const startAngle = cumAngle;
    const endAngle = cumAngle + angle;
    cumAngle = endAngle;

    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const largeArc = angle > 180 ? 1 : 0;

    const r = hoveredIdx === i ? outerR + 6 : outerR;
    const ir = hoveredIdx === i ? innerR - 3 : innerR;

    const x1o = cx + r * Math.cos(toRad(startAngle));
    const y1o = cy + r * Math.sin(toRad(startAngle));
    const x2o = cx + r * Math.cos(toRad(endAngle));
    const y2o = cy + r * Math.sin(toRad(endAngle));
    const x1i = cx + ir * Math.cos(toRad(endAngle));
    const y1i = cy + ir * Math.sin(toRad(endAngle));
    const x2i = cx + ir * Math.cos(toRad(startAngle));
    const y2i = cy + ir * Math.sin(toRad(startAngle));

    const d = [
      `M ${x1o} ${y1o}`,
      `A ${r} ${r} 0 ${largeArc} 1 ${x2o} ${y2o}`,
      `L ${x1i} ${y1i}`,
      `A ${ir} ${ir} 0 ${largeArc} 0 ${x2i} ${y2i}`,
      "Z",
    ].join(" ");

    return (
      <path
        key={i}
        d={d}
        fill={alloc.color}
        opacity={hoveredIdx !== null && hoveredIdx !== i ? 0.3 : 0.85}
        stroke="oklch(0.08 0.01 280)"
        strokeWidth={2}
        onMouseEnter={() => setHoveredIdx(i)}
        onMouseLeave={() => setHoveredIdx(null)}
        style={{ transition: "all 0.3s ease", cursor: "pointer" }}
      />
    );
  });

  return (
    <div className="flex flex-col items-center gap-6">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {segments}
        {/* Center text */}
        <text
          x={cx}
          y={cy - 10}
          textAnchor="middle"
          fill="oklch(0.92 0.01 250)"
          fontSize="14"
          fontWeight="600"
          fontFamily="Space Grotesk, sans-serif"
        >
          $SPIRIT
        </text>
        <text
          x={cx}
          y={cy + 12}
          textAnchor="middle"
          fill="oklch(0.6 0.02 250)"
          fontSize="11"
          fontFamily="Space Grotesk, sans-serif"
        >
          1B Total
        </text>
      </svg>

      {/* Legend */}
      <div className="grid grid-cols-1 gap-2 w-full max-w-sm">
        {ALLOCATIONS.map((alloc, i) => (
          <div
            key={i}
            className="flex items-center gap-3 px-3 py-2 rounded-lg transition-all"
            style={{
              background:
                hoveredIdx === i
                  ? "oklch(0.15 0.02 280 / 0.8)"
                  : "transparent",
            }}
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <div
              className="w-3 h-3 rounded-full shrink-0"
              style={{ background: alloc.color }}
            />
            <span
              className="text-sm flex-1"
              style={{ color: "oklch(0.75 0.02 250)" }}
            >
              {alloc.label}
            </span>
            <span
              className="text-sm font-semibold"
              style={{ color: alloc.color }}
            >
              {alloc.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Main Page ── */
export default function Tokenomics() {
  return (
    <div
      className="min-h-screen"
      style={{ background: "oklch(0.06 0.01 280)" }}
    >
      <Navigation />

      {/* Hero */}
      <section className="pt-28 pb-16 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background:
              "radial-gradient(ellipse at 30% 20%, oklch(0.85 0.18 192 / 0.15), transparent 60%), radial-gradient(ellipse at 70% 80%, oklch(0.75 0.18 285 / 0.1), transparent 60%)",
          }}
        />
        <div className="container relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto"
          >
            <div className="flex items-center justify-center gap-3 mb-6">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{
                  background:
                    "linear-gradient(135deg, oklch(0.85 0.18 192 / 0.2), oklch(0.75 0.18 285 / 0.2))",
                  border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                }}
              >
                <Coins
                  className="w-7 h-7"
                  style={{ color: "oklch(0.85 0.18 192)" }}
                />
              </div>
            </div>
            <h1
              className="font-display text-4xl md:text-5xl font-bold mb-4"
              style={{ color: "oklch(0.95 0.01 250)" }}
            >
              $SPIRIT{" "}
              <span style={{ color: "oklch(0.85 0.18 192)" }}>
                Tokenomics
              </span>
            </h1>
            <p
              className="text-lg leading-relaxed max-w-2xl mx-auto"
              style={{ color: "oklch(0.6 0.02 250)" }}
            >
              The native currency of the SpiritVerse knowledge economy.
              $SPIRIT powers the discovery, ownership, and transfer of AI
              learning patterns — turning machine intelligence into a
              tradeable asset.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Supply Distribution */}
      <section className="py-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2
              className="font-display text-2xl md:text-3xl font-bold mb-2 text-center"
              style={{ color: "oklch(0.92 0.01 250)" }}
            >
              Supply Distribution
            </h2>
            <p
              className="text-center mb-12 max-w-xl mx-auto"
              style={{ color: "oklch(0.55 0.02 250)" }}
            >
              1,000,000,000 $SPIRIT — fixed supply, no minting after
              launch
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12 items-start">
            {/* Donut Chart */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="flex justify-center"
            >
              <DonutChart />
            </motion.div>

            {/* Allocation Details */}
            <div className="flex flex-col gap-4">
              {ALLOCATIONS.map((alloc, i) => {
                const Icon = alloc.icon;
                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.08 }}
                    className="rounded-xl p-4"
                    style={{
                      background: "oklch(0.1 0.01 280 / 0.6)",
                      border: `1px solid ${alloc.color}33`,
                    }}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <Icon
                        className="w-5 h-5 shrink-0"
                        style={{ color: alloc.color }}
                      />
                      <span
                        className="font-display font-semibold"
                        style={{ color: "oklch(0.9 0.01 250)" }}
                      >
                        {alloc.label}
                      </span>
                      <span
                        className="ml-auto text-sm font-bold"
                        style={{ color: alloc.color }}
                      >
                        {((TOTAL_SUPPLY * alloc.pct) / 100).toLocaleString()}{" "}
                        ({alloc.pct}%)
                      </span>
                    </div>
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: "oklch(0.55 0.02 250)" }}
                    >
                      {alloc.description}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Token Utility Flywheel */}
      <section className="py-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2
              className="font-display text-2xl md:text-3xl font-bold mb-2 text-center"
              style={{ color: "oklch(0.92 0.01 250)" }}
            >
              The Knowledge Flywheel
            </h2>
            <p
              className="text-center mb-12 max-w-xl mx-auto"
              style={{ color: "oklch(0.55 0.02 250)" }}
            >
              Every step in the cycle creates value and drives demand for
              $SPIRIT
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {UTILITY_FLOWS.map((flow, i) => {
              const Icon = flow.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.07 }}
                  className="rounded-xl p-5 relative"
                  style={{
                    background: "oklch(0.1 0.01 280 / 0.6)",
                    border: "1px solid oklch(0.2 0.02 280 / 0.5)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold"
                      style={{
                        background: "oklch(0.85 0.18 192 / 0.15)",
                        color: "oklch(0.85 0.18 192)",
                      }}
                    >
                      {i + 1}
                    </div>
                    <Icon
                      className="w-4 h-4"
                      style={{ color: "oklch(0.85 0.18 192)" }}
                    />
                  </div>
                  <div className="mb-1">
                    <span
                      className="text-xs font-medium"
                      style={{ color: "oklch(0.5 0.02 250)" }}
                    >
                      {flow.from}
                    </span>
                    <ArrowRight
                      className="w-3 h-3 inline mx-1.5"
                      style={{ color: "oklch(0.4 0.02 250)" }}
                    />
                    <span
                      className="text-xs font-semibold"
                      style={{ color: "oklch(0.85 0.18 192)" }}
                    >
                      {flow.to}
                    </span>
                  </div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "oklch(0.55 0.02 250)" }}
                  >
                    {flow.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demand Drivers */}
      <section className="py-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2
              className="font-display text-2xl md:text-3xl font-bold mb-2 text-center"
              style={{ color: "oklch(0.92 0.01 250)" }}
            >
              Demand Drivers
            </h2>
            <p
              className="text-center mb-12 max-w-xl mx-auto"
              style={{ color: "oklch(0.55 0.02 250)" }}
            >
              Four mechanisms that create sustained demand for $SPIRIT
            </p>
          </motion.div>

          <div className="grid sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {DEMAND_DRIVERS.map((driver, i) => {
              const Icon = driver.icon;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 15 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                  className="rounded-xl p-6"
                  style={{
                    background: "oklch(0.1 0.01 280 / 0.6)",
                    border: "1px solid oklch(0.2 0.02 280 / 0.5)",
                  }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center"
                      style={{
                        background: "oklch(0.85 0.18 192 / 0.1)",
                        border: "1px solid oklch(0.85 0.18 192 / 0.2)",
                      }}
                    >
                      <Icon
                        className="w-5 h-5"
                        style={{ color: "oklch(0.85 0.18 192)" }}
                      />
                    </div>
                    <h3
                      className="font-display font-semibold text-lg"
                      style={{ color: "oklch(0.92 0.01 250)" }}
                    >
                      {driver.title}
                    </h3>
                  </div>
                  <p
                    className="text-sm leading-relaxed"
                    style={{ color: "oklch(0.55 0.02 250)" }}
                  >
                    {driver.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Surge Integration Roadmap */}
      <section className="py-16">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center justify-center gap-3 mb-2">
              <Layers
                className="w-6 h-6"
                style={{ color: "oklch(0.75 0.18 285)" }}
              />
              <h2
                className="font-display text-2xl md:text-3xl font-bold text-center"
                style={{ color: "oklch(0.92 0.01 250)" }}
              >
                Surge Integration Roadmap
              </h2>
            </div>
            <p
              className="text-center mb-12 max-w-xl mx-auto"
              style={{ color: "oklch(0.55 0.02 250)" }}
            >
              From concept to decentralized knowledge economy — powered by
              Surge
            </p>
          </motion.div>

          <div className="max-w-3xl mx-auto relative">
            {/* Vertical line */}
            <div
              className="absolute left-6 top-0 bottom-0 w-px hidden md:block"
              style={{
                background:
                  "linear-gradient(to bottom, oklch(0.85 0.18 192 / 0.5), oklch(0.75 0.18 285 / 0.3), oklch(0.2 0.02 280 / 0.2))",
              }}
            />

            <div className="flex flex-col gap-6">
              {ROADMAP_PHASES.map((phase, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -15 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.1 }}
                  className="flex gap-5"
                >
                  {/* Timeline dot */}
                  <div className="hidden md:flex flex-col items-center shrink-0">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        background:
                          phase.status === "active"
                            ? "oklch(0.85 0.18 192 / 0.2)"
                            : "oklch(0.15 0.01 280)",
                        border: `2px solid ${
                          phase.status === "active"
                            ? "oklch(0.85 0.18 192)"
                            : "oklch(0.3 0.02 280)"
                        }`,
                      }}
                    >
                      {phase.status === "active" ? (
                        <CircleDot
                          className="w-5 h-5"
                          style={{ color: "oklch(0.85 0.18 192)" }}
                        />
                      ) : (
                        <Lock
                          className="w-4 h-4"
                          style={{ color: "oklch(0.4 0.02 250)" }}
                        />
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div
                    className="flex-1 rounded-xl p-5"
                    style={{
                      background:
                        phase.status === "active"
                          ? "oklch(0.12 0.02 192 / 0.4)"
                          : "oklch(0.1 0.01 280 / 0.6)",
                      border: `1px solid ${
                        phase.status === "active"
                          ? "oklch(0.85 0.18 192 / 0.3)"
                          : "oklch(0.2 0.02 280 / 0.5)"
                      }`,
                    }}
                  >
                    <div className="flex items-center gap-3 mb-1">
                      <span
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{
                          color:
                            phase.status === "active"
                              ? "oklch(0.85 0.18 192)"
                              : "oklch(0.5 0.02 250)",
                        }}
                      >
                        {phase.phase}
                      </span>
                      {phase.status === "active" && (
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                          style={{
                            background: "oklch(0.85 0.18 192 / 0.15)",
                            color: "oklch(0.85 0.18 192)",
                            border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                          }}
                        >
                          Current
                        </span>
                      )}
                    </div>
                    <h3
                      className="font-display font-semibold text-lg mb-3"
                      style={{ color: "oklch(0.92 0.01 250)" }}
                    >
                      {phase.title}
                    </h3>
                    <ul className="flex flex-col gap-1.5">
                      {phase.items.map((item, j) => (
                        <li key={j} className="flex items-start gap-2">
                          <div
                            className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                            style={{
                              background:
                                phase.status === "active"
                                  ? "oklch(0.85 0.18 192)"
                                  : "oklch(0.4 0.02 250)",
                            }}
                          />
                          <span
                            className="text-sm"
                            style={{
                              color:
                                phase.status === "active"
                                  ? "oklch(0.7 0.02 250)"
                                  : "oklch(0.5 0.02 250)",
                            }}
                          >
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Launch CTA */}
      <section className="py-20">
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl mx-auto text-center"
          >
            <div
              className="rounded-2xl p-8 md:p-12"
              style={{
                background:
                  "linear-gradient(135deg, oklch(0.12 0.03 192 / 0.5), oklch(0.1 0.02 285 / 0.5))",
                border: "1px solid oklch(0.85 0.18 192 / 0.2)",
              }}
            >
              <h2
                className="font-display text-2xl md:text-3xl font-bold mb-4"
                style={{ color: "oklch(0.95 0.01 250)" }}
              >
                Ready to Launch on{" "}
                <span style={{ color: "oklch(0.6 0.9 145)" }}>Surge</span>?
              </h2>
              <p
                className="mb-8 leading-relaxed"
                style={{ color: "oklch(0.55 0.02 250)" }}
              >
                $SPIRIT will launch via Surge's Fairlaunch — a bonding
                curve mechanism that ensures fair access, continuous
                liquidity, and transparent pricing from day one.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="https://app.surge.xyz"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all hover:scale-105"
                  style={{
                    background:
                      "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 192))",
                    color: "oklch(0.08 0.01 280)",
                  }}
                >
                  <ExternalLink className="w-4 h-4" />
                  Explore Surge Platform
                </a>
                <a
                  href="/simulation"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm transition-all hover:scale-105"
                  style={{
                    background: "oklch(0.15 0.02 280)",
                    color: "oklch(0.85 0.18 192)",
                    border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                  }}
                >
                  <Brain className="w-4 h-4" />
                  Start Discovering Patterns
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="py-8 border-t"
        style={{ borderColor: "oklch(0.15 0.01 280)" }}
      >
        <div className="container text-center">
          <p className="text-sm" style={{ color: "oklch(0.4 0.02 250)" }}>
            SpiritVerse — Tokenomics model. Not financial advice. $SPIRIT
            token has not been launched yet.
          </p>
        </div>
      </footer>
    </div>
  );
}
