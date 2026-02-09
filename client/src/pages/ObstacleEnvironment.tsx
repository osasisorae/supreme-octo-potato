/*
 * Design: Bioluminescent Data — Organic Futurism
 * Obstacle Avoidance Course: Agents dodge moving obstacles to reach a goal
 * Maps to autonomous navigation (drones, self-driving, delivery robots)
 * Features: Difficulty selector, Transfer Mode
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import SimulationOnboarding from "@/components/SimulationOnboarding";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play, Pause, RotateCcw, ArrowLeft, Sparkles, Zap, ShieldAlert, Settings2, GraduationCap, Info, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { savePattern, getNextPatternNumber, saveRun, getPatterns, type DiscoveredPattern } from "@/lib/patternStore";
import { Link } from "wouter";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

const OBS_STRATEGY_TIPS: Record<string, string> = {
  "Cautious": "Prioritizes safety. Moves slowly, gives obstacles wide berth. Low hit rate but slower to reach goal.",
  "Aggressive": "Rushes toward goal at max speed, dodging at the last moment. Fast but risky — higher hit rate.",
  "Predictive": "Anticipates obstacle trajectories and plans evasive paths ahead. Balances speed with foresight.",
  "Balanced": "Adapts between cautious and aggressive based on obstacle density. A well-rounded generalist.",
  "Q-Table": "Uses a learned Q-table to decide evasive maneuvers based on past experience.",
};

const CW = 640;
const CH = 440;
const MAX_TICK = 2000;
const TICK_INT = 2;
const RENDER_EVERY = 2;

const DEFAULT_OBSTACLES = 15;
const DEFAULT_AGENTS = 4;
const DEFAULT_SPEED = 1.0;
const MAX_OBSTACLES = 500;
const MAX_AGENTS = 8;

const GOAL = { x: CW - 40, y: CH / 2 };
const START_X = 40;

interface Obstacle { id: number; x: number; y: number; r: number; vx: number; vy: number; }
interface ObsAgent {
  id: number; name: string; color: string; rgb: string; strategy: string;
  x: number; y: number; hits: number; dodges: number; goalReached: boolean; goalTick: number;
  qTable: Map<string, { action: string; value: number; visits: number }>;
  isTeacher?: boolean; isTaught?: boolean;
}

const AGENT_DEFS = [
  { name: "Cautious", color: "oklch(0.85 0.18 192)", rgb: "0,240,255" },
  { name: "Aggressive", color: "oklch(0.7 0.2 25)", rgb: "255,100,80" },
  { name: "Predictive", color: "oklch(0.65 0.22 285)", rgb: "180,120,255" },
  { name: "Balanced", color: "oklch(0.78 0.16 75)", rgb: "255,180,50" },
  { name: "Reactive", color: "oklch(0.7 0.18 150)", rgb: "80,220,140" },
];

function createObstacles(count: number, speedMult: number): Obstacle[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i, x: 100 + Math.random() * (CW - 200), y: 40 + Math.random() * (CH - 80),
    r: 10 + Math.random() * 15, vx: (Math.random() * 2 - 1) * speedMult, vy: (Math.random() * 2 - 1) * speedMult,
  }));
}

function createAgents(count: number): ObsAgent[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i, name: AGENT_DEFS[i % AGENT_DEFS.length].name,
    color: AGENT_DEFS[i % AGENT_DEFS.length].color, rgb: AGENT_DEFS[i % AGENT_DEFS.length].rgb,
    strategy: AGENT_DEFS[i % AGENT_DEFS.length].name,
    x: START_X, y: 60 + i * ((CH - 120) / Math.max(1, count - 1)),
    hits: 0, dodges: 0, goalReached: false, goalTick: 0, qTable: new Map(),
  }));
}

function createTransferAgents(qMap: Map<string, { action: string; value: number }>, count: number): ObsAgent[] {
  const agents: ObsAgent[] = [];
  agents.push({
    id: 0, name: "Teacher", color: "oklch(0.75 0.15 160)", rgb: "80,220,160",
    strategy: "Q-Table", x: START_X, y: CH / 4, hits: 0, dodges: 0, goalReached: false, goalTick: 0,
    qTable: new Map(Array.from(qMap.entries()).map(([k, v]) => [k, { ...v, visits: 10 }])),
    isTeacher: true,
  });
  const taughtCount = Math.ceil((count - 1) / 2);
  for (let i = 0; i < taughtCount; i++) {
    agents.push({
      id: i + 1, name: `Taught-${String.fromCharCode(65 + i)}`, color: "oklch(0.85 0.18 192)", rgb: "0,240,255",
      strategy: "Predictive", x: START_X, y: 80 + i * 60, hits: 0, dodges: 0, goalReached: false, goalTick: 0,
      qTable: new Map(Array.from(qMap.entries()).map(([k, v]) => [k, { ...v, visits: 5 }])),
      isTaught: true,
    });
  }
  const selfCount = count - 1 - taughtCount;
  for (let i = 0; i < selfCount; i++) {
    agents.push({
      id: taughtCount + i + 1, name: `Self-${String.fromCharCode(65 + i)}`, color: "oklch(0.7 0.2 25)", rgb: "255,100,80",
      strategy: "Cautious", x: START_X, y: CH / 2 + 40 + i * 60, hits: 0, dodges: 0, goalReached: false, goalTick: 0,
      qTable: new Map(),
    });
  }
  return agents;
}

/* ---- Collapsible Info Panel ---- */
function ObstacleInfoPanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-6 rounded-xl overflow-hidden" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-4 text-left">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4" style={{ color: "oklch(0.7 0.2 25)" }} />
          <span className="text-sm font-display font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>How This Simulation Works</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} /> : <ChevronDown className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>
            Agents navigate through a field of moving obstacles to reach the goal on the right side. Each agent builds a Q-table as it learns which evasive maneuvers work best. This maps to autonomous drones, self-driving vehicles, and delivery robots navigating dynamic environments.
          </p>
          <div>
            <h4 className="text-xs font-display font-semibold mb-2" style={{ color: "oklch(0.7 0.2 25)" }}>Agent Strategies</h4>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                { name: "Cautious", color: "oklch(0.85 0.18 192)", desc: "Prioritizes safety over speed. Moves slowly and gives obstacles a wide berth. Low hit rate but takes longer to reach the goal." },
                { name: "Aggressive", color: "oklch(0.7 0.2 25)", desc: "Rushes toward the goal at maximum speed, only dodging at the last moment. Fast but risky — higher hit rate." },
                { name: "Predictive", color: "oklch(0.65 0.22 285)", desc: "Anticipates obstacle trajectories and plans evasive paths ahead of time. Balances speed with foresight." },
                { name: "Balanced", color: "oklch(0.78 0.16 75)", desc: "Adapts between cautious and aggressive behavior based on obstacle density. A well-rounded generalist approach." },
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
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.7 0.2 25)" }}>Key Metrics</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              <strong style={{ color: "oklch(0.6 0.02 250)" }}>Dodges</strong> count successful obstacle avoidances. <strong style={{ color: "oklch(0.6 0.02 250)" }}>Hits</strong> count collisions. The <strong style={{ color: "oklch(0.6 0.02 250)" }}>Goal</strong> marker shows when an agent reaches the target. The Q-table captures which evasive actions work best in different situations.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.7 0.2 25)" }}>Transfer Arena</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              In Transfer mode, a Teacher agent shares its learned evasion Q-table with Taught students, while Self-Taught agents navigate blindly. The performance gap proves the real value of learned dodge patterns.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function detectObstaclePatterns(agent: ObsAgent, tick: number, fired: Set<string>) {
  const total = agent.hits + agent.dodges;
  const safeRate = total > 0 ? agent.dodges / total : 0;
  const k1 = `safe90:${agent.id}`;
  if (safeRate >= 0.9 && total >= 20 && !fired.has(k1)) {
    fired.add(k1);
    return { name: "Evasion Master Protocol", desc: `${agent.name} achieved ${Math.round(safeRate * 100)}% safe rate over ${total} encounters — high-efficiency obstacle avoidance suitable for autonomous navigation transfer.`, type: "Strategy" as const, eff: Math.round(85 + safeRate * 10), trigger: `90%+ safe rate at tick ${tick}` };
  }
  const k2 = `goal:${agent.id}`;
  if (agent.goalReached && !fired.has(k2)) {
    fired.add(k2);
    return { name: "Goal Navigation Complete", desc: `${agent.name} reached the goal at tick ${agent.goalTick} with ${agent.hits} collisions and ${agent.dodges} successful dodges. ${agent.hits === 0 ? "Perfect run — zero collisions." : ""}`, type: "Optimization" as const, eff: Math.round(70 + (1 - agent.hits / Math.max(1, total)) * 25), trigger: `Goal reached at tick ${agent.goalTick}` };
  }
  for (const t of [20, 50, 100]) {
    const k = `dodges${t}:${agent.id}`;
    if (agent.dodges >= t && !fired.has(k)) {
      fired.add(k);
      return { name: `${t}-Dodge Milestone`, desc: `${agent.name} (${agent.strategy}) completed ${t} successful dodges. Safe rate: ${Math.round(safeRate * 100)}%. Developing robust evasion heuristics.`, type: "Strategy" as const, eff: Math.round(50 + t / 2), trigger: `${t} dodges at tick ${tick}` };
    }
  }
  return null;
}

export default function ObstacleEnvironment() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [patterns, setPatterns] = useState<DiscoveredPattern[]>([]);
  const [agentStats, setAgentStats] = useState<ObsAgent[]>([]);
  const [obstacleCount, setObstacleCount] = useState(DEFAULT_OBSTACLES);
  const [agentCount, setAgentCount] = useState(DEFAULT_AGENTS);
  const [speedMult, setSpeedMult] = useState(DEFAULT_SPEED);
  const [transferMode, setTransferMode] = useState(false);
  const [availablePatterns, setAvailablePatterns] = useState<DiscoveredPattern[]>([]);
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null);
  const [transferStats, setTransferStats] = useState<{ taught: number; self: number }>({ taught: 0, self: 0 });

  const stateRef = useRef<{
    obstacles: Obstacle[]; agents: ObsAgent[]; tick: number; running: boolean;
    firedSet: Set<string>; frameCount: number; runId: string; patternsFound: number; isTransfer: boolean;
  } | null>(null);
  const rafRef = useRef(0);

  useEffect(() => {
    const all = getPatterns();
    setAvailablePatterns(all.filter(p => p.qTable && p.qTable.length > 0 && p.environment === "Obstacle Avoidance"));
  }, [transferMode]);

  const initState = useCallback((transferQMap?: Map<string, { action: string; value: number }>) => {
    const obstacles = createObstacles(obstacleCount, speedMult);
    const agents = transferQMap ? createTransferAgents(transferQMap, agentCount + 1) : createAgents(agentCount);
    stateRef.current = {
      obstacles, agents, tick: 0, running: false, firedSet: new Set(),
      frameCount: 0, runId: `run-${Date.now()}`, patternsFound: 0, isTransfer: !!transferQMap,
    };
    setTick(0); setPatterns([]); setAgentStats([...agents]);
    setTransferStats({ taught: 0, self: 0 });
    drawFrame();
  }, [obstacleCount, agentCount, speedMult]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current; const state = stateRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;

    ctx.fillStyle = state.isTransfer ? "rgba(10,15,8,1)" : "rgba(8,8,20,1)";
    ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = "rgba(255,100,80,0.03)"; ctx.lineWidth = 0.5;
    for (let x = 0; x < CW; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
    for (let y = 0; y < CH; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }

    // Goal
    ctx.fillStyle = "rgba(100,255,100,0.15)"; ctx.strokeStyle = "rgba(100,255,100,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(GOAL.x, GOAL.y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(100,255,100,0.8)"; ctx.font = "10px monospace"; ctx.textAlign = "center";
    ctx.fillText("GOAL", GOAL.x, GOAL.y + 4);

    // Obstacles
    for (const ob of state.obstacles) {
      ctx.fillStyle = "rgba(255,60,60,0.2)"; ctx.strokeStyle = "rgba(255,60,60,0.5)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,60,60,0.3)"; ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r * 0.4, 0, Math.PI * 2); ctx.fill();
    }

    // Agents
    for (const agent of state.agents) {
      const rgb = agent.rgb;
      const radius = agent.isTeacher ? 14 : 10;
      ctx.fillStyle = `rgba(${rgb},0.25)`; ctx.strokeStyle = `rgba(${rgb},0.7)`; ctx.lineWidth = agent.isTeacher ? 3 : 2;
      ctx.beginPath(); ctx.arc(agent.x, agent.y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowColor = `rgba(${rgb},0.5)`; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(agent.x, agent.y, 4, 0, Math.PI * 2); ctx.fillStyle = `rgba(${rgb},0.9)`; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(${rgb},0.6)`; ctx.font = "9px monospace"; ctx.textAlign = "center";
      ctx.fillText(agent.name, agent.x, agent.y - 14);
      if (agent.goalReached) {
        ctx.fillStyle = "rgba(100,255,100,0.7)"; ctx.font = "8px monospace";
        ctx.fillText("✓", agent.x, agent.y + 20);
      }
    }

    const label = state.isTransfer ? "TRANSFER ARENA" : "OBSTACLE COURSE";
    ctx.fillStyle = "rgba(255,100,80,0.5)"; ctx.font = "11px monospace"; ctx.textAlign = "left";
    ctx.fillText(`${label} — TICK ${state.tick}`, 12, 20);
    if (state.running) { ctx.fillStyle = "rgba(100,255,100,0.6)"; ctx.fillText("● LIVE", CW - 60, 20); }
  }, []);

  const stepSimulation = useCallback(() => {
    const state = stateRef.current; if (!state) return;
    state.tick++;

    for (const ob of state.obstacles) {
      ob.x += ob.vx; ob.y += ob.vy;
      if (ob.x < ob.r || ob.x > CW - ob.r) ob.vx *= -1;
      if (ob.y < ob.r || ob.y > CH - ob.r) ob.vy *= -1;
      ob.x = Math.max(ob.r, Math.min(CW - ob.r, ob.x));
      ob.y = Math.max(ob.r, Math.min(CH - ob.r, ob.y));
    }

    const speed = 2.5;
    for (const agent of state.agents) {
      if (agent.goalReached) continue;

      let dx = GOAL.x - agent.x; let dy = GOAL.y - agent.y;
      const goalDist = Math.sqrt(dx * dx + dy * dy);
      if (goalDist < 25) { agent.goalReached = true; agent.goalTick = state.tick; continue; }

      let avoidX = 0, avoidY = 0;
      for (const ob of state.obstacles) {
        const odx = agent.x - ob.x; const ody = agent.y - ob.y;
        const dist = Math.sqrt(odx * odx + ody * ody);
        const danger = ob.r + 25;

        if (dist < danger) {
          const force = (danger - dist) / danger;
          if (agent.strategy === "Cautious") {
            avoidX += (odx / dist) * force * 4; avoidY += (ody / dist) * force * 4;
          } else if (agent.strategy === "Aggressive") {
            avoidX += (odx / dist) * force * 1.5; avoidY += (ody / dist) * force * 1.5;
          } else if (agent.strategy === "Predictive" || agent.strategy === "Q-Table") {
            const futX = ob.x + ob.vx * 10; const futY = ob.y + ob.vy * 10;
            const fdx = agent.x - futX; const fdy = agent.y - futY;
            const fd = Math.sqrt(fdx * fdx + fdy * fdy) || 1;
            avoidX += (fdx / fd) * force * 3; avoidY += (fdy / fd) * force * 3;
          } else {
            avoidX += (odx / dist) * force * 2.5; avoidY += (ody / dist) * force * 2.5;
          }
          if (dist < ob.r + 8) { agent.hits++; } else { agent.dodges++; }
        }
      }

      // Q-table bias
      if (agent.qTable.size > 0) {
        const sk = `${Math.round(agent.x / 20)},${Math.round(agent.y / 20)}|obs:${state.obstacles.filter(o => Math.sqrt((o.x - agent.x) ** 2 + (o.y - agent.y) ** 2) < 50).length}`;
        const qEntry = agent.qTable.get(sk);
        if (qEntry && qEntry.action === "dodge" && qEntry.value > 0.5) {
          avoidX *= 1.3; avoidY *= 1.3; // Amplify avoidance from learned experience
        }
      }

      const moveX = dx / goalDist + avoidX; const moveY = dy / goalDist + avoidY;
      const moveDist = Math.sqrt(moveX * moveX + moveY * moveY) || 1;
      agent.x += (moveX / moveDist) * speed; agent.y += (moveY / moveDist) * speed;
      agent.x = Math.max(8, Math.min(CW - 8, agent.x)); agent.y = Math.max(8, Math.min(CH - 8, agent.y));

      const sk = `${Math.round(agent.x / 20)},${Math.round(agent.y / 20)}|obs:${state.obstacles.filter(o => Math.sqrt((o.x - agent.x) ** 2 + (o.y - agent.y) ** 2) < 50).length}`;
      const action = avoidX !== 0 || avoidY !== 0 ? "dodge" : "advance";
      const reward = action === "dodge" ? 1 : 0.5;
      const ex = agent.qTable.get(sk);
      agent.qTable.set(sk, { action, value: (ex?.value || 0) * 0.9 + reward * 0.1, visits: (ex?.visits || 0) + 1 });
      if (agent.qTable.size > 200) {
        const entries = Array.from(agent.qTable.entries()).sort((a, b) => b[1].visits - a[1].visits);
        agent.qTable = new Map(entries.slice(0, 150));
      }

      const pr = detectObstaclePatterns(agent, state.tick, state.firedSet);
      if (pr) {
        const num = getNextPatternNumber();
        const qEntries = Array.from(agent.qTable.entries()).map(([s, v]) => ({ state: s, action: v.action, value: Math.round(v.value * 1000) / 1000, visits: v.visits })).sort((a, b) => b.visits - a.visits).slice(0, 150);
        const pattern: DiscoveredPattern = {
          id: `SP-${String(num).padStart(3, "0")}`, name: pr.name, description: pr.desc, type: pr.type,
          efficiency: pr.eff, discovererAgent: agent.name, discovererColor: agent.rgb,
          environment: "Obstacle Avoidance", triggerCondition: pr.trigger,
          discoveredAt: Date.now(), simulationTick: state.tick, uses: 0, remixes: 0,
          surgePrice: Math.round(pr.eff * 8 + Math.random() * 200), priceChange: Math.round((Math.random() * 30 - 5) * 10) / 10,
          qTable: qEntries.length > 0 ? qEntries : undefined,
          mazeConfig: { cols: CW, rows: CH },
          transferStats: { sourceEfficiency: pr.eff },
        };
        savePattern(pattern); state.patternsFound++;
        setPatterns(prev => [pattern, ...prev].slice(0, 20));
        toast.success(`Pattern: ${pattern.name}`);
      }
    }

    // Transfer stats
    if (state.isTransfer && state.tick % 10 === 0) {
      const taught = state.agents.filter(a => a.isTaught || a.isTeacher);
      const self = state.agents.filter(a => !a.isTaught && !a.isTeacher);
      const taughtScore = taught.reduce((s, a) => s + a.dodges, 0);
      const selfScore = self.reduce((s, a) => s + a.dodges, 0);
      setTransferStats({ taught: taughtScore, self: selfScore });
    }

    if (state.tick % 10 === 0) setAgentStats([...state.agents]);
    setTick(state.tick);

    const allDone = state.agents.every(a => a.goalReached);
    if (allDone || state.tick >= MAX_TICK) {
      state.running = false; setRunning(false);
      saveRun({ id: state.runId, environment: "Obstacle Avoidance", startedAt: Date.now() - state.tick * 16, endedAt: Date.now(), totalTicks: state.tick, patternsDiscovered: state.patternsFound,
        agentStats: state.agents.map(a => ({ name: a.name, color: a.rgb, cellsExplored: a.dodges + a.hits, efficiency: Math.round((a.dodges / Math.max(1, a.dodges + a.hits)) * 100), reachedGoal: a.goalReached, patternsFound: 0 })) });
      toast.info(allDone ? "All agents reached the goal!" : "Auto-paused at tick 2000");
    }
  }, []);

  const gameLoop = useCallback(() => {
    const state = stateRef.current; if (!state || !state.running) return;
    state.frameCount++;
    for (let i = 0; i < TICK_INT; i++) { if (!state.running) break; stepSimulation(); }
    if (state.frameCount % RENDER_EVERY === 0) drawFrame();
    rafRef.current = requestAnimationFrame(gameLoop);
  }, [stepSimulation, drawFrame]);

  useEffect(() => { initState(); return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); }; }, [initState]);

  const handleStart = () => { if (!stateRef.current) return; stateRef.current.running = true; setRunning(true); rafRef.current = requestAnimationFrame(gameLoop); };
  const handlePause = () => { if (!stateRef.current) return; stateRef.current.running = false; setRunning(false); if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  const handleReset = () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); setTransferMode(false); setSelectedPattern(null); initState(); setRunning(false); };

  const startTransfer = (patternId: string) => {
    const pattern = getPatterns().find(p => p.id === patternId);
    if (!pattern?.qTable) { toast.error("Pattern has no Q-table data"); return; }
    const qMap = new Map<string, { action: string; value: number }>();
    for (const entry of pattern.qTable) { qMap.set(entry.state, { action: entry.action, value: entry.value }); }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setSelectedPattern(patternId);
    initState(qMap);
    toast.success(`Transfer Arena loaded with "${pattern.name}"`);
  };

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-15" />
      <SimulationOnboarding environmentId="obstacle" environmentName="Obstacle Avoidance Course" />
      <div className="relative z-10 pt-24 pb-16">
        <div className="container">
          <div className="flex items-center gap-3 mb-6">
            <Link href="/simulation"><span className="flex items-center gap-1 text-sm" style={{ color: "oklch(0.7 0.2 25)" }}><ArrowLeft className="w-4 h-4" /> Back to Environments</span></Link>
          </div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                {transferMode ? "Transfer " : "Obstacle "}
                <span style={{ color: "oklch(0.7 0.2 25)" }}>{transferMode ? "Arena — Obstacle" : "Avoidance"}</span>
              </h1>
              <p className="text-sm mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>
                {transferMode ? "Teacher vs self-taught — proving evasion pattern value" : `${agentCount} agents · ${obstacleCount} obstacles · Speed ×${speedMult} · Dynamic navigation`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono px-3 py-1 rounded-full" style={{ background: "oklch(0.12 0.015 280)", color: "oklch(0.7 0.2 25)" }}>TICK {tick}</span>
              {running ? (
                <button onClick={handlePause} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "oklch(0.7 0.2 25 / 0.15)", color: "oklch(0.7 0.2 25)", border: "1px solid oklch(0.7 0.2 25 / 0.3)" }}><Pause className="w-4 h-4" /> Pause</button>
              ) : (
                <button onClick={handleStart} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "oklch(0.7 0.2 25 / 0.15)", color: "oklch(0.7 0.2 25)", border: "1px solid oklch(0.7 0.2 25 / 0.3)" }}><Play className="w-4 h-4" /> Start</button>
              )}
              <button onClick={handleReset} className="p-2 rounded-lg" style={{ color: "oklch(0.5 0.02 250)" }}><RotateCcw className="w-4 h-4" /></button>
            </div>
          </div>

          {/* How It Works — collapsible info panel */}
          <ObstacleInfoPanel />

          {/* Configuration & Transfer Controls */}
          {!running && tick === 0 && (
            <div className="flex flex-wrap items-center gap-4 mb-6">
              {!transferMode && (
                <div className="flex items-center gap-3">
                  <Settings2 className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>Obstacles:</label>
                    <input type="number" min={1} max={MAX_OBSTACLES} value={obstacleCount}
                      onChange={e => setObstacleCount(Math.max(1, Math.min(MAX_OBSTACLES, parseInt(e.target.value) || 1)))}
                      className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center"
                      style={{ background: "oklch(0.1 0.012 280)", color: "oklch(0.7 0.2 25)", border: "1px solid oklch(0.18 0.02 280)" }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>Speed:</label>
                    <input type="number" min={0.1} max={5} step={0.1} value={speedMult}
                      onChange={e => setSpeedMult(Math.max(0.1, Math.min(5, parseFloat(e.target.value) || 0.1)))}
                      className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center"
                      style={{ background: "oklch(0.1 0.012 280)", color: "oklch(0.7 0.2 25)", border: "1px solid oklch(0.18 0.02 280)" }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>Agents:</label>
                    <input type="number" min={1} max={MAX_AGENTS} value={agentCount}
                      onChange={e => setAgentCount(Math.max(1, Math.min(MAX_AGENTS, parseInt(e.target.value) || 1)))}
                      className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center"
                      style={{ background: "oklch(0.1 0.012 280)", color: "oklch(0.7 0.2 25)", border: "1px solid oklch(0.18 0.02 280)" }}
                    />
                  </div>
                </div>
              )}
              <button onClick={() => { setTransferMode(!transferMode); if (!transferMode) { setSelectedPattern(null); } else { initState(); } }}
                className="flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-mono transition-all"
                style={{
                  background: transferMode ? "oklch(0.75 0.15 160 / 0.15)" : "oklch(0.1 0.012 280)",
                  color: transferMode ? "oklch(0.75 0.15 160)" : "oklch(0.45 0.015 250)",
                  border: `1px solid ${transferMode ? "oklch(0.75 0.15 160 / 0.3)" : "oklch(0.18 0.02 280)"}`,
                }}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                {transferMode ? "Exit Transfer" : "Transfer Arena"}
              </button>
            </div>
          )}

          {/* Transfer Pattern Selector */}
          {transferMode && !running && tick === 0 && (
            <div className="rounded-xl p-4 mb-6" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.75 0.15 160 / 0.3)" }}>
              <h3 className="text-sm font-semibold mb-3" style={{ color: "oklch(0.75 0.15 160)" }}>
                <GraduationCap className="w-4 h-4 inline mr-2" />
                Select an Evasion Pattern to Transfer
              </h3>
              {availablePatterns.length === 0 ? (
                <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>No transferable obstacle patterns found. Run the simulation first to discover patterns with Q-tables.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {availablePatterns.slice(0, 6).map(p => (
                    <button key={p.id} onClick={() => startTransfer(p.id)}
                      className="text-left rounded-lg p-3 transition-all hover:scale-[1.01]"
                      style={{
                        background: selectedPattern === p.id ? "oklch(0.75 0.15 160 / 0.1)" : "oklch(0.08 0.01 280)",
                        border: `1px solid ${selectedPattern === p.id ? "oklch(0.75 0.15 160 / 0.4)" : "oklch(0.15 0.015 280)"}`,
                      }}
                    >
                      <div className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>{p.name}</div>
                      <div className="text-[10px] mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>
                        {p.efficiency}% eff · {p.qTable?.length || 0} Q-states
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="grid lg:grid-cols-[1fr_320px] gap-6">
            <div className="rounded-xl overflow-hidden" style={{ background: "oklch(0.06 0.01 280)", border: "1px solid oklch(0.15 0.02 280)" }}>
              <canvas ref={canvasRef} width={CW} height={CH} className="w-full" style={{ imageRendering: "auto" }} />
              <div className="flex items-center gap-4 px-4 py-2 flex-wrap" style={{ borderTop: "1px solid oklch(0.12 0.015 280)" }}>
                {agentStats.map(a => (
                  <div key={a.id} className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: a.color }} />
                    <span style={{ color: "oklch(0.6 0.02 250)" }}>{a.name}</span>
                    <span className="font-mono" style={{ color: "oklch(0.7 0.2 25)" }}>{a.dodges}d/{a.hits}h</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {/* Transfer Effectiveness */}
              {stateRef.current?.isTransfer && (
                <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.75 0.15 160 / 0.3)" }}>
                  <h3 className="text-sm font-semibold mb-3" style={{ color: "oklch(0.75 0.15 160)" }}>Transfer Effectiveness</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-2 rounded-lg" style={{ background: "oklch(0.08 0.01 280)" }}>
                      <div className="text-lg font-bold font-mono" style={{ color: "oklch(0.85 0.18 192)" }}>{transferStats.taught}</div>
                      <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Taught Dodges</div>
                    </div>
                    <div className="text-center p-2 rounded-lg" style={{ background: "oklch(0.08 0.01 280)" }}>
                      <div className="text-lg font-bold font-mono" style={{ color: "oklch(0.7 0.2 25)" }}>{transferStats.self}</div>
                      <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Self-Taught Dodges</div>
                    </div>
                  </div>
                  {transferStats.taught > 0 && transferStats.self > 0 && (
                    <div className="mt-2 text-center text-xs font-mono" style={{ color: "oklch(0.75 0.15 160)" }}>
                      {((transferStats.taught / transferStats.self - 1) * 100).toFixed(0)}% advantage from transfer
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <ShieldAlert className="w-4 h-4" style={{ color: "oklch(0.7 0.2 25)" }} />
                  <h3 className="text-sm font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>Evasion Performance</h3>
                </div>
                {agentStats.map(a => {
                  const safeRate = Math.round((a.dodges / Math.max(1, a.dodges + a.hits)) * 100);
                  return (
                    <div key={a.id} className="mb-3 last:mb-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ background: a.color }} />
                          <Tooltip><TooltipTrigger asChild><span className="text-xs cursor-help border-b border-dotted" style={{ color: "oklch(0.7 0.02 250)", borderColor: "oklch(0.25 0.01 250)" }}>{a.name}</span></TooltipTrigger><TooltipContent className="max-w-[220px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>{OBS_STRATEGY_TIPS[a.strategy] || a.strategy}</TooltipContent></Tooltip>
                          {a.isTeacher && <span className="text-[9px] px-1 py-0.5 rounded" style={{ background: "oklch(0.75 0.15 160 / 0.15)", color: "oklch(0.75 0.15 160)" }}>TEACHER</span>}
                          {a.isTaught && <span className="text-[9px] px-1 py-0.5 rounded" style={{ background: "oklch(0.85 0.18 192 / 0.15)", color: "oklch(0.85 0.18 192)" }}>TAUGHT</span>}
                        </div>
                        <span className="text-xs font-mono" style={{ color: safeRate >= 90 ? "oklch(0.7 0.18 150)" : "oklch(0.7 0.2 25)" }}>{safeRate}% safe</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "oklch(0.15 0.015 280)" }}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${safeRate}%`, background: a.color }} />
                      </div>
                      <div className="flex justify-between mt-0.5">
                        <Tooltip><TooltipTrigger asChild><span className="text-[10px] cursor-help border-b border-dotted" style={{ color: "oklch(0.4 0.015 250)", borderColor: "oklch(0.25 0.01 250)" }}>{a.dodges} dodges · {a.hits} hits</span></TooltipTrigger><TooltipContent className="max-w-[220px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Dodges = successful obstacle avoidances. Hits = collisions with obstacles.</TooltipContent></Tooltip>
                        {a.goalReached && <Tooltip><TooltipTrigger asChild><span className="text-[10px] cursor-help" style={{ color: "oklch(0.7 0.18 150)" }}>✓ Goal @ {a.goalTick}</span></TooltipTrigger><TooltipContent style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Agent reached the goal at tick {a.goalTick}</TooltipContent></Tooltip>}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4" style={{ color: "oklch(0.7 0.2 25)" }} />
                  <h3 className="text-sm font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>
                    Discovered Patterns <span className="ml-2 text-xs font-mono px-1.5 py-0.5 rounded" style={{ background: "oklch(0.15 0.015 280)", color: "oklch(0.7 0.2 25)" }}>{patterns.length}</span>
                  </h3>
                </div>
                {patterns.length === 0 ? (
                  <div className="text-center py-6">
                    <Zap className="w-5 h-5 mx-auto mb-2" style={{ color: "oklch(0.3 0.02 250)" }} />
                    <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>Start the simulation to discover evasion patterns.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                    {patterns.map(p => (
                      <div key={p.id} className="rounded-lg p-3" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
                        <div className="flex items-start justify-between mb-1">
                          <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>
                            {p.name}
                            {p.qTable && <span className="ml-1.5 text-[9px] px-1 py-0.5 rounded font-mono" style={{ background: "oklch(0.7 0.2 25 / 0.15)", color: "oklch(0.7 0.2 25)" }}>Q-TABLE</span>}
                          </span>
                          <span className="text-[10px] font-mono" style={{ color: "oklch(0.7 0.18 150)" }}>↑{p.efficiency}%</span>
                        </div>
                        <p className="text-[10px] leading-relaxed mb-1.5" style={{ color: "oklch(0.45 0.015 250)" }}>{p.description.slice(0, 120)}...</p>
                        <Link href={`/pattern/${p.id}`}><span className="text-[10px]" style={{ color: "oklch(0.85 0.18 192)" }}>View Details →</span></Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
