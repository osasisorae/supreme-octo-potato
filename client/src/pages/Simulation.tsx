/*
 * Design: Bioluminescent Data — Organic Futurism
 * Simulation: Interactive maze with AI agents, real pattern detection, localStorage persistence
 * Memory-safe canvas with capped trails and frame budgeting
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, RotateCcw, Eye, Brain, Sparkles, TrendingUp, Zap, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { detectPatterns, type AgentState } from "@/lib/patternDetector";
import { savePattern, type DiscoveredPattern } from "@/lib/patternStore";

// ---- Constants ----
const CELL = 20;
const COLS = 32;
const ROWS = 22;
const MAX_TRAIL = 150;          // cap trail length per agent
const TICK_INTERVAL = 3;        // frames between agent moves
const MAX_PATTERNS_DISPLAY = 30; // sidebar cap

const strategies = [
  "Wall Follower",
  "Spiral Explorer",
  "Random Walk",
  "Greedy Pathfinder",
  "Backtrack Learner",
];

const agentColors = [
  "0, 240, 255",
  "180, 120, 255",
  "255, 180, 50",
  "100, 255, 180",
  "255, 100, 150",
];

// ---- Maze Generation ----
function generateMaze(cols: number, rows: number): { grid: boolean[][]; openCells: number } {
  const grid: boolean[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => true)
  );
  let openCells = 0;

  const carve = (x: number, y: number) => {
    grid[y][x] = false;
    openCells++;
    const dirs = [
      [0, -2], [0, 2], [-2, 0], [2, 0],
    ].sort(() => Math.random() - 0.5);

    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && grid[ny][nx]) {
        grid[y + dy / 2][x + dx / 2] = false;
        openCells++;
        carve(nx, ny);
      }
    }
  };

  carve(1, 1);
  grid[1][1] = false;
  grid[rows - 2][cols - 2] = false;
  return { grid, openCells };
}

// ---- Agent Movement Strategies ----
function getAvailableDirs(x: number, y: number, mazeGrid: boolean[][]): [number, number][] {
  return (
    [[0, -1], [0, 1], [-1, 0], [1, 0]] as [number, number][]
  ).filter(([dx, dy]) => {
    const nx = x + dx;
    const ny = y + dy;
    return nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && !mazeGrid[ny][nx];
  });
}

function moveAgentByStrategy(
  agent: AgentState,
  mazeGrid: boolean[][],
  strategyIndex: number,
): void {
  if (agent.reachedGoal) return;
  const cx = Math.round(agent.x);
  const cy = Math.round(agent.y);
  const dirs = getAvailableDirs(cx, cy, mazeGrid);
  if (dirs.length === 0) return;

  // Track junction decisions
  if (dirs.length >= 3) agent.junctionDecisions++;

  // Track dead ends
  if (dirs.length === 1 && agent.trail.length > 2) {
    agent.deadEndsHit++;
  }

  let chosen: [number, number];

  switch (strategyIndex) {
    case 0: { // Wall Follower — prefer right-hand rule
      const ld = agent.lastDirection;
      if (ld) {
        // Try right, forward, left, back relative to last direction
        const rightOf: Record<string, [number, number]> = {
          "0,-1": [1, 0], "1,0": [0, 1], "0,1": [-1, 0], "-1,0": [0, -1],
        };
        const key = `${ld[0]},${ld[1]}`;
        const right = rightOf[key] || dirs[0];
        const forward = ld;
        const left: [number, number] = [-right[0], -right[1]];
        const back: [number, number] = [-ld[0], -ld[1]];
        const priority = [right, forward, left, back];
        chosen = priority.find(([dx, dy]) =>
          dirs.some(([ddx, ddy]) => ddx === dx && ddy === dy)
        ) || dirs[0];
      } else {
        chosen = dirs[0];
      }
      break;
    }
    case 1: { // Spiral Explorer — expanding spiral pattern
      const tick = agent.trail.length;
      const spiralDirs: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const phase = Math.floor(tick / 8) % 4;
      const preferred = spiralDirs[phase];
      chosen = dirs.find(([dx, dy]) => dx === preferred[0] && dy === preferred[1])
        || dirs.find(([dx, dy]) => !agent.visitedSet.has(`${cx + dx},${cy + dy}`))
        || dirs[Math.floor(Math.random() * dirs.length)];
      break;
    }
    case 2: { // Random Walk — pure random with slight unvisited preference
      const unvisited = dirs.filter(([dx, dy]) => !agent.visitedSet.has(`${cx + dx},${cy + dy}`));
      chosen = unvisited.length > 0 && Math.random() > 0.3
        ? unvisited[Math.floor(Math.random() * unvisited.length)]
        : dirs[Math.floor(Math.random() * dirs.length)];
      break;
    }
    case 3: { // Greedy Pathfinder — always move toward goal
      const goalX = COLS - 2;
      const goalY = ROWS - 2;
      const scored = dirs.map(([dx, dy]) => {
        const nx = cx + dx;
        const ny = cy + dy;
        const dist = Math.abs(nx - goalX) + Math.abs(ny - goalY);
        const visited = agent.visitedSet.has(`${nx},${ny}`) ? 5 : 0;
        return { dx, dy, score: dist + visited };
      });
      scored.sort((a, b) => a.score - b.score);
      chosen = [scored[0].dx, scored[0].dy];
      break;
    }
    case 4: { // Backtrack Learner — avoid visited cells, backtrack intelligently
      const unvisited = dirs.filter(([dx, dy]) => !agent.visitedSet.has(`${cx + dx},${cy + dy}`));
      if (unvisited.length > 0) {
        // Among unvisited, prefer goal direction
        const goalX = COLS - 2;
        const goalY = ROWS - 2;
        unvisited.sort((a, b) => {
          const da = Math.abs(cx + a[0] - goalX) + Math.abs(cy + a[1] - goalY);
          const db = Math.abs(cx + b[0] - goalX) + Math.abs(cy + b[1] - goalY);
          return da - db;
        });
        chosen = unvisited[0];
      } else {
        agent.backtrackCount++;
        chosen = dirs[Math.floor(Math.random() * dirs.length)];
      }
      break;
    }
    default:
      chosen = dirs[0];
  }

  // Track wall follow streak
  if (agent.lastDirection && chosen[0] === agent.lastDirection[0] && chosen[1] === agent.lastDirection[1]) {
    agent.straightRunLength++;
  } else {
    agent.straightRunLength = 0;
  }

  // Track wall-following: check if there's a wall on the right
  const rightOf = (d: [number, number]): [number, number] => [d[1], -d[0]];
  if (agent.lastDirection) {
    const right = rightOf(chosen);
    const wallX = cx + chosen[0] + right[0];
    const wallY = cy + chosen[1] + right[1];
    if (wallX >= 0 && wallX < COLS && wallY >= 0 && wallY < ROWS && mazeGrid[wallY][wallX]) {
      agent.wallFollowStreak++;
    } else {
      agent.wallFollowStreak = Math.max(0, agent.wallFollowStreak - 1);
    }
  }

  agent.lastDirection = chosen;
  const nx = cx + chosen[0];
  const ny = cy + chosen[1];
  agent.x = nx;
  agent.y = ny;

  const posKey = `${nx},${ny}`;
  if (!agent.visitedSet.has(posKey)) {
    agent.visitedSet.add(posKey);
    agent.totalCellsExplored++;
  } else {
    agent.backtrackCount++;
  }

  agent.trail.push({ x: nx, y: ny });
  if (agent.trail.length > MAX_TRAIL) {
    agent.trail.shift();
  }

  // Check goal
  if (Math.abs(nx - (COLS - 2)) < 1 && Math.abs(ny - (ROWS - 2)) < 1) {
    agent.reachedGoal = true;
    agent.goalReachedTick = agent.trail.length;
  }
}

// ---- Component ----
export default function Simulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [agentDisplay, setAgentDisplay] = useState<{ name: string; color: string; efficiency: number; reachedGoal: boolean; patternsFound: number }[]>([]);
  const [patterns, setPatterns] = useState<DiscoveredPattern[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<number | null>(null);
  const [newPatternFlash, setNewPatternFlash] = useState<string | null>(null);

  const mazeRef = useRef<{ grid: boolean[][]; openCells: number }>({ grid: [], openCells: 0 });
  const agentsRef = useRef<AgentState[]>([]);
  const runningRef = useRef(false);
  const firedDetectorsRef = useRef(new Set<string>());
  const sessionPatternsRef = useRef<DiscoveredPattern[]>([]);

  const initMaze = useCallback(() => {
    const m = generateMaze(COLS, ROWS);
    mazeRef.current = m;
    return m;
  }, []);

  const initAgents = useCallback(() => {
    const newAgents: AgentState[] = Array.from({ length: 5 }, (_, i) => ({
      id: i,
      name: strategies[i],
      color: agentColors[i],
      x: 1,
      y: 1,
      trail: [{ x: 1, y: 1 }],
      visitedSet: new Set(["1,1"]),
      backtrackCount: 0,
      straightRunLength: 0,
      wallFollowStreak: 0,
      junctionDecisions: 0,
      deadEndsHit: 0,
      lastDirection: null,
      reachedGoal: false,
      goalReachedTick: null,
      totalCellsExplored: 1,
    }));
    agentsRef.current = newAgents;
    firedDetectorsRef.current = new Set();
    sessionPatternsRef.current = [];
    setPatterns([]);
    setTick(0);
    updateAgentDisplay(newAgents, 0);
  }, []);

  const updateAgentDisplay = (agents: AgentState[], openCells: number) => {
    setAgentDisplay(
      agents.map((a) => ({
        name: a.name,
        color: a.color,
        efficiency: openCells > 0 ? Math.round((a.totalCellsExplored / openCells) * 100) : 0,
        reachedGoal: a.reachedGoal,
        patternsFound: sessionPatternsRef.current.filter((p) => p.discovererAgent === a.name).length,
      }))
    );
  };

  useEffect(() => {
    initMaze();
    initAgents();
  }, [initMaze, initAgents]);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = COLS * CELL;
    canvas.height = ROWS * CELL;

    let frameCount = 0;

    const draw = () => {
      const { grid: mazeGrid, openCells } = mazeRef.current;
      if (!mazeGrid.length) {
        animRef.current = requestAnimationFrame(draw);
        return;
      }
      const currentAgents = agentsRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw maze walls
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (mazeGrid[y]?.[x]) {
            ctx.fillStyle = "rgba(30, 30, 60, 0.8)";
            ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
          }
        }
      }

      // Draw goal pulse
      const goalPulse = Math.sin(frameCount * 0.05) * 0.3 + 0.7;
      ctx.fillStyle = `rgba(245, 158, 11, ${goalPulse * 0.25})`;
      ctx.beginPath();
      ctx.arc((COLS - 2) * CELL + CELL / 2, (ROWS - 2) * CELL + CELL / 2, CELL * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(245, 158, 11, ${goalPulse})`;
      ctx.beginPath();
      ctx.arc((COLS - 2) * CELL + CELL / 2, (ROWS - 2) * CELL + CELL / 2, CELL / 2, 0, Math.PI * 2);
      ctx.fill();

      // Move agents on tick interval
      if (runningRef.current && frameCount % TICK_INTERVAL === 0) {
        for (let i = 0; i < currentAgents.length; i++) {
          moveAgentByStrategy(currentAgents[i], mazeGrid, i);
        }

        // Run pattern detection every 10 ticks
        const currentTick = Math.floor(frameCount / TICK_INTERVAL);
        if (currentTick % 10 === 0) {
          for (const agent of currentAgents) {
            const newPatterns = detectPatterns(
              agent,
              currentTick,
              COLS,
              ROWS,
              openCells,
              `Maze ${COLS}x${ROWS}`,
              firedDetectorsRef.current,
            );
            for (const p of newPatterns) {
              savePattern(p);
              sessionPatternsRef.current.unshift(p);
              if (sessionPatternsRef.current.length > MAX_PATTERNS_DISPLAY) {
                sessionPatternsRef.current.length = MAX_PATTERNS_DISPLAY;
              }
              // Flash notification
              setNewPatternFlash(p.id);
              setTimeout(() => setNewPatternFlash(null), 2000);
            }
          }
        }

        // Update React state every 15 ticks (throttled)
        if (currentTick % 5 === 0) {
          setTick(currentTick);
          setPatterns([...sessionPatternsRef.current]);
          updateAgentDisplay(currentAgents, openCells);
        }
      }

      // Draw agent trails (only last MAX_TRAIL points)
      for (const agent of currentAgents) {
        if (agent.trail.length < 2) continue;
        const startIdx = Math.max(0, agent.trail.length - MAX_TRAIL);
        ctx.strokeStyle = `rgba(${agent.color}, 0.12)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(agent.trail[startIdx].x * CELL + CELL / 2, agent.trail[startIdx].y * CELL + CELL / 2);
        for (let i = startIdx + 1; i < agent.trail.length; i++) {
          ctx.lineTo(agent.trail[i].x * CELL + CELL / 2, agent.trail[i].y * CELL + CELL / 2);
        }
        ctx.stroke();
      }

      // Draw agents
      for (const agent of currentAgents) {
        if (agent.reachedGoal) {
          // Draw at goal with checkmark style
          ctx.fillStyle = `rgba(${agent.color}, 0.3)`;
          ctx.beginPath();
          ctx.arc((COLS - 2) * CELL + CELL / 2, (ROWS - 2) * CELL + CELL / 2, CELL / 2.5, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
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

      frameCount++;
      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  const toggleRunning = () => {
    runningRef.current = !runningRef.current;
    setRunning(!running);
    if (!running) {
      toast.success("Simulation started — patterns will be discovered as agents explore");
    }
  };

  const resetSim = () => {
    runningRef.current = false;
    setRunning(false);
    initMaze();
    initAgents();
    toast("Maze regenerated — new environment ready");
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
                Watch AI agents discover unique strategies — patterns are saved to your marketplace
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
                  {running && (
                    <span className="ml-2 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "oklch(0.7 0.18 150)" }} />
                      <span className="text-[10px] font-mono" style={{ color: "oklch(0.7 0.18 150)" }}>LIVE</span>
                    </span>
                  )}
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
                {agentDisplay.map((agent, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedAgent(selectedAgent === i ? null : i)}
                    className="flex items-center gap-2 px-2 py-1 rounded-md transition-colors text-xs"
                    style={{
                      background: selectedAgent === i ? `rgba(${agent.color}, 0.15)` : "transparent",
                      border: selectedAgent === i ? `1px solid rgba(${agent.color}, 0.3)` : "1px solid transparent",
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
                      {agent.name}
                    </span>
                    {agent.reachedGoal && (
                      <CheckCircle className="w-3 h-3" style={{ color: "oklch(0.78 0.16 75)" }} />
                    )}
                    {agent.patternsFound > 0 && (
                      <span className="text-[10px] px-1 rounded" style={{ background: "oklch(0.78 0.16 75 / 0.2)", color: "oklch(0.78 0.16 75)" }}>
                        {agent.patternsFound}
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
                  {agentDisplay.map((agent, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ background: `rgb(${agent.color})` }}
                      />
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span style={{ color: "oklch(0.7 0.015 250)" }}>
                            {agent.name}
                          </span>
                          <span className="font-mono" style={{ color: `rgba(${agent.color}, 0.8)` }}>
                            {agent.efficiency}%
                          </span>
                        </div>
                        <div
                          className="h-1 rounded-full overflow-hidden"
                          style={{ background: "oklch(0.15 0.015 280)" }}
                        >
                          <motion.div
                            className="h-full rounded-full"
                            style={{ background: `rgb(${agent.color})` }}
                            animate={{ width: `${Math.min(100, agent.efficiency)}%` }}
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
                    <div className="text-center py-8">
                      <Zap className="w-6 h-6 mx-auto mb-2" style={{ color: "oklch(0.3 0.015 250)" }} />
                      <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>
                        Start the simulation to discover patterns.
                      </p>
                      <p className="text-[10px] mt-1" style={{ color: "oklch(0.3 0.015 250)" }}>
                        Patterns are saved to your marketplace automatically.
                      </p>
                    </div>
                  ) : (
                    <AnimatePresence>
                      {patterns.map((pattern) => (
                        <motion.div
                          key={pattern.id}
                          initial={{ opacity: 0, x: 10, scale: 0.95 }}
                          animate={{
                            opacity: 1,
                            x: 0,
                            scale: 1,
                            boxShadow: newPatternFlash === pattern.id
                              ? `0 0 20px rgba(${pattern.discovererColor}, 0.3)`
                              : "none",
                          }}
                          className="p-3 rounded-lg"
                          style={{
                            background: "oklch(0.13 0.015 280)",
                            border: newPatternFlash === pattern.id
                              ? `1px solid rgba(${pattern.discovererColor}, 0.5)`
                              : "1px solid oklch(0.18 0.02 280)",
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
                                  style={{ background: `rgb(${pattern.discovererColor})` }}
                                />
                                <span className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>
                                  {pattern.discovererAgent}
                                </span>
                                <span className="text-[10px] px-1.5 rounded" style={{ background: "oklch(0.18 0.02 280)", color: "oklch(0.6 0.02 250)" }}>
                                  {pattern.type}
                                </span>
                                <span className="text-[10px] font-mono" style={{ color: "oklch(0.4 0.015 250)" }}>
                                  {pattern.id}
                                </span>
                              </div>
                              <p className="text-[10px] mt-1.5 leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
                                {pattern.triggerCondition}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <TrendingUp className="w-3 h-3" style={{ color: "oklch(0.78 0.16 75)" }} />
                              <span className="font-mono text-xs" style={{ color: "oklch(0.78 0.16 75)" }}>
                                {pattern.efficiency}%
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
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
