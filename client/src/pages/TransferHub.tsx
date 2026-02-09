/*
 * Design: Bioluminescent Data — Organic Futurism
 * Transfer Hub: Links to each environment's Transfer Arena
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { Link } from "wouter";
import {
  Brain, Boxes, ShieldAlert, Users, GraduationCap,
  ArrowRight, ArrowLeft, Zap,
} from "lucide-react";
import { getPatterns } from "@/lib/patternStore";
import { useState, useEffect } from "react";

interface TransferEnv {
  id: string;
  href: string;
  title: string;
  envName: string;
  icon: typeof Brain;
  accentColor: string;
  accentBg: string;
  patternFilter: string;
  agentCount: string;
  description: string;
}

const transferEnvironments: TransferEnv[] = [
  {
    id: "maze",
    href: "/simulation/maze",
    title: "Maze Transfer Arena",
    envName: "Maze Explorer",
    icon: Brain,
    accentColor: "oklch(0.85 0.18 192)",
    accentBg: "oklch(0.85 0.18 192 / 0.1)",
    patternFilter: "Maze",
    agentCount: "6 agents",
    description: "Transfer maze navigation Q-tables. Taught students use pathfinding knowledge while self-taught agents explore from scratch.",
  },
  {
    id: "sorting",
    href: "/simulation/sorting",
    title: "Sorting Transfer Arena",
    envName: "Object Sorting",
    icon: Boxes,
    accentColor: "oklch(0.78 0.16 75)",
    accentBg: "oklch(0.78 0.16 75 / 0.1)",
    patternFilter: "Object Sorting Arena",
    agentCount: "4 agents",
    description: "Transfer sorting Q-tables. Taught arms use learned pick-and-place heuristics while self-taught arms develop strategies from zero.",
  },
  {
    id: "obstacle",
    href: "/simulation/obstacle",
    title: "Obstacle Transfer Arena",
    envName: "Obstacle Avoidance",
    icon: ShieldAlert,
    accentColor: "oklch(0.7 0.2 25)",
    accentBg: "oklch(0.7 0.2 25 / 0.1)",
    patternFilter: "Obstacle Avoidance",
    agentCount: "5 agents",
    description: "Transfer evasion Q-tables. Taught agents use learned dodge patterns while self-taught agents navigate obstacles blindly.",
  },
  {
    id: "coordination",
    href: "/simulation/coordination",
    title: "Coordination Transfer Arena",
    envName: "Multi-Agent Coordination",
    icon: Users,
    accentColor: "oklch(0.65 0.22 285)",
    accentBg: "oklch(0.65 0.22 285 / 0.1)",
    patternFilter: "Coordination Grid",
    agentCount: "6 agents",
    description: "Transfer fleet coordination Q-tables. Taught fleets use learned delivery routes while self-taught fleets coordinate from scratch.",
  },
];

export default function TransferHub() {
  const [patternCounts, setPatternCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    const all = getPatterns();
    const counts: Record<string, number> = {};
    for (const env of transferEnvironments) {
      counts[env.id] = all.filter(
        (p) => p.qTable && p.qTable.length > 0 &&
          (p.environment?.startsWith(env.patternFilter) || (env.id === "maze" && (!p.environment || p.environment?.startsWith("Transfer Arena"))))
      ).length;
    }
    setPatternCounts(counts);
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-20" />

      <div className="relative z-10 pt-24 pb-16">
        <div className="container max-w-4xl">
          {/* Back link */}
          <Link href="/simulation">
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="inline-flex items-center gap-1.5 text-xs font-mono mb-6 cursor-pointer"
              style={{ color: "oklch(0.55 0.02 250)" }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Environments
            </motion.span>
          </Link>

          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-10"
          >
            <div className="flex items-center gap-3 mb-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{
                  background: "oklch(0.75 0.15 160 / 0.1)",
                  border: "1px solid oklch(0.75 0.15 160 / 0.3)",
                }}
              >
                <GraduationCap className="w-6 h-6" style={{ color: "oklch(0.75 0.15 160)" }} />
              </div>
              <div>
                <h1
                  className="font-display text-2xl sm:text-3xl font-bold"
                  style={{ color: "oklch(0.95 0.005 250)" }}
                >
                  Knowledge{" "}
                  <span style={{ color: "oklch(0.75 0.15 160)" }}>Transfer Arena</span>
                </h1>
                <p className="text-sm" style={{ color: "oklch(0.5 0.02 250)" }}>
                  Teacher vs self-taught agents — proving pattern value
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed mt-4" style={{ color: "oklch(0.5 0.02 250)" }}>
              Each environment has its own Transfer Arena. A teacher agent shares its discovered Q-table
              with student agents, while self-taught agents learn from scratch. The performance gap proves
              the real training value of discovered patterns. Select an environment below to launch its arena.
            </p>
          </motion.div>

          {/* How it works */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mb-10 p-5 rounded-xl"
            style={{
              background: "oklch(0.1 0.012 280)",
              border: "1px solid oklch(0.18 0.02 280)",
            }}
          >
            <h2 className="font-display text-sm font-semibold mb-3" style={{ color: "oklch(0.75 0.15 160)" }}>
              How Transfer Arenas Work
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { step: "1", title: "Discover Patterns", desc: "Run any simulation to discover patterns with Q-tables." },
                { step: "2", title: "Select & Transfer", desc: "Open the Transfer Arena and pick a pattern to teach." },
                { step: "3", title: "Compare Results", desc: "Watch taught agents outperform self-taught ones." },
              ].map((s) => (
                <div key={s.step} className="flex gap-3">
                  <div
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-display text-xs font-bold"
                    style={{
                      background: "oklch(0.75 0.15 160 / 0.15)",
                      color: "oklch(0.75 0.15 160)",
                    }}
                  >
                    {s.step}
                  </div>
                  <div>
                    <div className="font-display text-xs font-semibold mb-0.5" style={{ color: "oklch(0.9 0.005 250)" }}>
                      {s.title}
                    </div>
                    <div className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>
                      {s.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Environment Cards */}
          <div className="grid sm:grid-cols-2 gap-5">
            {transferEnvironments.map((env, i) => (
              <motion.div
                key={env.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.08 }}
              >
                <Link href={env.href}>
                  <div
                    className="group rounded-xl overflow-hidden h-full flex flex-col transition-all duration-300 hover:scale-[1.02] cursor-pointer"
                    style={{
                      background: "oklch(0.1 0.012 280)",
                      border: "1px solid oklch(0.18 0.02 280)",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = env.accentColor;
                      (e.currentTarget as HTMLElement).style.boxShadow = `0 0 30px ${env.accentColor.replace(")", " / 0.15)")}`;
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.borderColor = "oklch(0.18 0.02 280)";
                      (e.currentTarget as HTMLElement).style.boxShadow = "none";
                    }}
                  >
                    <div className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center"
                          style={{
                            background: env.accentBg,
                            border: `1px solid ${env.accentColor.replace(")", " / 0.3)")}`,
                          }}
                        >
                          <env.icon className="w-5 h-5" style={{ color: env.accentColor }} />
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full font-mono flex items-center gap-1"
                            style={{
                              background: patternCounts[env.id] > 0 ? "oklch(0.75 0.15 160 / 0.15)" : "oklch(0.15 0.015 280)",
                              color: patternCounts[env.id] > 0 ? "oklch(0.75 0.15 160)" : "oklch(0.45 0.02 250)",
                            }}
                          >
                            <Zap className="w-2.5 h-2.5" />
                            {patternCounts[env.id] || 0} Q-tables
                          </span>
                        </div>
                      </div>

                      <h3
                        className="font-display text-base font-bold mb-1"
                        style={{ color: "oklch(0.95 0.005 250)" }}
                      >
                        {env.title}
                      </h3>
                      <p className="text-xs font-mono mb-3" style={{ color: env.accentColor }}>
                        {env.envName}
                      </p>
                      <p className="text-sm leading-relaxed mb-4" style={{ color: "oklch(0.5 0.02 250)" }}>
                        {env.description}
                      </p>

                      <div
                        className="flex items-center justify-between pt-3 border-t"
                        style={{ borderColor: "oklch(0.15 0.015 280)" }}
                      >
                        <span className="text-xs" style={{ color: "oklch(0.45 0.015 250)" }}>
                          {env.agentCount}
                        </span>
                        <span
                          className="flex items-center gap-1 text-xs font-medium group-hover:gap-2 transition-all"
                          style={{ color: env.accentColor }}
                        >
                          Launch Arena <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          {/* Tip */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="text-center text-xs mt-8"
            style={{ color: "oklch(0.4 0.015 250)" }}
          >
            Tip: You can also access each Transfer Arena directly from the "Transfer Arena" button inside any environment page.
          </motion.p>
        </div>
      </div>
    </div>
  );
}
