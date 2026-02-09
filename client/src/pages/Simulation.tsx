/*
 * Design: Bioluminescent Data — Organic Futurism
 * Simulation: Interactive maze with AI agents, pattern recognition panel
 * Canvas-based simulation with real-time stats
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, RotateCcw, Zap, Brain, Sparkles, TrendingUp, Eye } from "lucide-react";

interface Agent {
  id: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  trail: { x: number; y: number }[];
  color: string;
  speed: number;
  strategy: string;
  patternsFound: number;
  efficiency: number;
  alive: boolean;
}

interface Pattern {
  id: string;
  name: string;
  discoverer: number;
  efficiency: number;
  type: string;
  timestamp: number;
}

const CELL = 20;
const COLS = 32;
const ROWS = 22;

// Generate a simple maze using recursive backtracking
function generateMaze(cols: number, rows: number): boolean[][] {
  const grid: boolean[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => true)
  );

  const carve = (x: number, y: number) => {
    grid[y][x] = false;
    const dirs = [
      [0, -2], [0, 2], [-2, 0], [2, 0],
    ].sort(() => Math.random() - 0.5);

    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && grid[ny][nx]) {
        grid[y + dy / 2][x + dx / 2] = false;
        carve(nx, ny);
      }
    }
  };

  carve(1, 1);
  // Ensure start and end are open
  grid[1][1] = false;
  grid[rows - 2][cols - 2] = false;
  return grid;
}

const strategies = [
  "Wall Follower",
  "Spiral Explorer",
  "Random Walk",
  "Greedy Pathfinder",
  "Backtrack Learner",
];

const agentColors = [
  "0, 240, 255",    // cyan
  "180, 120, 255",  // violet
  "255, 180, 50",   // amber
  "100, 255, 180",  // green
  "255, 100, 150",  // pink
];

const patternNames = [
  "Spiral Convergence", "Dead-End Memory", "Corridor Sprint",
  "Junction Bias", "Backtrack Optimization", "Wall-Hug Variant",
  "Diagonal Intuition", "Loop Detection", "Shortcut Discovery",
  "Parallel Exploration", "Depth-First Burst", "Breadth Sweep",
];

export default function Simulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [running, setRunning] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [maze, setMaze] = useState<boolean[][]>(() => generateMaze(COLS, ROWS));
  const mazeRef = useRef(maze);
  const agentsRef = useRef<Agent[]>([]);
  const patternsRef = useRef<Pattern[]>([]);
  const runningRef = useRef(false);

  const initAgents = useCallback(() => {
    const newAgents: Agent[] = Array.from({ length: 5 }, (_, i) => ({
      id: i,
      x: 1,
      y: 1,
      targetX: COLS - 2,
      targetY: ROWS - 2,
      trail: [{ x: 1, y: 1 }],
      color: agentColors[i],
      speed: 0.8 + Math.random() * 0.4,
      strategy: strategies[i],
      patternsFound: 0,
      efficiency: Math.random() * 30 + 50,
      alive: true,
    }));
    agentsRef.current = newAgents;
    setAgents(newAgents);
    patternsRef.current = [];
    setPatterns([]);
    setTick(0);
  }, []);

  useEffect(() => {
    initAgents();
  }, [initAgents]);

  const moveAgent = useCallback((agent: Agent, mazeGrid: boolean[][]) => {
    if (!agent.alive) return;
    const dirs = [
      [0, -1], [0, 1], [-1, 0], [1, 0],
    ].filter(([dx, dy]) => {
      const nx = Math.round(agent.x) + dx;
      const ny = Math.round(agent.y) + dy;
      return nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && !mazeGrid[ny][nx];
    });

    if (dirs.length === 0) return;

    // Weighted random toward goal
    const scored = dirs.map(([dx, dy]) => {
      const nx = Math.round(agent.x) + dx;
      const ny = Math.round(agent.y) + dy;
      const distToGoal = Math.abs(nx - agent.targetX) + Math.abs(ny - agent.targetY);
      const visited = agent.trail.some(
        (t) => Math.abs(t.x - nx) < 0.5 && Math.abs(t.y - ny) < 0.5
      );
      return { dx, dy, score: 1 / (distToGoal + 1) + (visited ? -0.3 : 0.5) + Math.random() * 0.3 };
    });

    scored.sort((a, b) => b.score - a.score);
    const chosen = scored[0];
    agent.x = Math.round(agent.x) + chosen.dx;
    agent.y = Math.round(agent.y) + chosen.dy;
    agent.trail.push({ x: agent.x, y: agent.y });

    if (agent.trail.length > 200) agent.trail.shift();

    // Check if reached goal
    if (Math.abs(agent.x - agent.targetX) < 1 && Math.abs(agent.y - agent.targetY) < 1) {
      agent.alive = false;
      agent.efficiency = Math.min(100, agent.efficiency + 15);
    }
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = COLS * CELL;
    canvas.height = ROWS * CELL;

    let tickCount = 0;

    const draw = () => {
      const mazeGrid = mazeRef.current;
      const currentAgents = agentsRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw maze
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (mazeGrid[y][x]) {
            ctx.fillStyle = "rgba(30, 30, 60, 0.8)";
            ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
          }
        }
      }

      // Draw goal
      const goalPulse = Math.sin(tickCount * 0.05) * 0.3 + 0.7;
      ctx.fillStyle = `rgba(245, 158, 11, ${goalPulse * 0.3})`;
      ctx.beginPath();
      ctx.arc(
        (COLS - 2) * CELL + CELL / 2,
        (ROWS - 2) * CELL + CELL / 2,
        CELL * 1.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.fillStyle = `rgba(245, 158, 11, ${goalPulse})`;
      ctx.beginPath();
      ctx.arc(
        (COLS - 2) * CELL + CELL / 2,
        (ROWS - 2) * CELL + CELL / 2,
        CELL / 2,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Move agents if running
      if (runningRef.current && tickCount % 3 === 0) {
        for (const agent of currentAgents) {
          moveAgent(agent, mazeGrid);
        }

        // Random pattern discovery
        if (Math.random() < 0.02) {
          const discoverer = currentAgents[Math.floor(Math.random() * currentAgents.length)];
          if (discoverer.alive) {
            const newPattern: Pattern = {
              id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: patternNames[Math.floor(Math.random() * patternNames.length)],
              discoverer: discoverer.id,
              efficiency: Math.round(Math.random() * 40 + 60),
              type: ["Navigation", "Memory", "Optimization"][Math.floor(Math.random() * 3)],
              timestamp: Date.now(),
            };
            patternsRef.current = [newPattern, ...patternsRef.current].slice(0, 20);
            discoverer.patternsFound++;
            discoverer.efficiency = Math.min(100, discoverer.efficiency + 2);
          }
        }

        setAgents([...currentAgents]);
        setPatterns([...patternsRef.current]);
        setTick(tickCount);
      }

      // Draw agent trails
      for (const agent of currentAgents) {
        if (agent.trail.length < 2) continue;
        ctx.strokeStyle = `rgba(${agent.color}, 0.15)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(agent.trail[0].x * CELL + CELL / 2, agent.trail[0].y * CELL + CELL / 2);
        for (let i = 1; i < agent.trail.length; i++) {
          ctx.lineTo(agent.trail[i].x * CELL + CELL / 2, agent.trail[i].y * CELL + CELL / 2);
        }
        ctx.stroke();
      }

      // Draw agents
      for (const agent of currentAgents) {
        if (!agent.alive) continue;
        // Glow
        ctx.fillStyle = `rgba(${agent.color}, 0.15)`;
        ctx.beginPath();
        ctx.arc(agent.x * CELL + CELL / 2, agent.y * CELL + CELL / 2, CELL, 0, Math.PI * 2);
        ctx.fill();
        // Core
        ctx.fillStyle = `rgba(${agent.color}, 0.9)`;
        ctx.beginPath();
        ctx.arc(agent.x * CELL + CELL / 2, agent.y * CELL + CELL / 2, CELL / 3, 0, Math.PI * 2);
        ctx.fill();
      }

      tickCount++;
      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [moveAgent]);

  const toggleRunning = () => {
    runningRef.current = !runningRef.current;
    setRunning(!running);
  };

  const resetSim = () => {
    runningRef.current = false;
    setRunning(false);
    const newMaze = generateMaze(COLS, ROWS);
    mazeRef.current = newMaze;
    setMaze(newMaze);
    initAgents();
  };

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-30" />

      <div className="relative z-10 pt-20 pb-8">
        <div className="container">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                Learning Simulation
              </h1>
              <p className="text-sm mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>
                Watch AI agents discover unique strategies to navigate the maze
              </p>
            </div>
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleRunning}
                className="px-4 py-2 rounded-lg font-display text-sm font-medium flex items-center gap-2"
                style={{
                  background: running
                    ? "oklch(0.85 0.18 192 / 0.15)"
                    : "linear-gradient(135deg, oklch(0.85 0.18 192), oklch(0.7 0.2 200))",
                  color: running ? "oklch(0.85 0.18 192)" : "oklch(0.08 0.01 280)",
                  border: running ? "1px solid oklch(0.85 0.18 192 / 0.3)" : "none",
                }}
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? "Pause" : "Start"}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={resetSim}
                className="px-4 py-2 rounded-lg font-display text-sm font-medium flex items-center gap-2"
                style={{
                  background: "oklch(0.15 0.02 280)",
                  color: "oklch(0.7 0.015 250)",
                  border: "1px solid oklch(0.2 0.02 280)",
                }}
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </motion.button>
            </div>
          </div>

          {/* Main Layout */}
          <div className="grid lg:grid-cols-[1fr_340px] gap-6">
            {/* Simulation Canvas */}
            <div
              className="rounded-xl overflow-hidden"
              style={{
                background: "oklch(0.06 0.008 280)",
                border: "1px solid oklch(0.18 0.02 280)",
              }}
            >
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Eye className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
                  <span className="font-mono text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>
                    MAZE ENVIRONMENT — TICK {tick}
                  </span>
                </div>
                <div className="flex justify-center overflow-auto">
                  <canvas
                    ref={canvasRef}
                    className="rounded-lg"
                    style={{
                      background: "oklch(0.04 0.005 280)",
                      imageRendering: "pixelated",
                    }}
                  />
                </div>
              </div>

              {/* Agent Legend */}
              <div
                className="px-4 py-3 flex flex-wrap gap-4 border-t"
                style={{ borderColor: "oklch(0.15 0.015 280)" }}
              >
                {agents.map((agent) => (
                  <button
                    key={agent.id}
                    onClick={() => setSelectedAgent(selectedAgent === agent.id ? null : agent.id)}
                    className="flex items-center gap-2 px-2 py-1 rounded-md transition-colors text-xs"
                    style={{
                      background:
                        selectedAgent === agent.id
                          ? `rgba(${agent.color}, 0.15)`
                          : "transparent",
                      border:
                        selectedAgent === agent.id
                          ? `1px solid rgba(${agent.color}, 0.3)`
                          : "1px solid transparent",
                    }}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        background: `rgb(${agent.color})`,
                        boxShadow: `0 0 6px rgba(${agent.color}, 0.5)`,
                      }}
                    />
                    <span style={{ color: `rgba(${agent.color}, 0.9)` }}>
                      {agent.strategy}
                    </span>
                    {!agent.alive && (
                      <span className="text-[10px] px-1 rounded" style={{ background: "oklch(0.78 0.16 75 / 0.2)", color: "oklch(0.78 0.16 75)" }}>
                        DONE
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Panel */}
            <div className="flex flex-col gap-4">
              {/* Agent Stats */}
              <div
                className="rounded-xl p-4"
                style={{
                  background: "oklch(0.1 0.012 280)",
                  border: "1px solid oklch(0.18 0.02 280)",
                }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Brain className="w-4 h-4" style={{ color: "oklch(0.65 0.22 285)" }} />
                  <span className="font-display text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                    Agent Performance
                  </span>
                </div>
                <div className="space-y-3">
                  {agents.map((agent) => (
                    <div key={agent.id} className="flex items-center gap-3">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ background: `rgb(${agent.color})` }}
                      />
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span style={{ color: "oklch(0.7 0.015 250)" }}>
                            {agent.strategy}
                          </span>
                          <span className="font-mono" style={{ color: `rgba(${agent.color}, 0.8)` }}>
                            {agent.efficiency.toFixed(0)}%
                          </span>
                        </div>
                        <div
                          className="h-1 rounded-full overflow-hidden"
                          style={{ background: "oklch(0.15 0.015 280)" }}
                        >
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: `rgb(${agent.color})` }}
                            animate={{ width: `${agent.efficiency}%` }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Discovered Patterns */}
              <div
                className="rounded-xl p-4 flex-1"
                style={{
                  background: "oklch(0.1 0.012 280)",
                  border: "1px solid oklch(0.18 0.02 280)",
                }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4" style={{ color: "oklch(0.78 0.16 75)" }} />
                  <span className="font-display text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                    Discovered Patterns
                  </span>
                  <span
                    className="ml-auto font-mono text-xs px-2 py-0.5 rounded-full"
                    style={{
                      background: "oklch(0.78 0.16 75 / 0.1)",
                      color: "oklch(0.78 0.16 75)",
                    }}
                  >
                    {patterns.length}
                  </span>
                </div>
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {patterns.length === 0 ? (
                    <p className="text-xs text-center py-8" style={{ color: "oklch(0.4 0.015 250)" }}>
                      Start the simulation to discover patterns...
                    </p>
                  ) : (
                    patterns.map((pattern) => (
                      <motion.div
                        key={pattern.id}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="p-3 rounded-lg"
                        style={{
                          background: "oklch(0.13 0.015 280)",
                          border: "1px solid oklch(0.18 0.02 280)",
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-display text-xs font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                              {pattern.name}
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ background: `rgb(${agentColors[pattern.discoverer]})` }}
                              />
                              <span className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>
                                Agent {pattern.discoverer + 1}
                              </span>
                              <span className="text-[10px] px-1.5 rounded" style={{ background: "oklch(0.18 0.02 280)", color: "oklch(0.6 0.02 250)" }}>
                                {pattern.type}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" style={{ color: "oklch(0.78 0.16 75)" }} />
                            <span className="font-mono text-xs" style={{ color: "oklch(0.78 0.16 75)" }}>
                              {pattern.efficiency}%
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
