/*
 * Design: Bioluminescent Data — Organic Futurism
 * Multi-Agent Coordination Grid: Agents coordinate to move cargo without collisions
 * Maps to swarm robotics and warehouse fleet coordination
 * Features: Manual complexity inputs, Transfer Mode
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import SimulationOnboarding from "@/components/SimulationOnboarding";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play, Pause, RotateCcw, Users, ArrowLeft, Sparkles, Zap, Settings2, GraduationCap, Info, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { savePattern, getNextPatternNumber, saveRun, getPatterns, type DiscoveredPattern } from "@/lib/patternStore";
import { Link } from "wouter";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

const CW = 640, CH = 440, GRID = 40, MAX_TICK = 2000, TICK_INT = 2, RENDER_EVERY = 2;
const COLS = Math.floor(CW / GRID), ROWS = Math.floor(CH / GRID);

interface Cargo { id: number; x: number; y: number; goalX: number; goalY: number; delivered: boolean; carriedBy: number | null; color: string; rgb: string; }
interface CoordAgent {
  id: number; name: string; color: string; rgb: string;
  x: number; y: number; carrying: number | null;
  delivered: number; collisions: number; waitTicks: number; totalMoves: number;
  qTable: Map<string, { action: string; value: number; visits: number }>;
  isTeacher?: boolean; isTaught?: boolean;
}

const CARGO_COLORS = [
  { c: "oklch(0.78 0.16 75)", r: "255,180,50" },
  { c: "oklch(0.7 0.2 25)", r: "255,100,80" },
  { c: "oklch(0.65 0.22 285)", r: "180,120,255" },
  { c: "oklch(0.7 0.18 150)", r: "80,220,140" },
];

const AGENT_COLORS = [
  { c: "oklch(0.85 0.18 192)", r: "0,240,255" },
  { c: "oklch(0.65 0.22 285)", r: "180,120,255" },
  { c: "oklch(0.78 0.16 75)", r: "255,180,50" },
  { c: "oklch(0.7 0.2 25)", r: "255,100,80" },
  { c: "oklch(0.7 0.18 150)", r: "80,220,140" },
  { c: "oklch(0.8 0.15 330)", r: "255,140,200" },
];

function createCargo(n: number): Cargo[] {
  return Array.from({ length: n }, (_, i) => {
    const col = CARGO_COLORS[i % CARGO_COLORS.length];
    return {
      id: i, x: 1 + Math.floor(Math.random() * (COLS / 2 - 2)), y: 1 + Math.floor(Math.random() * (ROWS - 2)),
      goalX: Math.floor(COLS / 2) + 1 + Math.floor(Math.random() * (COLS / 2 - 2)), goalY: 1 + Math.floor(Math.random() * (ROWS - 2)),
      delivered: false, carriedBy: null, color: col.c, rgb: col.r,
    };
  });
}

function createCoordAgents(n: number): CoordAgent[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i, name: `Bot-${String.fromCharCode(65 + i)}`, color: AGENT_COLORS[i % AGENT_COLORS.length].c, rgb: AGENT_COLORS[i % AGENT_COLORS.length].r,
    x: Math.floor(COLS / 2), y: 1 + Math.floor(i * (ROWS - 2) / n),
    carrying: null, delivered: 0, collisions: 0, waitTicks: 0, totalMoves: 0,
    qTable: new Map(),
  }));
}

function createTransferAgents(qMap: Map<string, { action: string; value: number }>, totalCount: number): CoordAgent[] {
  const agents: CoordAgent[] = [];
  // Teacher agent — has the full Q-table
  agents.push({
    id: 0, name: "Teacher", color: "oklch(0.75 0.15 160)", rgb: "80,220,160",
    x: Math.floor(COLS / 2), y: 2,
    carrying: null, delivered: 0, collisions: 0, waitTicks: 0, totalMoves: 0,
    qTable: new Map(Array.from(qMap.entries()).map(([k, v]) => [k, { ...v, visits: 10 }])),
    isTeacher: true,
  });
  // Taught students — receive the Q-table
  const taughtCount = Math.ceil((totalCount - 1) / 2);
  for (let i = 0; i < taughtCount; i++) {
    agents.push({
      id: i + 1, name: `Taught-${String.fromCharCode(65 + i)}`, color: "oklch(0.85 0.18 192)", rgb: "0,240,255",
      x: Math.floor(COLS / 2), y: 3 + i * 2,
      carrying: null, delivered: 0, collisions: 0, waitTicks: 0, totalMoves: 0,
      qTable: new Map(Array.from(qMap.entries()).map(([k, v]) => [k, { ...v, visits: 5 }])),
      isTaught: true,
    });
  }
  // Self-taught students — start with empty Q-table
  const selfCount = totalCount - 1 - taughtCount;
  for (let i = 0; i < selfCount; i++) {
    agents.push({
      id: taughtCount + i + 1, name: `Self-${String.fromCharCode(65 + i)}`, color: "oklch(0.7 0.2 25)", rgb: "255,100,80",
      x: Math.floor(COLS / 2), y: 3 + (taughtCount + i) * 2,
      carrying: null, delivered: 0, collisions: 0, waitTicks: 0, totalMoves: 0,
      qTable: new Map(),
    });
  }
  return agents;
}

/* ---- Collapsible Info Panel ---- */
function CoordInfoPanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-6 rounded-xl overflow-hidden" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-4 text-left">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4" style={{ color: "oklch(0.65 0.22 285)" }} />
          <span className="text-sm font-display font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>How This Simulation Works</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} /> : <ChevronDown className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>
            Multiple bot agents share a grid and must coordinate to pick up cargo (colored squares) and deliver them to their matching goal locations (outlined squares). Agents must avoid colliding with each other while efficiently distributing tasks. This maps to warehouse fleet management and swarm robotics.
          </p>
          <div>
            <h4 className="text-xs font-display font-semibold mb-2" style={{ color: "oklch(0.65 0.22 285)" }}>How Agents Work</h4>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                { name: "Cargo Pickup", color: "oklch(0.78 0.16 75)", desc: "Agents move toward the nearest unassigned cargo. When they reach it, they pick it up and carry it toward the goal location." },
                { name: "Collision Avoidance", color: "oklch(0.7 0.2 25)", desc: "If two agents try to occupy the same cell, a collision occurs. Agents learn to wait or reroute to avoid this." },
                { name: "Delivery", color: "oklch(0.75 0.15 160)", desc: "When an agent carrying cargo reaches the goal cell, the cargo is delivered. The agent then seeks the next available cargo." },
                { name: "Q-Table Learning", color: "oklch(0.85 0.18 192)", desc: "Each agent builds a Q-table mapping grid positions to movement actions. Successful deliveries reinforce good routes." },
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
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.65 0.22 285)" }}>Key Metrics</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              <strong style={{ color: "oklch(0.6 0.02 250)" }}>Delivered</strong> counts successful cargo deliveries. <strong style={{ color: "oklch(0.6 0.02 250)" }}>Collisions</strong> counts inter-agent conflicts. <strong style={{ color: "oklch(0.6 0.02 250)" }}>Wait Ticks</strong> shows how often an agent paused to avoid collision. Lower collisions and wait ticks indicate better coordination.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.65 0.22 285)" }}>Transfer Arena</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              In Transfer mode, a Teacher bot shares its delivery route Q-table with Taught bots, while Self-Taught bots learn from scratch. The performance gap proves the value of learned coordination patterns.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function detectCoordPatterns(agents: CoordAgent[], totalCargo: number, tick: number, fired: Set<string>) {
  const totalDelivered = agents.reduce((s, a) => s + a.delivered, 0);
  const totalCollisions = agents.reduce((s, a) => s + a.collisions, 0);

  for (const pct of [0.25, 0.5, 0.75, 1.0]) {
    const k = `coord-${pct}`;
    if (totalDelivered / totalCargo >= pct && !fired.has(k)) {
      fired.add(k);
      const p = Math.round(pct * 100);
      return {
        name: pct >= 1.0 ? "Fleet Coordination Mastery" : `${p}% Fleet Delivery`,
        desc: `Fleet delivered ${totalDelivered}/${totalCargo} cargo in ${tick} ticks with ${totalCollisions} collisions. ${pct >= 0.75 ? "High-efficiency swarm coordination suitable for warehouse fleet transfer." : "Developing multi-agent coordination heuristics."}`,
        type: "Strategy" as const, eff: Math.round(50 + pct * 40 + (totalCollisions < 5 ? 10 : 0)),
        trigger: `${p}% delivered at tick ${tick}`, agentName: "Fleet", agentRgb: "0,240,255",
      };
    }
  }

  const zk = `zero-col`;
  if (totalDelivered >= 3 && totalCollisions === 0 && !fired.has(zk)) {
    fired.add(zk);
    return {
      name: "Collision-Free Coordination", desc: `Fleet delivered ${totalDelivered} cargo with zero inter-agent collisions. Perfect spatial awareness for swarm robotics.`,
      type: "Strategy" as const, eff: Math.round(90 + Math.random() * 8),
      trigger: `${totalDelivered} delivered, 0 collisions`, agentName: "Fleet", agentRgb: "0,240,255",
    };
  }

  for (const agent of agents) {
    const ak = `star:${agent.id}`;
    if (agent.delivered >= 3 && agent.collisions === 0 && !fired.has(ak)) {
      fired.add(ak);
      return {
        name: "Star Courier", desc: `${agent.name} delivered ${agent.delivered} cargo with zero collisions and ${agent.waitTicks} wait ticks. Efficient individual coordination within swarm.`,
        type: "Optimization" as const, eff: Math.round(85 + Math.random() * 12),
        trigger: `${agent.name}: ${agent.delivered} delivered, 0 collisions`, agentName: agent.name, agentRgb: agent.rgb,
      };
    }
  }

  return null;
}

export default function CoordinationEnvironment() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [patterns, setPatterns] = useState<DiscoveredPattern[]>([]);
  const [agentStats, setAgentStats] = useState<CoordAgent[]>([]);
  const [cargoStats, setCargoStats] = useState({ total: 0, delivered: 0 });
  const [cargoCount, setCargoCount] = useState(8);
  const [agentCountInput, setAgentCountInput] = useState(6);

  // Transfer Arena state
  const [transferMode, setTransferMode] = useState(false);
  const [availablePatterns, setAvailablePatterns] = useState<DiscoveredPattern[]>([]);
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null);
  const [transferStats, setTransferStats] = useState<{ taught: number; self: number }>({ taught: 0, self: 0 });

  const stateRef = useRef<{
    cargo: Cargo[]; agents: CoordAgent[]; tick: number; running: boolean;
    firedSet: Set<string>; frameCount: number; runId: string; patternsFound: number;
    isTransfer: boolean;
  } | null>(null);
  const rafRef = useRef(0);

  // Load transferable patterns from this environment
  useEffect(() => {
    const all = getPatterns();
    setAvailablePatterns(all.filter(p => p.qTable && p.qTable.length > 0 && p.environment === "Coordination Grid"));
  }, [transferMode]);

  const initState = useCallback((transferQMap?: Map<string, { action: string; value: number }>) => {
    const cargo = createCargo(cargoCount);
    const agents = transferQMap ? createTransferAgents(transferQMap, agentCountInput + 1) : createCoordAgents(agentCountInput);
    stateRef.current = {
      cargo, agents, tick: 0, running: false, firedSet: new Set(),
      frameCount: 0, runId: `run-${Date.now()}`, patternsFound: 0, isTransfer: !!transferQMap,
    };
    setTick(0); setPatterns([]); setAgentStats([...agents]);
    setCargoStats({ total: cargo.length, delivered: 0 });
    setTransferStats({ taught: 0, self: 0 });
    drawFrame();
  }, [cargoCount, agentCountInput]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current; const state = stateRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;

    ctx.fillStyle = state.isTransfer ? "rgba(10,15,8,1)" : "rgba(8,8,20,1)";
    ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = "rgba(0,240,255,0.04)"; ctx.lineWidth = 0.5;
    for (let x = 0; x <= CW; x += GRID) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
    for (let y = 0; y <= CH; y += GRID) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }

    ctx.strokeStyle = "rgba(255,255,255,0.08)"; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(CW / 2, 0); ctx.lineTo(CW / 2, CH); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.font = "9px monospace"; ctx.textAlign = "center";
    ctx.fillText("PICKUP ZONE", CW / 4, 16); ctx.fillText("DELIVERY ZONE", CW * 3 / 4, 16);

    for (const c of state.cargo) {
      if (c.delivered) continue;
      const gx = c.goalX * GRID + GRID / 2; const gy = c.goalY * GRID + GRID / 2;
      ctx.strokeStyle = `rgba(${c.rgb},0.3)`; ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.roundRect(gx - 10, gy - 10, 20, 20, 3); ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const c of state.cargo) {
      if (c.delivered || c.carriedBy !== null) continue;
      const cx = c.x * GRID + GRID / 2; const cy = c.y * GRID + GRID / 2;
      ctx.fillStyle = `rgba(${c.rgb},0.7)`; ctx.shadowColor = `rgba(${c.rgb},0.4)`; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.roundRect(cx - 8, cy - 8, 16, 16, 3); ctx.fill();
      ctx.shadowBlur = 0;
    }

    for (const agent of state.agents) {
      const ax = agent.x * GRID + GRID / 2; const ay = agent.y * GRID + GRID / 2;
      const rgb = agent.rgb;
      const radius = agent.isTeacher ? 16 : 12;
      ctx.fillStyle = `rgba(${rgb},0.2)`; ctx.strokeStyle = `rgba(${rgb},0.6)`; ctx.lineWidth = agent.isTeacher ? 3 : 1.5;
      ctx.beginPath(); ctx.arc(ax, ay, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowColor = `rgba(${rgb},0.5)`; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(ax, ay, 5, 0, Math.PI * 2); ctx.fillStyle = `rgba(${rgb},0.9)`; ctx.fill();
      ctx.shadowBlur = 0;
      if (agent.carrying !== null) {
        const cargo = state.cargo.find(c => c.id === agent.carrying);
        if (cargo) { ctx.fillStyle = `rgba(${cargo.rgb},0.8)`; ctx.beginPath(); ctx.roundRect(ax - 4, ay - 4, 8, 8, 2); ctx.fill(); }
      }
      ctx.fillStyle = `rgba(${rgb},0.5)`; ctx.font = "8px monospace"; ctx.textAlign = "center";
      ctx.fillText(agent.name, ax, ay - 18);
      // Role badge for transfer mode
      if (agent.isTeacher) {
        ctx.fillStyle = "rgba(80,220,160,0.6)"; ctx.font = "7px monospace";
        ctx.fillText("TEACHER", ax, ay + 20);
      } else if (agent.isTaught) {
        ctx.fillStyle = "rgba(0,240,255,0.5)"; ctx.font = "7px monospace";
        ctx.fillText("TAUGHT", ax, ay + 20);
      } else if (state.isTransfer) {
        ctx.fillStyle = "rgba(255,100,80,0.5)"; ctx.font = "7px monospace";
        ctx.fillText("SELF", ax, ay + 20);
      }
    }

    const delivered = state.cargo.filter(c => c.delivered).length;
    ctx.fillStyle = "rgba(0,240,255,0.5)"; ctx.font = "11px monospace"; ctx.textAlign = "left";
    const label = state.isTransfer ? "TRANSFER ARENA" : "COORDINATION GRID";
    ctx.fillText(`${label} — TICK ${state.tick}`, 12, CH - 12);
    ctx.fillText(`Delivered: ${delivered}/${state.cargo.length}`, CW - 150, CH - 12);
    if (state.running) { ctx.fillStyle = "rgba(100,255,100,0.6)"; ctx.fillText("● LIVE", CW - 60, 30); }
  }, []);

  const stepSimulation = useCallback(() => {
    const state = stateRef.current; if (!state) return;
    state.tick++;

    const occupied = new Set(state.agents.map(a => `${a.x},${a.y}`));

    for (const agent of state.agents) {
      occupied.delete(`${agent.x},${agent.y}`);

      if (agent.carrying === null) {
        const available = state.cargo.filter(c => !c.delivered && c.carriedBy === null);
        if (available.length === 0) { agent.waitTicks++; occupied.add(`${agent.x},${agent.y}`); continue; }
        let nearest = available[0]; let minD = Infinity;
        for (const c of available) { const d = Math.abs(c.x - agent.x) + Math.abs(c.y - agent.y); if (d < minD) { minD = d; nearest = c; } }

        if (minD === 0) {
          agent.carrying = nearest.id; nearest.carriedBy = agent.id;
        } else {
          // Q-table lookup for taught/teacher agents
          const nearbyAgents = state.agents.filter(a => a.id !== agent.id && Math.abs(a.x - agent.x) + Math.abs(a.y - agent.y) <= 3).length;
          const sk = `${agent.x},${agent.y}|n:${nearbyAgents}|c:false`;
          const qEntry = agent.qTable.get(sk);

          let nx = agent.x, ny = agent.y;
          if (qEntry && qEntry.value > 0 && Math.random() < 0.7) {
            // Use Q-table knowledge
            const dirs: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
            const d = dirs[qEntry.action];
            if (d) { nx = agent.x + d[0]; ny = agent.y + d[1]; }
          } else {
            if (nearest.x > agent.x) nx++; else if (nearest.x < agent.x) nx--;
            else if (nearest.y > agent.y) ny++; else if (nearest.y < agent.y) ny--;
          }

          const nk = `${nx},${ny}`;
          if (!occupied.has(nk) && nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
            agent.x = nx; agent.y = ny; agent.totalMoves++;
          } else { agent.waitTicks++; agent.collisions++; }
        }
      } else {
        const cargo = state.cargo.find(c => c.id === agent.carrying);
        if (!cargo) { agent.carrying = null; occupied.add(`${agent.x},${agent.y}`); continue; }

        if (agent.x === cargo.goalX && agent.y === cargo.goalY) {
          cargo.delivered = true; cargo.carriedBy = null; agent.carrying = null; agent.delivered++;
        } else {
          const nearbyAgents = state.agents.filter(a => a.id !== agent.id && Math.abs(a.x - agent.x) + Math.abs(a.y - agent.y) <= 3).length;
          const sk = `${agent.x},${agent.y}|n:${nearbyAgents}|c:true`;
          const qEntry = agent.qTable.get(sk);

          let nx = agent.x, ny = agent.y;
          if (qEntry && qEntry.value > 0 && Math.random() < 0.7) {
            const dirs: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
            const d = dirs[qEntry.action];
            if (d) { nx = agent.x + d[0]; ny = agent.y + d[1]; }
          } else {
            if (cargo.goalX > agent.x) nx++; else if (cargo.goalX < agent.x) nx--;
            else if (cargo.goalY > agent.y) ny++; else if (cargo.goalY < agent.y) ny--;
          }

          const nk = `${nx},${ny}`;
          if (!occupied.has(nk) && nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) {
            agent.x = nx; agent.y = ny; cargo.x = nx; cargo.y = ny; agent.totalMoves++;
          } else { agent.waitTicks++; agent.collisions++; }
        }
      }

      occupied.add(`${agent.x},${agent.y}`);

      // Q-table update
      const nearbyAgents = state.agents.filter(a => a.id !== agent.id && Math.abs(a.x - agent.x) + Math.abs(a.y - agent.y) <= 3).length;
      const sk = `${agent.x},${agent.y}|n:${nearbyAgents}|c:${agent.carrying !== null}`;
      const action = agent.carrying !== null ? "deliver" : "pickup";
      const reward = action === "deliver" ? 1 : (agent.collisions > 0 ? -0.5 : 0.5);
      const ex = agent.qTable.get(sk);
      agent.qTable.set(sk, { action, value: (ex?.value || 0) * 0.9 + reward * 0.1, visits: (ex?.visits || 0) + 1 });
      if (agent.qTable.size > 300) {
        const entries = Array.from(agent.qTable.entries()).sort((a, b) => b[1].visits - a[1].visits);
        agent.qTable = new Map(entries.slice(0, 250));
      }
    }

    const pr = detectCoordPatterns(state.agents, state.cargo.length, state.tick, state.firedSet);
    if (pr) {
      const num = getNextPatternNumber();
      const bestAgent = state.agents.reduce((best, a) => a.delivered > best.delivered ? a : best, state.agents[0]);
      const qEntries = Array.from(bestAgent.qTable.entries()).map(([s, v]) => ({ state: s, action: v.action, value: Math.round(v.value * 1000) / 1000, visits: v.visits })).sort((a, b) => b.visits - a.visits).slice(0, 500);
      const pattern: DiscoveredPattern = {
        id: `SP-${String(num).padStart(3, "0")}`, name: pr.name, description: pr.desc, type: pr.type,
        efficiency: pr.eff, discovererAgent: pr.agentName, discovererColor: pr.agentRgb,
        environment: "Coordination Grid", triggerCondition: pr.trigger,
        discoveredAt: Date.now(), simulationTick: state.tick, uses: 0, remixes: 0,
        surgePrice: Math.round(pr.eff * 10 + Math.random() * 250), priceChange: Math.round((Math.random() * 30 - 5) * 10) / 10,
        qTable: qEntries.length > 0 ? qEntries : undefined,
        mazeConfig: { cols: COLS, rows: ROWS },
        transferStats: { sourceEfficiency: pr.eff },
      };
      savePattern(pattern); state.patternsFound++;
      setPatterns(prev => [pattern, ...prev].slice(0, 20));
      toast.success(`Pattern: ${pattern.name}`);
    }

    // Transfer stats tracking
    if (state.isTransfer && state.tick % 10 === 0) {
      const taught = state.agents.filter(a => a.isTaught || a.isTeacher).reduce((s, a) => s + a.delivered, 0);
      const self = state.agents.filter(a => !a.isTaught && !a.isTeacher).reduce((s, a) => s + a.delivered, 0);
      setTransferStats({ taught, self });
    }

    if (state.tick % 10 === 0) {
      setAgentStats([...state.agents]);
      setCargoStats({ total: state.cargo.length, delivered: state.cargo.filter(c => c.delivered).length });
    }
    setTick(state.tick);

    const allDone = state.cargo.every(c => c.delivered);
    if (allDone || state.tick >= MAX_TICK) {
      state.running = false; setRunning(false);
      saveRun({ id: state.runId, environment: "Coordination Grid", startedAt: Date.now() - state.tick * 16, endedAt: Date.now(), totalTicks: state.tick, patternsDiscovered: state.patternsFound,
        agentStats: state.agents.map(a => ({ name: a.name, color: a.rgb, cellsExplored: a.totalMoves, efficiency: Math.round((a.delivered / Math.max(1, a.delivered + a.collisions)) * 100), reachedGoal: a.delivered > 0, patternsFound: 0 })) });
      toast.info(allDone ? "All cargo delivered!" : "Auto-paused at tick 2000");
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
      <SimulationOnboarding environmentId="coordination" environmentName="Multi-Agent Coordination Grid" />
      <div className="relative z-10 pt-24 pb-16">
        <div className="container">
          <div className="flex items-center gap-3 mb-6">
            <Link href="/simulation"><span className="flex items-center gap-1 text-sm" style={{ color: "oklch(0.85 0.18 192)" }}><ArrowLeft className="w-4 h-4" /> Back to Environments</span></Link>
          </div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                {transferMode ? "Transfer " : "Coordination "}
                <span style={{ color: "oklch(0.85 0.18 192)" }}>{transferMode ? "Arena — Coordination" : "Grid"}</span>
              </h1>
              <p className="text-sm mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>
                {transferMode ? "Teacher vs self-taught agents — proving pattern value" : `${agentCountInput} agents · ${cargoCount} cargo · Swarm coordination`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono px-3 py-1 rounded-full" style={{ background: "oklch(0.12 0.015 280)", color: "oklch(0.85 0.18 192)" }}>TICK {tick}</span>
              {running ? (
                <button onClick={handlePause} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "oklch(0.85 0.18 192 / 0.15)", color: "oklch(0.85 0.18 192)", border: "1px solid oklch(0.85 0.18 192 / 0.3)" }}><Pause className="w-4 h-4" /> Pause</button>
              ) : (
                <button onClick={handleStart} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "oklch(0.85 0.18 192 / 0.15)", color: "oklch(0.85 0.18 192)", border: "1px solid oklch(0.85 0.18 192 / 0.3)" }}><Play className="w-4 h-4" /> Start</button>
              )}
              <button onClick={handleReset} className="p-2 rounded-lg" style={{ color: "oklch(0.5 0.02 250)" }}><RotateCcw className="w-4 h-4" /></button>
            </div>
          </div>

          {/* How It Works — collapsible info panel */}
          <CoordInfoPanel />

          {/* Configuration & Transfer Controls — only when stopped */}
          {!running && tick === 0 && (
            <div className="flex flex-wrap items-center gap-4 mb-6">
              {!transferMode && (
                <div className="flex items-center gap-3">
                  <Settings2 className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>Cargo:</label>
                    <input type="number" min={1} max={200} value={cargoCount}
                      onChange={e => setCargoCount(Math.max(1, Math.min(200, parseInt(e.target.value) || 1)))}
                      className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center"
                      style={{ background: "oklch(0.1 0.012 280)", color: "oklch(0.85 0.18 192)", border: "1px solid oklch(0.18 0.02 280)" }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>Agents:</label>
                    <input type="number" min={1} max={12} value={agentCountInput}
                      onChange={e => setAgentCountInput(Math.max(1, Math.min(12, parseInt(e.target.value) || 1)))}
                      className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center"
                      style={{ background: "oklch(0.1 0.012 280)", color: "oklch(0.85 0.18 192)", border: "1px solid oklch(0.18 0.02 280)" }}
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
                Select a Coordination Pattern to Transfer
              </h3>
              {availablePatterns.length === 0 ? (
                <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>No transferable coordination patterns found. Run the simulation first to discover patterns with Q-tables.</p>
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

          {/* Transfer Effectiveness Panel */}
          {stateRef.current?.isTransfer && (
            <div className="rounded-xl p-4 mb-6" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.75 0.15 160 / 0.3)" }}>
              <h3 className="text-sm font-semibold mb-3" style={{ color: "oklch(0.75 0.15 160)" }}>Transfer Effectiveness</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg p-3 text-center" style={{ background: "oklch(0.08 0.01 280)" }}>
                  <div className="text-lg font-bold font-mono" style={{ color: "oklch(0.85 0.18 192)" }}>{transferStats.taught}</div>
                  <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Taught Agents (delivered)</div>
                </div>
                <div className="rounded-lg p-3 text-center" style={{ background: "oklch(0.08 0.01 280)" }}>
                  <div className="text-lg font-bold font-mono" style={{ color: "oklch(0.7 0.2 25)" }}>{transferStats.self}</div>
                  <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Self-Taught (delivered)</div>
                </div>
              </div>
              {transferStats.taught > 0 && transferStats.self >= 0 && (
                <div className="mt-3 text-center">
                  <span className="text-xs font-mono px-3 py-1 rounded-full" style={{
                    background: transferStats.taught > transferStats.self ? "oklch(0.75 0.15 160 / 0.15)" : "oklch(0.7 0.2 25 / 0.15)",
                    color: transferStats.taught > transferStats.self ? "oklch(0.75 0.15 160)" : "oklch(0.7 0.2 25)",
                  }}>
                    {transferStats.taught > transferStats.self
                      ? `Knowledge transfer advantage: +${transferStats.taught - transferStats.self} deliveries`
                      : transferStats.taught === transferStats.self ? "Even performance" : "Self-taught leading"}
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="grid lg:grid-cols-[1fr_320px] gap-6">
            <div className="rounded-xl overflow-hidden" style={{ background: "oklch(0.06 0.01 280)", border: "1px solid oklch(0.15 0.02 280)" }}>
              <canvas ref={canvasRef} width={CW} height={CH} className="w-full" style={{ imageRendering: "auto" }} />
              <div className="flex items-center justify-between px-4 py-2" style={{ borderTop: "1px solid oklch(0.12 0.015 280)" }}>
                <div className="flex items-center gap-3">
                  {agentStats.slice(0, 4).map(a => (
                    <div key={a.id} className="flex items-center gap-1.5 text-xs">
                      <div className="w-2 h-2 rounded-full" style={{ background: a.color }} />
                      <span style={{ color: "oklch(0.6 0.02 250)" }}>{a.name}</span>
                      <span className="font-mono" style={{ color: "oklch(0.85 0.18 192)" }}>{a.delivered}</span>
                    </div>
                  ))}
                </div>
                <span className="text-xs font-mono" style={{ color: "oklch(0.7 0.18 150)" }}>{cargoStats.delivered}/{cargoStats.total} delivered</span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
                  <h3 className="text-sm font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>Fleet Performance</h3>
                </div>
                {agentStats.map(a => (
                  <div key={a.id} className="mb-2.5 last:mb-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: a.color }} />
                        <span className="text-xs" style={{ color: "oklch(0.7 0.02 250)" }}>{a.name}</span>
                        {a.isTeacher && <span className="text-[8px] px-1 rounded" style={{ background: "oklch(0.75 0.15 160 / 0.2)", color: "oklch(0.75 0.15 160)" }}>TEACHER</span>}
                        {a.isTaught && <span className="text-[8px] px-1 rounded" style={{ background: "oklch(0.85 0.18 192 / 0.2)", color: "oklch(0.85 0.18 192)" }}>TAUGHT</span>}
                        {!a.isTeacher && !a.isTaught && stateRef.current?.isTransfer && <span className="text-[8px] px-1 rounded" style={{ background: "oklch(0.7 0.2 25 / 0.2)", color: "oklch(0.7 0.2 25)" }}>SELF</span>}
                      </div>
                      <span className="text-xs font-mono" style={{ color: "oklch(0.85 0.18 192)" }}>{a.delivered} delivered</span>
                    </div>
                    <div className="flex justify-between">
                      <Tooltip><TooltipTrigger asChild><span className="text-[10px] cursor-help border-b border-dotted" style={{ color: "oklch(0.4 0.015 250)", borderColor: "oklch(0.25 0.01 250)" }}>{a.totalMoves} moves · {a.collisions} col · {a.waitTicks} waits</span></TooltipTrigger><TooltipContent className="max-w-[240px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Moves = total grid steps. Col = collisions with other agents. Waits = ticks spent pausing to avoid collision.</TooltipContent></Tooltip>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4" style={{ color: "oklch(0.85 0.18 192)" }} />
                  <h3 className="text-sm font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>
                    Discovered Patterns <span className="ml-2 text-xs font-mono px-1.5 py-0.5 rounded" style={{ background: "oklch(0.15 0.015 280)", color: "oklch(0.85 0.18 192)" }}>{patterns.length}</span>
                  </h3>
                </div>
                {patterns.length === 0 ? (
                  <div className="text-center py-6">
                    <Zap className="w-5 h-5 mx-auto mb-2" style={{ color: "oklch(0.3 0.02 250)" }} />
                    <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>Start the simulation to discover coordination patterns.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                    {patterns.map(p => (
                      <div key={p.id} className="rounded-lg p-3" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
                        <div className="flex items-start justify-between mb-1">
                          <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>
                            {p.name}
                            {p.qTable && <span className="ml-1.5 text-[9px] px-1 py-0.5 rounded font-mono" style={{ background: "oklch(0.85 0.18 192 / 0.15)", color: "oklch(0.85 0.18 192)" }}>Q-TABLE</span>}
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
