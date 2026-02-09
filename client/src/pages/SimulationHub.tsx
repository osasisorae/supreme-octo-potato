/*
 * Design: Bioluminescent Data — Organic Futurism
 * Simulation Hub: Environment selector with cards for each simulation type
 * Routes to individual environment pages
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { Link } from "wouter";
import {
  Brain, Boxes, ShieldAlert, Users, GraduationCap,
  ArrowRight, Sparkles, Zap, TrendingUp,
} from "lucide-react";
import { getMarketStats } from "@/lib/patternStore";
import { useState, useEffect } from "react";

interface EnvironmentCard {
  id: string;
  href: string;
  title: string;
  subtitle: string;
  description: string;
  icon: typeof Brain;
  accentColor: string;
  accentBg: string;
  difficulty: string;
  agentCount: string;
  features: string[];
  status: "active" | "new" | "coming-soon";
}

const environments: EnvironmentCard[] = [
  {
    id: "maze",
    href: "/simulation/maze",
    title: "Maze Explorer",
    subtitle: "Pathfinding & Navigation",
    description:
      "Five AI agents with distinct strategies navigate procedurally generated mazes. Agents build Q-tables as they explore, discovering navigation patterns that can be transferred to other agents.",
    icon: Brain,
    accentColor: "oklch(0.85 0.18 192)",
    accentBg: "oklch(0.85 0.18 192 / 0.1)",
    difficulty: "Beginner",
    agentCount: "5 agents",
    features: ["Q-table learning", "5 strategies", "Transfer Arena", "Pattern export"],
    status: "active",
  },
  {
    id: "sorting",
    href: "/simulation/sorting",
    title: "Object Sorting Arena",
    subtitle: "Pick & Place Robotics",
    description:
      "Robotic arm agents learn to sort colored objects into the correct bins. Directly maps to warehouse robotics — the Q-table captures object recognition and placement heuristics.",
    icon: Boxes,
    accentColor: "oklch(0.78 0.16 75)",
    accentBg: "oklch(0.78 0.16 75 / 0.1)",
    difficulty: "Intermediate",
    agentCount: "3 agents",
    features: ["Object recognition", "Bin placement", "Speed optimization", "Error recovery"],
    status: "new",
  },
  {
    id: "obstacle",
    href: "/simulation/obstacle",
    title: "Obstacle Avoidance",
    subtitle: "Dynamic Navigation",
    description:
      "Agents navigate through a field of moving obstacles to reach the goal. Maps to autonomous drones, self-driving vehicles, and delivery robots. The Q-table learns evasive maneuvers.",
    icon: ShieldAlert,
    accentColor: "oklch(0.7 0.2 25)",
    accentBg: "oklch(0.7 0.2 25 / 0.1)",
    difficulty: "Advanced",
    agentCount: "4 agents",
    features: ["Moving obstacles", "Collision avoidance", "Predictive dodging", "Speed vs safety"],
    status: "new",
  },
  {
    id: "coordination",
    href: "/simulation/coordination",
    title: "Multi-Agent Coordination",
    subtitle: "Swarm Robotics",
    description:
      "Multiple agents must coordinate to transport objects across a grid without colliding with each other. Maps to warehouse fleet management and swarm robotics.",
    icon: Users,
    accentColor: "oklch(0.65 0.22 285)",
    accentBg: "oklch(0.65 0.22 285 / 0.1)",
    difficulty: "Expert",
    agentCount: "6 agents",
    features: ["Agent communication", "Collision avoidance", "Task allocation", "Swarm patterns"],
    status: "new",
  },
  {
    id: "transfer",
    href: "/simulation/transfer",
    title: "Knowledge Transfer Arena",
    subtitle: "Cross-Environment Learning",
    description:
      "Each environment has its own Transfer Arena where a teacher agent shares its Q-table with students. Select any environment below to launch its Transfer Arena and prove pattern value.",
    icon: GraduationCap,
    accentColor: "oklch(0.75 0.15 160)",
    accentBg: "oklch(0.75 0.15 160 / 0.1)",
    difficulty: "All Levels",
    agentCount: "3–6 agents",
    features: ["Per-environment arenas", "Teacher/student model", "Performance comparison", "Speedup metrics"],
    status: "active",
  },
];

export default function SimulationHub() {
  const [stats, setStats] = useState({ totalPatterns: 0, totalRuns: 0, transferPatterns: 0 });

  useEffect(() => {
    const s = getMarketStats();
    setStats({ totalPatterns: s.totalPatterns, totalRuns: s.totalRuns, transferPatterns: s.transferPatterns });
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-20" />

      <div className="relative z-10 pt-24 pb-16">
        <div className="container">
          {/* Header */}
          <div className="max-w-3xl mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 mb-4"
            >
              <div
                className="px-3 py-1 rounded-full text-xs font-mono"
                style={{
                  background: "oklch(0.85 0.18 192 / 0.1)",
                  color: "oklch(0.85 0.18 192)",
                  border: "1px solid oklch(0.85 0.18 192 / 0.2)",
                }}
              >
                {environments.length} ENVIRONMENTS
              </div>
              <div
                className="px-3 py-1 rounded-full text-xs font-mono"
                style={{
                  background: "oklch(0.78 0.16 75 / 0.1)",
                  color: "oklch(0.78 0.16 75)",
                  border: "1px solid oklch(0.78 0.16 75 / 0.2)",
                }}
              >
                {stats.totalPatterns} PATTERNS DISCOVERED
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-display text-3xl sm:text-4xl font-bold mb-4"
              style={{ color: "oklch(0.95 0.005 250)" }}
            >
              Simulation{" "}
              <span style={{ color: "oklch(0.85 0.18 192)" }}>Environments</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-base leading-relaxed"
              style={{ color: "oklch(0.55 0.02 250)" }}
            >
              Choose an environment to run AI agents in. Each environment produces unique learning
              patterns with transferable Q-tables. Patterns discovered in any environment can be
              applied in the Knowledge Transfer Arena.
            </motion.p>
          </div>

          {/* Stats Bar */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="grid grid-cols-3 gap-4 mb-10"
          >
            {[
              { label: "Total Runs", value: stats.totalRuns, icon: Zap, color: "oklch(0.85 0.18 192)" },
              { label: "Patterns Found", value: stats.totalPatterns, icon: Sparkles, color: "oklch(0.78 0.16 75)" },
              { label: "Transferable", value: stats.transferPatterns, icon: TrendingUp, color: "oklch(0.65 0.22 285)" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl p-4 text-center"
                style={{
                  background: "oklch(0.1 0.012 280)",
                  border: "1px solid oklch(0.18 0.02 280)",
                }}
              >
                <stat.icon className="w-4 h-4 mx-auto mb-2" style={{ color: stat.color }} />
                <div className="font-display text-xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                  {stat.value}
                </div>
                <div className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>{stat.label}</div>
              </div>
            ))}
          </motion.div>

          {/* Environment Cards */}
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
            {environments.map((env, i) => (
              <motion.div
                key={env.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.08 }}
              >
                <Link href={env.href}>
                  <div
                    className="group rounded-xl overflow-hidden h-full flex flex-col transition-all duration-300 hover:scale-[1.02]"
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
                    {/* Card Header */}
                    <div className="p-5 pb-0">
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
                          {env.status === "new" && (
                            <span
                              className="text-[10px] px-2 py-0.5 rounded-full font-mono font-semibold"
                              style={{
                                background: "oklch(0.78 0.16 75 / 0.15)",
                                color: "oklch(0.78 0.16 75)",
                              }}
                            >
                              NEW
                            </span>
                          )}
                          <span
                            className="text-[10px] px-2 py-0.5 rounded-full font-mono"
                            style={{
                              background: "oklch(0.15 0.015 280)",
                              color: "oklch(0.55 0.02 250)",
                            }}
                          >
                            {env.difficulty}
                          </span>
                        </div>
                      </div>

                      <h3
                        className="font-display text-lg font-bold mb-1"
                        style={{ color: "oklch(0.95 0.005 250)" }}
                      >
                        {env.title}
                      </h3>
                      <p
                        className="text-xs font-mono mb-3"
                        style={{ color: env.accentColor }}
                      >
                        {env.subtitle}
                      </p>
                      <p
                        className="text-sm leading-relaxed mb-4"
                        style={{ color: "oklch(0.5 0.02 250)" }}
                      >
                        {env.description}
                      </p>
                    </div>

                    {/* Features */}
                    <div className="px-5 pb-4 mt-auto">
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {env.features.map((f) => (
                          <span
                            key={f}
                            className="text-[10px] px-2 py-0.5 rounded font-mono"
                            style={{
                              background: "oklch(0.13 0.015 280)",
                              color: "oklch(0.55 0.02 250)",
                              border: "1px solid oklch(0.18 0.02 280)",
                            }}
                          >
                            {f}
                          </span>
                        ))}
                      </div>

                      {/* Footer */}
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
                          Launch <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
