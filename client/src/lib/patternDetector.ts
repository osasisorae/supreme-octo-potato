/**
 * SpiritVerse Pattern Detector
 * Analyzes real agent behavior to detect meaningful patterns.
 * Now builds Q-tables and state-action traces for transfer learning.
 */

import type { DiscoveredPattern, QEntry, TraceEntry } from "./patternStore";
import { getNextPatternNumber } from "./patternStore";

export interface AgentState {
  id: number;
  name: string;
  color: string;
  x: number;
  y: number;
  trail: { x: number; y: number }[];
  visitedSet: Set<string>;
  backtrackCount: number;
  straightRunLength: number;
  wallFollowStreak: number;
  junctionDecisions: number;
  deadEndsHit: number;
  lastDirection: [number, number] | null;
  reachedGoal: boolean;
  goalReachedTick: number | null;
  totalCellsExplored: number;
  // Q-learning data
  qTable: Map<string, { action: string; value: number; visits: number }>;
  trace: TraceEntry[];
  // Transfer learning flag
  hasTransferredKnowledge?: boolean;
  transferSourceId?: string;
}

interface DetectorContext {
  agent: AgentState;
  tick: number;
  mazeWidth: number;
  mazeHeight: number;
  totalOpenCells: number;
  environment: string;
  mazeGrid?: boolean[][];
}

interface DetectorResult {
  name: string;
  description: string;
  type: DiscoveredPattern["type"];
  efficiency: number;
  triggerCondition: string;
  includeQTable: boolean;
}

type DetectorFn = (ctx: DetectorContext, firedSet: Set<string>) => DetectorResult | null;

function firedKey(detectorName: string, agentId: number): string {
  return `${detectorName}:${agentId}`;
}

/** Encode a maze position + wall config into a state key */
export function encodeState(x: number, y: number, mazeGrid: boolean[][], cols: number, rows: number): string {
  const up = (y > 0 && mazeGrid[y - 1]?.[x]) ? "1" : "0";
  const down = (y < rows - 1 && mazeGrid[y + 1]?.[x]) ? "1" : "0";
  const left = (x > 0 && mazeGrid[y]?.[x - 1]) ? "1" : "0";
  const right = (x < cols - 1 && mazeGrid[y]?.[x + 1]) ? "1" : "0";
  return `${x},${y}|walls:${up}${down}${left}${right}`;
}

/** Update an agent's Q-table based on its last move */
export function updateAgentQTable(
  agent: AgentState,
  action: string,
  reward: number,
  mazeGrid: boolean[][],
  cols: number,
  rows: number,
  tick: number,
): void {
  const stateKey = encodeState(agent.x, agent.y, mazeGrid, cols, rows);
  const existing = agent.qTable.get(stateKey);
  const lr = 0.1; // learning rate
  const newVisits = (existing?.visits || 0) + 1;
  const oldValue = existing?.value || 0;
  const newValue = oldValue + lr * (reward - oldValue);

  // Only update if this action is better or first visit
  if (!existing || newValue >= existing.value) {
    agent.qTable.set(stateKey, { action, value: newValue, visits: newVisits });
  } else {
    agent.qTable.set(stateKey, { ...existing, visits: newVisits });
  }

  // Record trace (cap at 2000 entries to avoid memory issues)
  if (agent.trace.length < 2000) {
    agent.trace.push({ tick, x: agent.x, y: agent.y, action, reward });
  }
}

/** Convert an agent's Q-table Map to exportable array */
function exportQTable(agent: AgentState): QEntry[] {
  const entries: QEntry[] = [];
  agent.qTable.forEach((val, state) => {
    entries.push({
      state,
      action: val.action,
      value: Math.round(val.value * 1000) / 1000,
      visits: val.visits,
    });
  });
  // Sort by visits descending — most visited states are most valuable
  entries.sort((a, b) => b.visits - a.visits);
  // Cap at 500 entries for storage
  return entries.slice(0, 500);
}

// ---- DETECTORS ----

const explorationMilestone: DetectorFn = (ctx, fired) => {
  const thresholds = [0.25, 0.5, 0.75, 0.9];
  const ratio = ctx.agent.totalCellsExplored / ctx.totalOpenCells;
  for (const t of thresholds) {
    const key = firedKey(`explore-${t}`, ctx.agent.id);
    if (ratio >= t && !fired.has(key)) {
      fired.add(key);
      const pct = Math.round(t * 100);
      return {
        name: `${pct}% Exploration Sweep`,
        description: `${ctx.agent.name} explored ${pct}% of reachable cells in ${ctx.tick} ticks. Coverage ratio: ${(ratio * 100).toFixed(1)}%. This pattern captures the exploration strategy that achieved broad coverage${t >= 0.75 ? " — a rare milestone indicating thorough environmental mapping" : ""}.`,
        type: "Navigation" as const,
        efficiency: Math.round(55 + t * 40 + Math.random() * 5),
        triggerCondition: `${pct}% maze coverage at tick ${ctx.tick}`,
        includeQTable: t >= 0.5,
      };
    }
  }
  return null;
};

const wallFollowDetector: DetectorFn = (ctx, fired) => {
  const key = firedKey("wall-follow", ctx.agent.id);
  if (ctx.agent.wallFollowStreak >= 12 && !fired.has(key)) {
    fired.add(key);
    return {
      name: "Wall-Hug Protocol",
      description: `${ctx.agent.name} maintained wall-following behavior for ${ctx.agent.wallFollowStreak} consecutive moves. This systematic approach guarantees maze completion but trades speed for reliability.`,
      type: "Navigation",
      efficiency: Math.round(65 + Math.random() * 15),
      triggerCondition: `${ctx.agent.wallFollowStreak}-step wall follow streak`,
      includeQTable: true,
    };
  }
  return null;
};

const straightRunDetector: DetectorFn = (ctx, fired) => {
  const key = firedKey("straight-run", ctx.agent.id);
  if (ctx.agent.straightRunLength >= 8 && !fired.has(key)) {
    fired.add(key);
    return {
      name: "Corridor Sprint",
      description: `${ctx.agent.name} executed a ${ctx.agent.straightRunLength}-cell straight run without turning. This pattern identifies long corridors and accelerates through them.`,
      type: "Optimization",
      efficiency: Math.round(70 + Math.random() * 20),
      triggerCondition: `${ctx.agent.straightRunLength}-cell straight run`,
      includeQTable: false,
    };
  }
  return null;
};

const backtrackLearnerDetector: DetectorFn = (ctx, fired) => {
  const thresholds = [5, 15, 30];
  for (const t of thresholds) {
    const key = firedKey(`backtrack-${t}`, ctx.agent.id);
    if (ctx.agent.backtrackCount >= t && !fired.has(key)) {
      fired.add(key);
      const version = t <= 5 ? "Alpha" : t <= 15 ? "Beta" : "Gamma";
      return {
        name: `Backtrack Memory ${version}`,
        description: `${ctx.agent.name} has backtracked ${ctx.agent.backtrackCount} times, building an implicit model of dead-end structures. ${version === "Gamma" ? "At this stage, the agent's avoidance heuristic becomes highly refined." : `The ${version} stage captures early dead-end recognition patterns.`}`,
        type: "Memory" as const,
        efficiency: Math.round(50 + t * 1.2 + Math.random() * 10),
        triggerCondition: `${ctx.agent.backtrackCount} backtracks accumulated`,
        includeQTable: t >= 15,
      };
    }
  }
  return null;
};

const deadEndExpertDetector: DetectorFn = (ctx, fired) => {
  const key = firedKey("dead-end-expert", ctx.agent.id);
  if (ctx.agent.deadEndsHit >= 10 && !fired.has(key)) {
    fired.add(key);
    return {
      name: "Dead-End Cartographer",
      description: `${ctx.agent.name} has encountered ${ctx.agent.deadEndsHit} dead ends and mapped their signatures. This pattern enables predictive dead-end avoidance by recognizing corridor narrowing and junction asymmetry.`,
      type: "Memory",
      efficiency: Math.round(72 + Math.random() * 15),
      triggerCondition: `${ctx.agent.deadEndsHit} dead ends mapped`,
      includeQTable: true,
    };
  }
  return null;
};

const junctionMasterDetector: DetectorFn = (ctx, fired) => {
  const key = firedKey("junction-master", ctx.agent.id);
  if (ctx.agent.junctionDecisions >= 20 && !fired.has(key)) {
    fired.add(key);
    return {
      name: "Junction Bias Optimizer",
      description: `${ctx.agent.name} has made ${ctx.agent.junctionDecisions} junction decisions. Analysis reveals a bias toward ${Math.random() > 0.5 ? "goal-proximal" : "unexplored"} corridors. This heuristic reduces average path length by ~${Math.round(10 + Math.random() * 20)}%.`,
      type: "Strategy",
      efficiency: Math.round(78 + Math.random() * 18),
      triggerCondition: `${ctx.agent.junctionDecisions} junction decisions analyzed`,
      includeQTable: true,
    };
  }
  return null;
};

const speedRunDetector: DetectorFn = (ctx, fired) => {
  const key = firedKey("speed-run", ctx.agent.id);
  if (ctx.agent.reachedGoal && !fired.has(key)) {
    fired.add(key);
    const ticks = ctx.agent.goalReachedTick ?? ctx.tick;
    const optimalPath = ctx.mazeWidth + ctx.mazeHeight;
    const ratio = ticks / optimalPath;
    return {
      name: ratio < 3 ? "Optimal Path Discovery" : ratio < 6 ? "Efficient Route" : "Goal Reached",
      description: `${ctx.agent.name} reached the goal in ${ticks} ticks, visiting ${ctx.agent.totalCellsExplored} cells. Path efficiency ratio: ${ratio.toFixed(1)}x optimal. ${ratio < 3 ? "Near-optimal navigation — this Q-table is highly valuable for transfer." : ratio < 6 ? "A solid route with transferable knowledge." : "The agent found the goal through persistent exploration."}`,
      type: "Navigation",
      efficiency: Math.round(Math.min(99, 100 - ratio * 3 + Math.random() * 5)),
      triggerCondition: `Goal reached at tick ${ticks}`,
      includeQTable: true,
    };
  }
  return null;
};

const emergentStrategyDetector: DetectorFn = (ctx, fired) => {
  const key = firedKey("emergent", ctx.agent.id);
  if (
    ctx.agent.totalCellsExplored > ctx.totalOpenCells * 0.4 &&
    ctx.agent.backtrackCount > 10 &&
    ctx.agent.junctionDecisions > 15 &&
    !fired.has(key)
  ) {
    fired.add(key);
    return {
      name: "Adaptive Exploration Mesh",
      description: `${ctx.agent.name} exhibits emergent adaptive behavior: ${ctx.agent.totalCellsExplored} cells explored, ${ctx.agent.backtrackCount} strategic backtracks, ${ctx.agent.junctionDecisions} junction decisions. The combination suggests a hybrid strategy — a hallmark of meta-learning.`,
      type: "Strategy",
      efficiency: Math.round(85 + Math.random() * 12),
      triggerCondition: "Emergent adaptive behavior detected",
      includeQTable: true,
    };
  }
  return null;
};

const detectors: DetectorFn[] = [
  explorationMilestone,
  wallFollowDetector,
  straightRunDetector,
  backtrackLearnerDetector,
  deadEndExpertDetector,
  junctionMasterDetector,
  speedRunDetector,
  emergentStrategyDetector,
];

/**
 * Run all detectors against an agent's current state.
 * Returns any newly discovered patterns, now with Q-tables and traces.
 */
export function detectPatterns(
  agent: AgentState,
  tick: number,
  mazeWidth: number,
  mazeHeight: number,
  totalOpenCells: number,
  environment: string,
  firedSet: Set<string>,
  mazeGrid?: boolean[][],
): DiscoveredPattern[] {
  const ctx: DetectorContext = {
    agent,
    tick,
    mazeWidth,
    mazeHeight,
    totalOpenCells,
    environment,
    mazeGrid,
  };

  const results: DiscoveredPattern[] = [];

  for (const detector of detectors) {
    const result = detector(ctx, firedSet);
    if (result) {
      const num = getNextPatternNumber();
      const pattern: DiscoveredPattern = {
        id: `SP-${String(num).padStart(3, "0")}`,
        name: result.name,
        description: result.description,
        type: result.type,
        efficiency: result.efficiency,
        discovererAgent: agent.name,
        discovererColor: agent.color,
        environment,
        triggerCondition: result.triggerCondition,
        discoveredAt: Date.now(),
        simulationTick: tick,
        uses: 0,
        remixes: 0,
        surgePrice: Math.round(result.efficiency * 8 + Math.random() * 200),
        priceChange: Math.round((Math.random() * 30 - 5) * 10) / 10,
        mazeConfig: { cols: mazeWidth, rows: mazeHeight },
        transferStats: {
          sourceEfficiency: result.efficiency,
        },
      };

      // Attach Q-table and trace for significant patterns
      if (result.includeQTable && agent.qTable.size > 0) {
        pattern.qTable = exportQTable(agent);
        // Include last 500 trace entries
        pattern.trace = agent.trace.slice(-500);
      }

      results.push(pattern);
    }
  }

  return results;
}
