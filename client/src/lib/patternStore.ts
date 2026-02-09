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
const MAX_STORED_PATTERNS = 100;
const MAX_QTABLE_ENTRIES_STORED = 150; // cap Q-table entries when saving
const MAX_TRACE_ENTRIES_STORED = 200; // cap trace entries when saving

// ---- Data Size Management ----

/** Trim a pattern's heavy data to keep localStorage small */
function trimPatternData(p: DiscoveredPattern): DiscoveredPattern {
  if (p.qTable && p.qTable.length > MAX_QTABLE_ENTRIES_STORED) {
    // Keep only the highest-visited entries
    p.qTable.sort((a, b) => b.visits - a.visits);
    p.qTable = p.qTable.slice(0, MAX_QTABLE_ENTRIES_STORED);
  }
  if (p.trace && p.trace.length > MAX_TRACE_ENTRIES_STORED) {
    // Keep evenly spaced samples
    const step = Math.ceil(p.trace.length / MAX_TRACE_ENTRIES_STORED);
    p.trace = p.trace.filter((_, i) => i % step === 0);
  }
  return p;
}

/** Check localStorage size and trim if needed */
function ensureStorageFits(): void {
  try {
    const raw = localStorage.getItem(PATTERNS_KEY);
    if (raw && raw.length > 3_000_000) { // > 3MB — trim aggressively
      const patterns: DiscoveredPattern[] = JSON.parse(raw);
      // Keep only the newest MAX_STORED_PATTERNS/2 patterns
      const trimmed = patterns.slice(0, Math.floor(MAX_STORED_PATTERNS / 2)).map(trimPatternData);
      localStorage.setItem(PATTERNS_KEY, JSON.stringify(trimmed));
    }
  } catch {
    // If parsing fails, clear corrupted data
    localStorage.removeItem(PATTERNS_KEY);
  }
}

// Run on module load to prevent freeze on page load
ensureStorageFits();

// ---- Patterns ----

// Cache to avoid re-parsing JSON on every call
let _patternsCache: DiscoveredPattern[] | null = null;
let _patternsCacheVersion = 0;

export function getPatterns(): DiscoveredPattern[] {
  try {
    const raw = localStorage.getItem(PATTERNS_KEY);
    if (!raw) return [];
    // Simple cache: only re-parse if the raw string length changed
    if (_patternsCache && raw.length === _patternsCacheVersion) {
      return _patternsCache;
    }
    _patternsCache = JSON.parse(raw);
    _patternsCacheVersion = raw.length;
    return _patternsCache!;
  } catch {
    return [];
  }
}

export function getPatternById(id: string): DiscoveredPattern | null {
  const patterns = getPatterns();
  return patterns.find((p) => p.id === id) || null;
}

export function savePattern(pattern: DiscoveredPattern): void {
  const trimmed = trimPatternData({ ...pattern });
  const patterns = getPatterns().slice(); // copy to avoid mutating cache
  patterns.unshift(trimmed);
  if (patterns.length > MAX_STORED_PATTERNS) patterns.length = MAX_STORED_PATTERNS;
  _patternsCache = null; // invalidate cache
  try {
    localStorage.setItem(PATTERNS_KEY, JSON.stringify(patterns));
  } catch {
    // localStorage full — trim harder
    const smaller = patterns.slice(0, 50).map(trimPatternData);
    localStorage.setItem(PATTERNS_KEY, JSON.stringify(smaller));
  }
  window.dispatchEvent(new CustomEvent("spiritverse-pattern-update"));
}

export function incrementPatternUses(patternId: string): void {
  const patterns = getPatterns().slice();
  const p = patterns.find((x) => x.id === patternId);
  if (p) {
    p.uses++;
    _patternsCache = null;
    localStorage.setItem(PATTERNS_KEY, JSON.stringify(patterns));
  }
}

export function updatePatternTransferStats(
  patternId: string,
  stats: { transferSuccessRate: number; speedupFactor: number },
): void {
  const patterns = getPatterns().slice();
  const p = patterns.find((x) => x.id === patternId);
  if (p && p.transferStats) {
    p.transferStats.transferSuccessRate = stats.transferSuccessRate;
    p.transferStats.speedupFactor = stats.speedupFactor;
    _patternsCache = null;
    localStorage.setItem(PATTERNS_KEY, JSON.stringify(patterns));
  }
}

export function clearPatterns(): void {
  localStorage.removeItem(PATTERNS_KEY);
  localStorage.removeItem(PATTERN_COUNTER_KEY);
  _patternsCache = null;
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
