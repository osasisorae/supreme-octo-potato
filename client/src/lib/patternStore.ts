/**
 * SpiritVerse Pattern Store
 * localStorage-backed persistence for discovered patterns and simulation runs.
 * Patterns now include Q-tables (state→action maps) for real transfer learning.
 */

/** A Q-table entry: given a state key, what's the best action and its value */
export interface QEntry {
  state: string;       // e.g. "3,5|walls:1010" (position + wall config)
  action: string;      // e.g. "right" | "down" | "up" | "left"
  value: number;       // Q-value (higher = better)
  visits: number;      // how many times this state was visited
}

/** A state-action trace entry for replay */
export interface TraceEntry {
  tick: number;
  x: number;
  y: number;
  action: string;
  reward: number;      // computed retroactively
}

export interface DiscoveredPattern {
  id: string;
  name: string;
  description: string;
  type: "Navigation" | "Memory" | "Optimization" | "Strategy" | "Transfer";
  efficiency: number;
  discovererAgent: string;
  discovererColor: string;
  environment: string;
  triggerCondition: string;
  discoveredAt: number;
  simulationTick: number;
  uses: number;
  remixes: number;
  surgePrice: number;
  priceChange: number;
  // Transfer learning data
  qTable?: QEntry[];              // the policy — state→action map
  trace?: TraceEntry[];           // state-action-reward trace for replay
  mazeConfig?: {                  // environment config for reproducibility
    cols: number;
    rows: number;
    seed?: string;
  };
  transferStats?: {               // stats about transfer effectiveness
    sourceEfficiency: number;     // how well the source agent did
    transferSuccessRate?: number; // how well students did with this pattern
    speedupFactor?: number;       // how much faster students learned
  };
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

export function getPatternById(id: string): DiscoveredPattern | null {
  const patterns = getPatterns();
  return patterns.find((p) => p.id === id) || null;
}

export function savePattern(pattern: DiscoveredPattern): void {
  const patterns = getPatterns();
  patterns.unshift(pattern);
  // Keep max 200 patterns to avoid localStorage overflow
  if (patterns.length > 200) patterns.length = 200;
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

export function updatePatternTransferStats(
  patternId: string,
  stats: { transferSuccessRate: number; speedupFactor: number },
): void {
  const patterns = getPatterns();
  const p = patterns.find((x) => x.id === patternId);
  if (p && p.transferStats) {
    p.transferStats.transferSuccessRate = stats.transferSuccessRate;
    p.transferStats.speedupFactor = stats.speedupFactor;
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
  const transferPatterns = patterns.filter((p) => p.qTable && p.qTable.length > 0).length;

  return {
    totalPatterns: patterns.length,
    totalVolume,
    avgEfficiency: Math.round(avgEfficiency * 10) / 10,
    uniqueAgents,
    totalRuns: runs.length,
    transferPatterns,
  };
}

// ---- Export ----

export function exportPatternJSON(pattern: DiscoveredPattern): string {
  const exportData = {
    spiritverse_version: "2.0",
    pattern: {
      id: pattern.id,
      name: pattern.name,
      description: pattern.description,
      type: pattern.type,
      efficiency: pattern.efficiency,
      discoverer: pattern.discovererAgent,
      environment: pattern.environment,
      discovered_at: new Date(pattern.discoveredAt).toISOString(),
      simulation_tick: pattern.simulationTick,
    },
    policy: {
      format: "q-table",
      description: "State-action value map. Each entry maps a state (position + wall configuration) to the best action and its Q-value. Load this into an agent to transfer the learned navigation policy.",
      entries: pattern.qTable || [],
      total_states: pattern.qTable?.length || 0,
    },
    trace: {
      format: "state-action-reward",
      description: "Full trajectory of the agent's behavior. Can be used for imitation learning or behavioral cloning.",
      entries: pattern.trace || [],
      total_steps: pattern.trace?.length || 0,
    },
    environment: pattern.mazeConfig || null,
    transfer_stats: pattern.transferStats || null,
    usage: {
      how_to_use: "Load the policy.entries array into your agent. For each state your agent encounters, look up the matching state key and execute the recommended action. States are encoded as 'x,y|walls:UDLR' where UDLR is a binary string indicating wall presence (1) or absence (0) in Up/Down/Left/Right directions.",
      compatible_with: ["Q-learning agents", "SARSA agents", "Tabular RL", "Behavioral cloning"],
    },
  };
  return JSON.stringify(exportData, null, 2);
}
