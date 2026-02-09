/**
 * SpiritVerse Pattern Store
 * localStorage-backed persistence for discovered patterns and simulation runs.
 * This is the single source of truth shared between Simulation and Marketplace.
 */

export interface DiscoveredPattern {
  id: string;
  name: string;
  description: string;
  type: "Navigation" | "Memory" | "Optimization" | "Strategy";
  efficiency: number;
  discovererAgent: string;       // e.g. "Wall Follower"
  discovererColor: string;       // e.g. "0, 240, 255"
  environment: string;           // e.g. "Maze 32x22"
  triggerCondition: string;      // what the agent did to discover it
  discoveredAt: number;          // timestamp
  simulationTick: number;        // tick when discovered
  uses: number;                  // how many times viewed/applied
  remixes: number;               // derivative patterns
  surgePrice: number;            // mock $SURGE price
  priceChange: number;           // mock price change %
}

export interface SimulationRun {
  id: string;
  environment: string;
  startedAt: number;
  endedAt: number | null;
  totalTicks: number;
  patternsDiscovered: number;
  agentStats: {
    name: string;
    color: string;
    cellsExplored: number;
    efficiency: number;
    reachedGoal: boolean;
    patternsFound: number;
  }[];
}

const PATTERNS_KEY = "spiritverse_patterns";
const RUNS_KEY = "spiritverse_runs";
const PATTERN_COUNTER_KEY = "spiritverse_pattern_counter";

// ---- Patterns ----

export function getPatterns(): DiscoveredPattern[] {
  try {
    const raw = localStorage.getItem(PATTERNS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePattern(pattern: DiscoveredPattern): void {
  const patterns = getPatterns();
  patterns.unshift(pattern);
  localStorage.setItem(PATTERNS_KEY, JSON.stringify(patterns));
  window.dispatchEvent(new CustomEvent("spiritverse-pattern-update"));
}

export function incrementPatternUses(patternId: string): void {
  const patterns = getPatterns();
  const p = patterns.find((x) => x.id === patternId);
  if (p) {
    p.uses++;
    localStorage.setItem(PATTERNS_KEY, JSON.stringify(patterns));
  }
}

export function clearPatterns(): void {
  localStorage.removeItem(PATTERNS_KEY);
  localStorage.removeItem(PATTERN_COUNTER_KEY);
  window.dispatchEvent(new CustomEvent("spiritverse-pattern-update"));
}

export function getNextPatternNumber(): number {
  const raw = localStorage.getItem(PATTERN_COUNTER_KEY);
  const n = raw ? parseInt(raw, 10) + 1 : 1;
  localStorage.setItem(PATTERN_COUNTER_KEY, String(n));
  return n;
}

// ---- Simulation Runs ----

export function getRuns(): SimulationRun[] {
  try {
    const raw = localStorage.getItem(RUNS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveRun(run: SimulationRun): void {
  const runs = getRuns();
  runs.unshift(run);
  // Keep last 50 runs
  if (runs.length > 50) runs.length = 50;
  localStorage.setItem(RUNS_KEY, JSON.stringify(runs));
}

export function clearRuns(): void {
  localStorage.removeItem(RUNS_KEY);
}

// ---- Aggregate Stats ----

export function getMarketStats() {
  const patterns = getPatterns();
  const runs = getRuns();
  const totalVolume = patterns.reduce((sum, p) => sum + p.surgePrice, 0);
  const avgEfficiency =
    patterns.length > 0
      ? patterns.reduce((sum, p) => sum + p.efficiency, 0) / patterns.length
      : 0;
  const uniqueAgents = new Set(patterns.map((p) => p.discovererAgent)).size;

  return {
    totalPatterns: patterns.length,
    totalVolume,
    avgEfficiency: Math.round(avgEfficiency * 10) / 10,
    uniqueAgents,
    totalRuns: runs.length,
  };
}
