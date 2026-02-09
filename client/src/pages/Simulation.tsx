/*
 * Design: Bioluminescent Data — Organic Futurism
 * Simulation: Two environments — Maze Explorer + Knowledge Transfer Arena
 * Memory-safe canvas with Q-table tracking and real transfer learning
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import SimulationOnboarding from "@/components/SimulationOnboarding";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play, Pause, RotateCcw, Eye, Brain, Sparkles, TrendingUp,
  Zap, CheckCircle, GraduationCap, Shuffle, ArrowRight, Download, ArrowLeft, Info, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { detectPatterns, updateAgentQTable, encodeState, type AgentState } from "@/lib/patternDetector";
import { savePattern, getPatterns, type DiscoveredPattern } from "@/lib/patternStore";
import { Link } from "wouter";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

const MAZE_STRATEGY_TIPS: Record<string, string> = {
  "Wall Follower": "Always keeps a wall on one side. Guaranteed to find exit in simple mazes, but slow in complex ones.",
  "Spiral Explorer": "Expands outward in a spiral from the start. Provides systematic coverage of the maze.",
  "Random Walk": "Moves in random directions. Baseline strategy — surprisingly effective in small mazes.",
  "Greedy Pathfinder": "Always moves toward the goal by shortest straight-line distance. Fast but gets stuck in dead ends.",
  "Backtrack Learner": "Explores new paths and backtracks from dead ends. Remembers visited cells.",
};

// ---- Constants ----
const CELL = 20;
const COLS = 32;
const ROWS = 22;
const MAX_TRAIL = 80;
const TICK_INTERVAL = 3;
const MAX_PATTERNS_DISPLAY = 30;
const MAX_QTABLE_SIZE = 200;
const AUTO_PAUSE_TICK = 2000;
const RENDER_EVERY_N_FRAMES = 3; // Only redraw every 3rd frame
const FRAME_THROTTLE_MS = 16; // ~60fps max, throttled to prevent runaway loops

type Environment = "maze" | "transfer";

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

// Transfer arena colors
const teacherColor = "255, 180, 50";
const taughtStudentColors = ["0, 240, 255", "100, 255, 180", "180, 120, 255"];
const selfTaughtColors = ["255, 100, 150", "255, 130, 80"];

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

// ---- Agent Movement ----
function getAvailableDirs(x: number, y: number, mazeGrid: boolean[][]): [number, number][] {
  return (
    [[0, -1], [0, 1], [-1, 0], [1, 0]] as [number, number][]
  ).filter(([dx, dy]) => {
    const nx = x + dx;
    const ny = y + dy;
    return nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS && !mazeGrid[ny][nx];
  });
}

const dirToString = (d: [number, number]) => {
  if (d[0] === 0 && d[1] === -1) return "up";
  if (d[0] === 0 && d[1] === 1) return "down";
  if (d[0] === -1 && d[1] === 0) return "left";
  return "right";
};

const stringToDir = (s: string): [number, number] => {
  if (s === "up") return [0, -1];
  if (s === "down") return [0, 1];
  if (s === "left") return [-1, 0];
  return [1, 0];
};

function computeReward(agent: AgentState, nx: number, ny: number, goalX: number, goalY: number): number {
  const prevDist = Math.abs(agent.x - goalX) + Math.abs(agent.y - goalY);
  const newDist = Math.abs(nx - goalX) + Math.abs(ny - goalY);
  const posKey = `${nx},${ny}`;
  let reward = 0;
  if (newDist < prevDist) reward += 1.0;
  else if (newDist > prevDist) reward -= 0.3;
  if (!agent.visitedSet.has(posKey)) reward += 0.5;
  else reward -= 0.2;
  if (nx === goalX && ny === goalY) reward += 10.0;
  return reward;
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

  if (dirs.length >= 3) agent.junctionDecisions++;
  if (dirs.length === 1 && agent.trail.length > 2) agent.deadEndsHit++;

  let chosen: [number, number];

  switch (strategyIndex) {
    case 0: { // Wall Follower
      const ld = agent.lastDirection;
      if (ld) {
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
    case 1: { // Spiral Explorer
      const tick = agent.trail.length;
      const spiralDirs: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const phase = Math.floor(tick / 8) % 4;
      const preferred = spiralDirs[phase];
      chosen = dirs.find(([dx, dy]) => dx === preferred[0] && dy === preferred[1])
        || dirs.find(([dx, dy]) => !agent.visitedSet.has(`${cx + dx},${cy + dy}`))
        || dirs[Math.floor(Math.random() * dirs.length)];
      break;
    }
    case 2: { // Random Walk
      const unvisited = dirs.filter(([dx, dy]) => !agent.visitedSet.has(`${cx + dx},${cy + dy}`));
      chosen = unvisited.length > 0 && Math.random() > 0.3
        ? unvisited[Math.floor(Math.random() * unvisited.length)]
        : dirs[Math.floor(Math.random() * dirs.length)];
      break;
    }
    case 3: { // Greedy Pathfinder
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
    case 4: { // Backtrack Learner
      const unvisited = dirs.filter(([dx, dy]) => !agent.visitedSet.has(`${cx + dx},${cy + dy}`));
      if (unvisited.length > 0) {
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

  // Track streaks
  if (agent.lastDirection && chosen[0] === agent.lastDirection[0] && chosen[1] === agent.lastDirection[1]) {
    agent.straightRunLength++;
  } else {
    agent.straightRunLength = 0;
  }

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

  // Compute reward and update Q-table
  const reward = computeReward(agent, nx, ny, COLS - 2, ROWS - 2);
  const actionStr = dirToString(chosen);
  updateAgentQTable(agent, actionStr, reward, mazeGrid, COLS, ROWS, agent.trail.length);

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
  if (agent.trail.length > MAX_TRAIL) agent.trail.shift();

  if (Math.abs(nx - (COLS - 2)) < 1 && Math.abs(ny - (ROWS - 2)) < 1) {
    agent.reachedGoal = true;
    agent.goalReachedTick = agent.trail.length;
  }
}

/** Move agent using a transferred Q-table */
function moveAgentByQTable(
  agent: AgentState,
  mazeGrid: boolean[][],
  qTableMap: Map<string, { action: string; value: number }>,
  explorationRate: number,
): void {
  if (agent.reachedGoal) return;
  const cx = Math.round(agent.x);
  const cy = Math.round(agent.y);
  const dirs = getAvailableDirs(cx, cy, mazeGrid);
  if (dirs.length === 0) return;

  if (dirs.length >= 3) agent.junctionDecisions++;
  if (dirs.length === 1 && agent.trail.length > 2) agent.deadEndsHit++;

  let chosen: [number, number];

  // Look up Q-table
  const stateKey = encodeState(cx, cy, mazeGrid, COLS, ROWS);
  const qEntry = qTableMap.get(stateKey);

  if (qEntry && Math.random() > explorationRate) {
    // Use transferred knowledge
    const qDir = stringToDir(qEntry.action);
    const isValid = dirs.some(([dx, dy]) => dx === qDir[0] && dy === qDir[1]);
    if (isValid) {
      chosen = qDir;
    } else {
      // Q-table action not available, fall back to greedy
      const goalX = COLS - 2;
      const goalY = ROWS - 2;
      const scored = dirs.map(([dx, dy]) => ({
        dx, dy,
        score: Math.abs(cx + dx - goalX) + Math.abs(cy + dy - goalY),
      }));
      scored.sort((a, b) => a.score - b.score);
      chosen = [scored[0].dx, scored[0].dy];
    }
  } else {
    // Explore randomly with unvisited preference
    const unvisited = dirs.filter(([dx, dy]) => !agent.visitedSet.has(`${cx + dx},${cy + dy}`));
    chosen = unvisited.length > 0
      ? unvisited[Math.floor(Math.random() * unvisited.length)]
      : dirs[Math.floor(Math.random() * dirs.length)];
  }

  if (agent.lastDirection && chosen[0] === agent.lastDirection[0] && chosen[1] === agent.lastDirection[1]) {
    agent.straightRunLength++;
  } else {
    agent.straightRunLength = 0;
  }

  agent.lastDirection = chosen;
  const nx = cx + chosen[0];
  const ny = cy + chosen[1];

  const reward = computeReward(agent, nx, ny, COLS - 2, ROWS - 2);
  updateAgentQTable(agent, dirToString(chosen), reward, mazeGrid, COLS, ROWS, agent.trail.length);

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
  if (agent.trail.length > MAX_TRAIL) agent.trail.shift();

  if (Math.abs(nx - (COLS - 2)) < 1 && Math.abs(ny - (ROWS - 2)) < 1) {
    agent.reachedGoal = true;
    agent.goalReachedTick = agent.trail.length;
  }
}

function createAgent(id: number, name: string, color: string): AgentState {
  return {
    id,
    name,
    color,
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
    qTable: new Map(),
    trace: [],
  };
}

// ---- Component ----
/* ---- Collapsible Info Panel ---- */
function MazeInfoPanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-6 rounded-xl overflow-hidden" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-4 text-left">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
          <span className="text-sm font-display font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>How This Simulation Works</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} /> : <ChevronDown className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>
            Five AI agents navigate a procedurally generated maze using different strategies. As they explore, each agent builds a Q-table — a lookup table mapping positions to movement decisions. When an agent discovers an efficient path or behavior, it becomes a transferable pattern that can be shared with other agents.
          </p>
          <div>
            <h4 className="text-xs font-display font-semibold mb-2" style={{ color: "oklch(0.85 0.18 192)" }}>Agent Strategies</h4>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                { name: "Wall Follower", color: "oklch(0.85 0.18 192)", desc: "Always keeps a wall on one side and follows it. Guaranteed to find the exit in simply-connected mazes, but can be slow in complex ones." },
                { name: "Spiral Explorer", color: "oklch(0.65 0.22 285)", desc: "Expands outward in a spiral pattern from the start. Provides systematic coverage of the maze space." },
                { name: "Random Walk", color: "oklch(0.78 0.16 75)", desc: "Moves in random directions. Serves as a baseline — surprisingly effective in small mazes but inefficient in large ones." },
                { name: "Greedy Pathfinder", color: "oklch(0.7 0.2 25)", desc: "Always moves toward the goal using the shortest straight-line distance. Fast when the path is clear, but gets stuck in dead ends." },
                { name: "Backtrack Learner", color: "oklch(0.75 0.15 160)", desc: "Explores new paths and backtracks from dead ends. Remembers visited cells to avoid repeating mistakes." },
              ].map(s => (
                <div key={s.name} className="rounded-lg p-2.5" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                    <span className="text-xs font-display font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>{s.name}</span>
                  </div>
                  <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.85 0.18 192)" }}>What Are Q-Tables?</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              A Q-table maps each state (agent position + surroundings) to a value for each possible action (move up/down/left/right). Higher values mean the agent learned that action leads to better outcomes. These tables are the “knowledge” that gets transferred and traded on the Marketplace.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.85 0.18 192)" }}>Transfer Arena</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              Switch to Transfer Arena mode to test a pattern’s value. A Teacher agent shares its Q-table with Taught students, while Self-Taught students learn from scratch. The performance gap proves the real training value of discovered patterns.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Simulation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [agentDisplay, setAgentDisplay] = useState<{
    name: string; color: string; efficiency: number;
    reachedGoal: boolean; patternsFound: number;
    hasTransfer?: boolean;
  }[]>([]);
  const [patterns, setPatterns] = useState<DiscoveredPattern[]>([]);
  const [newPatternFlash, setNewPatternFlash] = useState<string | null>(null);
  const [environment, setEnvironment] = useState<Environment>("maze");
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null);
  const [availablePatterns, setAvailablePatterns] = useState<DiscoveredPattern[]>([]);
  const [transferStats, setTransferStats] = useState<{
    taught: { reached: number; total: number; avgTicks: number };
    selfTaught: { reached: number; total: number; avgTicks: number };
  } | null>(null);

  const mazeRef = useRef<{ grid: boolean[][]; openCells: number }>({ grid: [], openCells: 0 });
  const agentsRef = useRef<AgentState[]>([]);
  const runningRef = useRef(false);
  const firedDetectorsRef = useRef(new Set<string>());
  const sessionPatternsRef = useRef<DiscoveredPattern[]>([]);
  const environmentRef = useRef<Environment>("maze");
  const transferQTableRef = useRef<Map<string, { action: string; value: number }> | null>(null);
  const mazeCanvasRef = useRef<OffscreenCanvas | HTMLCanvasElement | null>(null);
  const mazeDirtyRef = useRef(true);
  const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [autoPaused, setAutoPaused] = useState(false);

  const initMaze = useCallback(() => {
    const m = generateMaze(COLS, ROWS);
    mazeRef.current = m;
    return m;
  }, []);

  const initMazeAgents = useCallback(() => {
    const newAgents: AgentState[] = Array.from({ length: 5 }, (_, i) =>
      createAgent(i, strategies[i], agentColors[i])
    );
    agentsRef.current = newAgents;
    firedDetectorsRef.current = new Set();
    sessionPatternsRef.current = [];
    transferQTableRef.current = null;
    setPatterns([]);
    setTick(0);
    setTransferStats(null);
    updateAgentDisplay(newAgents, 0);
  }, []);

  const initTransferAgents = useCallback((qTable: Map<string, { action: string; value: number }>) => {
    const agents: AgentState[] = [];
    // Teacher (already solved — we show them at goal)
    const teacher = createAgent(0, "Teacher (Source)", teacherColor);
    teacher.reachedGoal = true;
    teacher.goalReachedTick = 0;
    teacher.x = COLS - 2;
    teacher.y = ROWS - 2;
    agents.push(teacher);

    // 3 taught students (have the Q-table)
    for (let i = 0; i < 3; i++) {
      const s = createAgent(i + 1, `Student ${i + 1} (Taught)`, taughtStudentColors[i]);
      s.hasTransferredKnowledge = true;
      agents.push(s);
    }

    // 2 self-taught students (no Q-table)
    for (let i = 0; i < 2; i++) {
      const s = createAgent(i + 4, `Student ${i + 4} (Self-taught)`, selfTaughtColors[i]);
      s.hasTransferredKnowledge = false;
      agents.push(s);
    }

    agentsRef.current = agents;
    transferQTableRef.current = qTable;
    firedDetectorsRef.current = new Set();
    sessionPatternsRef.current = [];
    setPatterns([]);
    setTick(0);
    setTransferStats(null);
    updateAgentDisplay(agents, 0);
  }, []);

  const updateAgentDisplay = (agents: AgentState[], openCells: number) => {
    setAgentDisplay(
      agents.map((a) => ({
        name: a.name,
        color: a.color,
        efficiency: openCells > 0 ? Math.round((a.totalCellsExplored / openCells) * 100) : 0,
        reachedGoal: a.reachedGoal,
        patternsFound: sessionPatternsRef.current.filter((p) => p.discovererAgent === a.name).length,
        hasTransfer: a.hasTransferredKnowledge,
      }))
    );
  };

  // Load available patterns with Q-tables for transfer arena
  useEffect(() => {
    const all = getPatterns();
    setAvailablePatterns(all.filter((p) => p.qTable && p.qTable.length > 0 && (p.environment?.startsWith("Maze") || p.environment?.startsWith("Transfer Arena") || !p.environment)));
  }, [environment]);

  useEffect(() => {
    initMaze();
    initMazeAgents();
  }, [initMaze, initMazeAgents]);

  // Pre-render maze to offscreen canvas when maze changes
  const renderMazeToOffscreen = useCallback((grid: boolean[][], env: Environment) => {
    const w = COLS * CELL;
    const h = ROWS * CELL;
    let offscreen: OffscreenCanvas | HTMLCanvasElement;
    try {
      offscreen = new OffscreenCanvas(w, h);
    } catch {
      offscreen = document.createElement("canvas");
      offscreen.width = w;
      offscreen.height = h;
    }
    const octx = offscreen.getContext("2d") as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
    if (!octx) return;
    octx.clearRect(0, 0, w, h);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (grid[y]?.[x]) {
          octx.fillStyle = env === "transfer" ? "rgba(40, 25, 50, 0.8)" : "rgba(30, 30, 60, 0.8)";
          octx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
    }
    mazeCanvasRef.current = offscreen;
    mazeDirtyRef.current = false;
  }, []);

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = COLS * CELL;
    canvas.height = ROWS * CELL;

    let frameCount = 0;
    let lastFrameTime = 0;

    const draw = (timestamp?: number) => {
      // Throttle frame rate
      if (timestamp && timestamp - lastFrameTime < FRAME_THROTTLE_MS) {
        animRef.current = requestAnimationFrame(draw);
        return;
      }
      lastFrameTime = timestamp || 0;

      const { grid: mazeGrid, openCells } = mazeRef.current;
      if (!mazeGrid.length) {
        animRef.current = requestAnimationFrame(draw);
        return;
      }
      const currentAgents = agentsRef.current;
      const env = environmentRef.current;

      // Only render visuals every N frames to reduce GPU load
      const shouldRender = frameCount % RENDER_EVERY_N_FRAMES === 0;

      if (shouldRender) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw maze from cached offscreen canvas
        if (mazeDirtyRef.current || !mazeCanvasRef.current) {
          renderMazeToOffscreen(mazeGrid, env);
        }
        if (mazeCanvasRef.current) {
          ctx.drawImage(mazeCanvasRef.current as any, 0, 0);
        }
      }

      if (shouldRender) {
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
      }

      // Move agents
      if (runningRef.current && frameCount % TICK_INTERVAL === 0) {
        const currentTick = Math.floor(frameCount / TICK_INTERVAL);

        // Auto-pause at tick limit
        if (currentTick >= AUTO_PAUSE_TICK) {
          runningRef.current = false;
          setRunning(false);
          setAutoPaused(true);
          setTick(currentTick);
          setPatterns([...sessionPatternsRef.current]);
          updateAgentDisplay(currentAgents, openCells);
          toast.success(`Simulation auto-paused at tick ${AUTO_PAUSE_TICK}. All discoverable patterns have been found.`);
          frameCount++;
          animRef.current = requestAnimationFrame(draw);
          return;
        }

        for (let i = 0; i < currentAgents.length; i++) {
          const agent = currentAgents[i];
          if (agent.reachedGoal) continue;

          if (env === "transfer") {
            // Skip teacher (index 0, already at goal)
            if (i === 0) continue;
            if (agent.hasTransferredKnowledge && transferQTableRef.current) {
              // Taught students use Q-table with low exploration
              moveAgentByQTable(agent, mazeGrid, transferQTableRef.current, 0.15);
            } else {
              // Self-taught students use random walk with greedy bias
              moveAgentByStrategy(agent, mazeGrid, 2); // Random Walk
            }
          } else {
            moveAgentByStrategy(agent, mazeGrid, i);
          }
        }

        // Pattern detection every 10 ticks
        if (currentTick % 10 === 0) {
          for (const agent of currentAgents) {
            if (agent.id === 0 && env === "transfer") continue; // skip teacher
            // Cap Q-table size to prevent memory growth
            if (agent.qTable.size > MAX_QTABLE_SIZE) {
              // Evict least-visited entries
              const entries = Array.from(agent.qTable.entries());
              entries.sort((a, b) => a[1].visits - b[1].visits);
              const toRemove = entries.slice(0, entries.length - MAX_QTABLE_SIZE + 50);
              for (const [key] of toRemove) agent.qTable.delete(key);
            }
            const newPatterns = detectPatterns(
              agent,
              currentTick,
              COLS,
              ROWS,
              openCells,
              env === "transfer" ? `Transfer Arena ${COLS}x${ROWS}` : `Maze ${COLS}x${ROWS}`,
              firedDetectorsRef.current,
              mazeGrid,
            );
            for (const p of newPatterns) {
              savePattern(p);
              sessionPatternsRef.current.unshift(p);
              if (sessionPatternsRef.current.length > MAX_PATTERNS_DISPLAY) {
                sessionPatternsRef.current.length = MAX_PATTERNS_DISPLAY;
              }
              setNewPatternFlash(p.id);
              if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
              flashTimeoutRef.current = setTimeout(() => setNewPatternFlash(null), 2000);
            }
          }
        }

        // Update transfer stats
        if (env === "transfer" && currentTick % 20 === 0) {
          const taught = currentAgents.filter((a) => a.hasTransferredKnowledge);
          const selfTaught = currentAgents.filter((a) => a.hasTransferredKnowledge === false && a.id !== 0);
          setTransferStats({
            taught: {
              reached: taught.filter((a) => a.reachedGoal).length,
              total: taught.length,
              avgTicks: taught.reduce((s, a) => s + (a.goalReachedTick || currentTick), 0) / Math.max(1, taught.length),
            },
            selfTaught: {
              reached: selfTaught.filter((a) => a.reachedGoal).length,
              total: selfTaught.length,
              avgTicks: selfTaught.reduce((s, a) => s + (a.goalReachedTick || currentTick), 0) / Math.max(1, selfTaught.length),
            },
          });
        }

        // Throttled React state update
        if (currentTick % 5 === 0) {
          setTick(currentTick);
          setPatterns([...sessionPatternsRef.current]);
          updateAgentDisplay(currentAgents, openCells);
        }
      }

      if (shouldRender) {
      // Draw agent trails
      for (const agent of currentAgents) {
        if (agent.trail.length < 2) continue;
        const startIdx = Math.max(0, agent.trail.length - MAX_TRAIL);
        ctx.strokeStyle = `rgba(${agent.color}, 0.12)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(agent.trail[startIdx].x * CELL + CELL / 2, agent.trail[startIdx].y * CELL + CELL / 2);
        for (let j = startIdx + 1; j < agent.trail.length; j++) {
          ctx.lineTo(agent.trail[j].x * CELL + CELL / 2, agent.trail[j].y * CELL + CELL / 2);
        }
        ctx.stroke();
      }

      // Draw agents
      for (const agent of currentAgents) {
        if (agent.id === 0 && env === "transfer") {
          // Teacher at goal — draw with crown/star
          ctx.fillStyle = `rgba(${agent.color}, 0.3)`;
          ctx.beginPath();
          ctx.arc((COLS - 2) * CELL + CELL / 2, (ROWS - 2) * CELL + CELL / 2, CELL, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(${agent.color}, 0.9)`;
          ctx.beginPath();
          ctx.arc((COLS - 2) * CELL + CELL / 2, (ROWS - 2) * CELL + CELL / 2, CELL / 2.5, 0, Math.PI * 2);
          ctx.fill();
          // Draw T for teacher
          ctx.fillStyle = "rgba(0,0,0,0.7)";
          ctx.font = "bold 10px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("T", (COLS - 2) * CELL + CELL / 2, (ROWS - 2) * CELL + CELL / 2);
          continue;
        }
        if (agent.reachedGoal) {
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

        // Draw transfer indicator for taught students
        if (env === "transfer" && agent.hasTransferredKnowledge) {
          ctx.strokeStyle = `rgba(${agent.color}, 0.4)`;
          ctx.lineWidth = 1;
          ctx.setLineDash([2, 2]);
          ctx.beginPath();
          ctx.arc(agent.x * CELL + CELL / 2, agent.y * CELL + CELL / 2, CELL * 0.7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      } // end shouldRender

      frameCount++;
      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animRef.current);
      if (flashTimeoutRef.current) clearTimeout(flashTimeoutRef.current);
    };
  }, [renderMazeToOffscreen]);

  const toggleRunning = () => {
    runningRef.current = !runningRef.current;
    setRunning(!running);
    if (!running) {
      toast.success(
        environment === "transfer"
          ? "Transfer Arena started — watch taught vs self-taught students"
          : "Simulation started — patterns with Q-tables will be discovered"
      );
    }
  };

  const resetSim = () => {
    runningRef.current = false;
    setRunning(false);
    setAutoPaused(false);
    mazeDirtyRef.current = true;
    initMaze();
    if (environmentRef.current === "transfer" && transferQTableRef.current) {
      initTransferAgents(transferQTableRef.current);
    } else {
      initMazeAgents();
    }
    toast("Environment regenerated");
  };

  const switchEnvironment = (env: Environment) => {
    runningRef.current = false;
    setRunning(false);
    setAutoPaused(false);
    setEnvironment(env);
    environmentRef.current = env;
    mazeDirtyRef.current = true;
    initMaze();
    if (env === "maze") {
      initMazeAgents();
    }
    // For transfer, user needs to select a pattern first
  };

  const startTransferArena = (patternId: string) => {
    const pattern = getPatterns().find((p) => p.id === patternId);
    if (!pattern?.qTable) {
      toast.error("This pattern has no Q-table data for transfer");
      return;
    }
    // Build Q-table map
    const qMap = new Map<string, { action: string; value: number }>();
    for (const entry of pattern.qTable) {
      qMap.set(entry.state, { action: entry.action, value: entry.value });
    }
    setSelectedPattern(patternId);
    environmentRef.current = "transfer";
    initMaze();
    initTransferAgents(qMap);
    toast.success(`Transfer Arena loaded with "${pattern.name}" — press Start to begin`);
  };

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
       <ParticleField className="opacity-30" />
      <SimulationOnboarding environmentId="maze" environmentName="Maze Explorer" />
      <div className="relative z-10 pt-20 pb-8">
        <div className="container">
          <div className="flex items-center gap-3 mb-4">
            <Link href="/simulation"><span className="flex items-center gap-1 text-sm" style={{ color: "oklch(0.85 0.18 192)" }}><ArrowLeft className="w-4 h-4" /> Back to Environments</span></Link>
          </div>
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                {environment === "transfer" ? "Knowledge Transfer Arena" : "Learning Simulation"}
              </h1>
              <p className="text-sm mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>
                {environment === "transfer"
                  ? "Watch taught students outperform self-taught ones — proving pattern value"
                  : "AI agents discover strategies and build transferable Q-tables"}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Environment Selector */}
              <div
                className="flex rounded-lg overflow-hidden"
                style={{ border: "1px solid oklch(0.2 0.02 280)" }}
              >
                <button
                  onClick={() => switchEnvironment("maze")}
                  className="px-3 py-1.5 text-xs font-display font-medium flex items-center gap-1.5 transition-colors"
                  style={{
                    background: environment === "maze" ? "oklch(0.85 0.18 192 / 0.15)" : "oklch(0.12 0.015 280)",
                    color: environment === "maze" ? "oklch(0.85 0.18 192)" : "oklch(0.5 0.02 250)",
                  }}
                >
                  <Brain className="w-3.5 h-3.5" />
                  Maze Explorer
                </button>
                <button
                  onClick={() => switchEnvironment("transfer")}
                  className="px-3 py-1.5 text-xs font-display font-medium flex items-center gap-1.5 transition-colors"
                  style={{
                    background: environment === "transfer" ? "oklch(0.65 0.22 285 / 0.15)" : "oklch(0.12 0.015 280)",
                    color: environment === "transfer" ? "oklch(0.65 0.22 285)" : "oklch(0.5 0.02 250)",
                    borderLeft: "1px solid oklch(0.2 0.02 280)",
                  }}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Transfer Arena
                </button>
              </div>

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

          {/* How It Works — collapsible info panel */}
          <MazeInfoPanel />

          {/* Transfer Arena Pattern Selector */}
          {environment === "transfer" && !selectedPattern && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-5 rounded-xl"
              style={{
                background: "oklch(0.1 0.012 280)",
                border: "1px solid oklch(0.65 0.22 285 / 0.2)",
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <GraduationCap className="w-5 h-5" style={{ color: "oklch(0.65 0.22 285)" }} />
                <h2 className="font-display text-base font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                  Select a Pattern to Transfer
                </h2>
              </div>
              <p className="text-xs mb-4" style={{ color: "oklch(0.5 0.02 250)" }}>
                Choose a pattern with a Q-table. Taught students will use this knowledge; self-taught students will learn from scratch.
                {availablePatterns.length === 0 && " Run the Maze Explorer first to discover patterns with Q-tables."}
              </p>
              {availablePatterns.length > 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {availablePatterns.slice(0, 6).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => startTransferArena(p.id)}
                      className="p-3 rounded-lg text-left transition-colors"
                      style={{
                        background: "oklch(0.13 0.015 280)",
                        border: "1px solid oklch(0.2 0.02 280)",
                      }}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="w-2 h-2 rounded-full" style={{ background: `rgb(${p.discovererColor})` }} />
                        <span className="font-display text-xs font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                          {p.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[10px]">
                        <span style={{ color: "oklch(0.85 0.18 192)" }}>{p.efficiency}% eff.</span>
                        <span style={{ color: "oklch(0.65 0.22 285)" }}>{p.qTable?.length} states</span>
                        <span style={{ color: "oklch(0.5 0.02 250)" }}>{p.discovererAgent}</span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <Link href="/simulation">
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    className="px-4 py-2 rounded-lg text-xs font-display font-medium flex items-center gap-2"
                    style={{
                      background: "oklch(0.85 0.18 192 / 0.15)",
                      color: "oklch(0.85 0.18 192)",
                      border: "1px solid oklch(0.85 0.18 192 / 0.3)",
                    }}
                    onClick={() => switchEnvironment("maze")}
                  >
                    <Play className="w-3.5 h-3.5" />
                    Run Maze Explorer First
                  </motion.button>
                </Link>
              )}
            </motion.div>
          )}

          {/* Main Layout */}
          <div className="grid lg:grid-cols-[1fr_340px] gap-6">
            {/* Simulation Canvas */}
            <div
              className="rounded-xl overflow-hidden"
              style={{
                background: "oklch(0.06 0.008 280)",
                border: environment === "transfer"
                  ? "1px solid oklch(0.65 0.22 285 / 0.2)"
                  : "1px solid oklch(0.18 0.02 280)",
              }}
            >
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Eye className="w-4 h-4" style={{ color: environment === "transfer" ? "oklch(0.65 0.22 285)" : "oklch(0.85 0.18 192)" }} />
                  <span className="font-mono text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>
                    {environment === "transfer" ? "TRANSFER ARENA" : "MAZE ENVIRONMENT"} — TICK {tick}
                  </span>
                  {running && (
                    <span className="ml-2 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "oklch(0.7 0.18 150)" }} />
                      <span className="text-[10px] font-mono" style={{ color: "oklch(0.7 0.18 150)" }}>LIVE</span>
                    </span>
                  )}
                  {autoPaused && (
                    <span className="ml-2 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: "oklch(0.78 0.16 75)" }} />
                      <span className="text-[10px] font-mono" style={{ color: "oklch(0.78 0.16 75)" }}>COMPLETE</span>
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
                className="px-4 py-3 flex flex-wrap gap-3 border-t"
                style={{ borderColor: "oklch(0.15 0.015 280)" }}
              >
                {agentDisplay.map((agent, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 px-2 py-1 rounded-md text-xs"
                    style={{
                      background: `rgba(${agent.color}, 0.08)`,
                      border: `1px solid rgba(${agent.color}, 0.15)`,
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
                    {agent.hasTransfer && (
                      <GraduationCap className="w-3 h-3" style={{ color: "oklch(0.65 0.22 285)" }} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Right Panel */}
            <div className="flex flex-col gap-4">
              {/* Transfer Stats (only in transfer mode) */}
              {environment === "transfer" && transferStats && (
                <div
                  className="rounded-xl p-4"
                  style={{
                    background: "linear-gradient(135deg, oklch(0.1 0.02 285 / 0.5), oklch(0.1 0.012 280))",
                    border: "1px solid oklch(0.65 0.22 285 / 0.2)",
                  }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <GraduationCap className="w-4 h-4" style={{ color: "oklch(0.65 0.22 285)" }} />
                    <span className="font-display text-sm font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                      Transfer Effectiveness
                    </span>
                  </div>
                  <div className="space-y-3">
                    <div className="p-3 rounded-lg" style={{ background: "oklch(0.13 0.015 280)" }}>
                      <div className="text-[10px] font-mono mb-1" style={{ color: "oklch(0.85 0.18 192)" }}>
                        TAUGHT STUDENTS (with Q-table)
                      </div>
                      <div className="flex items-center gap-4">
                        <div>
                          <div className="font-display text-lg font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                            {transferStats.taught.reached}/{transferStats.taught.total}
                          </div>
                          <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>reached goal</div>
                        </div>
                        <div>
                          <div className="font-display text-lg font-bold" style={{ color: "oklch(0.85 0.18 192)" }}>
                            {Math.round(transferStats.taught.avgTicks)}
                          </div>
                          <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>avg ticks</div>
                        </div>
                      </div>
                    </div>
                    <div className="p-3 rounded-lg" style={{ background: "oklch(0.13 0.015 280)" }}>
                      <div className="text-[10px] font-mono mb-1" style={{ color: "oklch(0.65 0.2 25)" }}>
                        SELF-TAUGHT STUDENTS (no Q-table)
                      </div>
                      <div className="flex items-center gap-4">
                        <div>
                          <div className="font-display text-lg font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                            {transferStats.selfTaught.reached}/{transferStats.selfTaught.total}
                          </div>
                          <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>reached goal</div>
                        </div>
                        <div>
                          <div className="font-display text-lg font-bold" style={{ color: "oklch(0.65 0.2 25)" }}>
                            {Math.round(transferStats.selfTaught.avgTicks)}
                          </div>
                          <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>avg ticks</div>
                        </div>
                      </div>
                    </div>
                    {transferStats.taught.reached > 0 && transferStats.selfTaught.avgTicks > 0 && (
                      <div className="text-center py-2">
                        <span className="text-xs font-display" style={{ color: "oklch(0.78 0.16 75)" }}>
                          Speedup: {(transferStats.selfTaught.avgTicks / Math.max(1, transferStats.taught.avgTicks)).toFixed(1)}x faster with transfer
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Agent Performance */}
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
                          <Tooltip><TooltipTrigger asChild><span className="cursor-help border-b border-dotted" style={{ color: "oklch(0.7 0.015 250)", borderColor: "oklch(0.25 0.01 250)" }}>{agent.name}</span></TooltipTrigger><TooltipContent className="max-w-[220px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>{MAZE_STRATEGY_TIPS[agent.name] || agent.name}</TooltipContent></Tooltip>
                          <Tooltip><TooltipTrigger asChild><span className="font-mono cursor-help" style={{ color: `rgba(${agent.color}, 0.8)` }}>{agent.efficiency}%</span></TooltipTrigger><TooltipContent style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Maze exploration progress — % of open cells visited</TooltipContent></Tooltip>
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
                        {environment === "transfer"
                          ? "Select a pattern and start the arena."
                          : "Start the simulation to discover patterns."}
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
                              <div className="flex items-center gap-1.5">
                                <span className="font-display text-xs font-semibold" style={{ color: "oklch(0.9 0.005 250)" }}>
                                  {pattern.name}
                                </span>
                                {pattern.qTable && pattern.qTable.length > 0 && (
                                  <span
                                    className="text-[8px] px-1 py-0.5 rounded font-mono"
                                    style={{ background: "oklch(0.65 0.22 285 / 0.2)", color: "oklch(0.65 0.22 285)" }}
                                  >
                                    Q-TABLE
                                  </span>
                                )}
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
                          {/* View detail link */}
                          <Link href={`/pattern/${pattern.id}`}>
                            <span className="text-[10px] mt-2 inline-flex items-center gap-1" style={{ color: "oklch(0.85 0.18 192)" }}>
                              View Details <ArrowRight className="w-2.5 h-2.5" />
                            </span>
                          </Link>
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
