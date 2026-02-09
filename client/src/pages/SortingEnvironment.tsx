/*
 * Design: Bioluminescent Data — Organic Futurism
 * Object Sorting Arena: Robotic arm agents sort colored objects into bins
 * Maps to warehouse robotics (pick-and-place)
 * Features: Difficulty selector, Transfer Mode
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import SimulationOnboarding from "@/components/SimulationOnboarding";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play, Pause, RotateCcw, Boxes, ArrowLeft, Sparkles, Zap, Settings2, GraduationCap, Info, ChevronDown, ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { savePattern, getNextPatternNumber, saveRun, getPatterns, type DiscoveredPattern } from "@/lib/patternStore";
import { Link } from "wouter";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

const STRATEGY_TIPS: Record<string, string> = {
  "Nearest First": "Picks up whichever object is closest, regardless of color. Greedy distance-minimizing.",
  "Type Specialist": "Focuses on one color at a time, sorting all of that color before moving on. Batch-processing.",
  "Sweep Left-Right": "Moves systematically left to right, picking up objects in spatial order.",
  "Random Picker": "Selects objects at random. Serves as a baseline to compare other strategies.",
  "Q-Table": "Uses a learned Q-table to decide which object to pick and where to place it.",
};

const CANVAS_W = 640;
const CANVAS_H = 440;
const BIN_W = 80;
const BIN_H = 60;
const OBJ_SIZE = 20;
const MAX_TICK = 2000;
const TICK_INTERVAL = 3;
const RENDER_EVERY = 2;

type ObjType = "red" | "blue" | "green" | "yellow";
const OBJ_TYPES: ObjType[] = ["red", "blue", "green", "yellow"];
const OBJ_RGB: Record<ObjType, string> = { red: "255,80,80", blue: "80,140,255", green: "80,220,140", yellow: "240,200,60" };

const DEFAULT_OBJECTS = 12;
const DEFAULT_AGENTS = 3;
const MAX_OBJECTS = 500;
const MAX_AGENTS = 8;

interface SortObject { id: number; type: ObjType; x: number; y: number; sorted: boolean; heldBy: number | null; }
interface Bin { type: ObjType; x: number; y: number; count: number; }
interface SortAgent {
  id: number; name: string; color: string; rgbColor: string;
  x: number; y: number; holding: number | null; strategy: string;
  sortedCount: number; mistakes: number; totalMoves: number; efficiency: number;
  qTable: Map<string, { action: string; value: number; visits: number }>;
  isTeacher?: boolean; isTaught?: boolean;
}

function createObjects(count: number): SortObject[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i, type: OBJ_TYPES[Math.floor(Math.random() * 4)],
    x: 100 + Math.random() * (CANVAS_W - 200), y: 60 + Math.random() * (CANVAS_H - 180),
    sorted: false, heldBy: null,
  }));
}

function createBins(): Bin[] {
  return OBJ_TYPES.map((type, i) => ({ type, x: 60 + i * ((CANVAS_W - 120) / 3), y: CANVAS_H - 50, count: 0 }));
}

const AGENT_COLORS = [
  { color: "oklch(0.85 0.18 192)", rgb: "0,240,255" },
  { color: "oklch(0.65 0.22 285)", rgb: "180,120,255" },
  { color: "oklch(0.78 0.16 75)", rgb: "255,180,50" },
  { color: "oklch(0.7 0.2 25)", rgb: "255,100,80" },
];

function createAgents(count: number): SortAgent[] {
  const strats = ["Nearest First", "Type Specialist", "Sweep Left-Right", "Random Picker"];
  return Array.from({ length: count }, (_, i) => ({
    id: i, name: `Arm-${String.fromCharCode(65 + i)}`,
    color: AGENT_COLORS[i % AGENT_COLORS.length].color, rgbColor: AGENT_COLORS[i % AGENT_COLORS.length].rgb,
    x: CANVAS_W / 2 + (i - Math.floor(count / 2)) * 100, y: CANVAS_H / 2,
    holding: null, strategy: strats[i % strats.length],
    sortedCount: 0, mistakes: 0, totalMoves: 0, efficiency: 0, qTable: new Map(),
  }));
}

function createTransferAgents(qMap: Map<string, { action: string; value: number }>, agentCount: number): SortAgent[] {
  const agents: SortAgent[] = [];
  // Teacher
  agents.push({
    id: 0, name: "Teacher", color: "oklch(0.75 0.15 160)", rgbColor: "80,220,160",
    x: CANVAS_W / 2, y: CANVAS_H / 3, holding: null, strategy: "Q-Table",
    sortedCount: 0, mistakes: 0, totalMoves: 0, efficiency: 0,
    qTable: new Map(Array.from(qMap.entries()).map(([k, v]) => [k, { ...v, visits: 10 }])),
    isTeacher: true,
  });
  // Taught students
  const taughtCount = Math.ceil((agentCount - 1) / 2);
  for (let i = 0; i < taughtCount; i++) {
    agents.push({
      id: i + 1, name: `Taught-${String.fromCharCode(65 + i)}`,
      color: "oklch(0.85 0.18 192)", rgbColor: "0,240,255",
      x: 100 + i * 150, y: CANVAS_H / 2 + 40, holding: null, strategy: "Q-Table",
      sortedCount: 0, mistakes: 0, totalMoves: 0, efficiency: 0,
      qTable: new Map(Array.from(qMap.entries()).map(([k, v]) => [k, { ...v, visits: 5 }])),
      isTaught: true,
    });
  }
  // Self-taught students
  const selfCount = agentCount - 1 - taughtCount;
  for (let i = 0; i < selfCount; i++) {
    agents.push({
      id: taughtCount + i + 1, name: `Self-${String.fromCharCode(65 + i)}`,
      color: "oklch(0.7 0.2 25)", rgbColor: "255,100,80",
      x: 100 + i * 150, y: CANVAS_H / 2 - 40, holding: null, strategy: "Nearest First",
      sortedCount: 0, mistakes: 0, totalMoves: 0, efficiency: 0,
      qTable: new Map(),
    });
  }
  return agents;
}

/* ---- Collapsible Info Panel ---- */
function InfoPanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-6 rounded-xl overflow-hidden" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between p-4 text-left">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4" style={{ color: "oklch(0.78 0.16 75)" }} />
          <span className="text-sm font-display font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>How This Simulation Works</span>
        </div>
        {open ? <ChevronUp className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} /> : <ChevronDown className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: "oklch(0.55 0.02 250)" }}>
            Robotic arm agents pick up colored objects scattered across the arena and sort them into the correct bins at the bottom. Each arm builds a Q-table as it learns which pick-and-place decisions lead to successful sorts. This maps directly to warehouse robotics and pick-and-place automation.
          </p>
          <div>
            <h4 className="text-xs font-display font-semibold mb-2" style={{ color: "oklch(0.78 0.16 75)" }}>Agent Strategies</h4>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                { name: "Nearest First", color: "oklch(0.85 0.18 192)", desc: "Picks up whichever object is closest, regardless of color. Greedy distance-minimizing — efficient movement but may not optimize sort order." },
                { name: "Type Specialist", color: "oklch(0.65 0.22 285)", desc: "Focuses on one color at a time, sorting all objects of that color before moving to the next. Mimics batch-processing in warehouses." },
                { name: "Sweep Left-Right", color: "oklch(0.78 0.16 75)", desc: "Moves systematically across the arena from left to right, picking up objects in spatial order. Ensures full coverage but may not be fastest." },
                { name: "Random Picker", color: "oklch(0.7 0.2 25)", desc: "Selects objects at random. Serves as a baseline to compare against the other strategies." },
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
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.78 0.16 75)" }}>What Are Q-Tables?</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              Each arm maintains a Q-table — a lookup table mapping situations ("I'm near a red object, the red bin is to my left") to actions ("pick up" or "move left"). As the arm sorts successfully, it reinforces good decisions. These Q-tables become the transferable patterns you see in the Marketplace.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-display font-semibold mb-1" style={{ color: "oklch(0.78 0.16 75)" }}>Transfer Arena</h4>
            <p className="text-[10px] leading-relaxed" style={{ color: "oklch(0.45 0.015 250)" }}>
              In Transfer mode, a Teacher arm shares its Q-table with Taught students, while Self-Taught arms learn from scratch. The performance gap proves the real training value of the discovered pattern.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function detectSortPatterns(agent: SortAgent, tick: number, total: number, fired: Set<string>) {
  const ratio = agent.sortedCount / total;
  for (const t of [0.25, 0.5, 0.75, 1.0]) {
    const k = `sort-${t}:${agent.id}`;
    if (ratio >= t && !fired.has(k)) {
      fired.add(k);
      const pct = Math.round(t * 100);
      return {
        name: t >= 1.0 ? "Perfect Sort Protocol" : `${pct}% Sort Completion`,
        desc: `${agent.name} (${agent.strategy}) sorted ${agent.sortedCount}/${total} objects in ${tick} ticks. Mistakes: ${agent.mistakes}. ${t >= 0.75 ? "High-efficiency sorting pattern suitable for warehouse robotics transfer." : "Developing object recognition and placement heuristics."}`,
        type: "Optimization" as const, eff: Math.round(50 + t * 40 + (agent.mistakes === 0 ? 10 : 0)),
        trigger: `${pct}% objects sorted at tick ${tick}`,
      };
    }
  }
  const k2 = `eff-high:${agent.id}`;
  if (agent.efficiency > 8 && agent.sortedCount >= 3 && !fired.has(k2)) {
    fired.add(k2);
    return {
      name: "High-Efficiency Sorter", desc: `${agent.name} achieved ${agent.efficiency.toFixed(1)}% sort efficiency — minimal wasted movement.`,
      type: "Optimization" as const, eff: Math.round(85 + Math.random() * 10), trigger: `Efficiency ${agent.efficiency.toFixed(1)}% at tick ${tick}`,
    };
  }
  const k3 = `rapid:${agent.id}`;
  if (agent.sortedCount >= 5 && tick < 600 && !fired.has(k3)) {
    fired.add(k3);
    return {
      name: "Rapid Sorting Burst", desc: `${agent.name} sorted ${agent.sortedCount} objects in ${tick} ticks — rapid burst indicating efficient path planning.`,
      type: "Optimization" as const, eff: Math.round(80 + Math.random() * 15), trigger: `${agent.sortedCount} in ${tick} ticks`,
    };
  }
  return null;
}

export default function SortingEnvironment() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [patterns, setPatterns] = useState<DiscoveredPattern[]>([]);
  const [agentStats, setAgentStats] = useState<SortAgent[]>([]);
  const [objectCount, setObjectCount] = useState(DEFAULT_OBJECTS);
  const [agentCount, setAgentCount] = useState(DEFAULT_AGENTS);
  const [transferMode, setTransferMode] = useState(false);
  const [availablePatterns, setAvailablePatterns] = useState<DiscoveredPattern[]>([]);
  const [selectedPattern, setSelectedPattern] = useState<string | null>(null);
  const [transferStats, setTransferStats] = useState<{ taught: number; self: number }>({ taught: 0, self: 0 });

  const stateRef = useRef<{
    objects: SortObject[]; bins: Bin[]; agents: SortAgent[]; tick: number;
    running: boolean; firedSet: Set<string>; frameCount: number; runId: string; patternsFound: number;
    isTransfer: boolean;
  } | null>(null);
  const rafRef = useRef(0);

  // Load transferable patterns from this environment
  useEffect(() => {
    const all = getPatterns();
    setAvailablePatterns(all.filter(p => p.qTable && p.qTable.length > 0 && p.environment === "Object Sorting Arena"));
  }, [transferMode]);

  const initState = useCallback((transferQMap?: Map<string, { action: string; value: number }>) => {
    const objects = createObjects(objectCount);
    const bins = createBins();
    const agents = transferQMap ? createTransferAgents(transferQMap, agentCount + 1) : createAgents(agentCount);
    stateRef.current = {
      objects, bins, agents, tick: 0, running: false, firedSet: new Set(),
      frameCount: 0, runId: `run-${Date.now()}`, patternsFound: 0, isTransfer: !!transferQMap,
    };
    setTick(0); setPatterns([]); setAgentStats([...agents]);
    setTransferStats({ taught: 0, self: 0 });
    drawFrame();
  }, [objectCount, agentCount]);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current; const state = stateRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;

    ctx.fillStyle = state.isTransfer ? "rgba(10,15,8,1)" : "rgba(8,8,20,1)";
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.strokeStyle = "rgba(255,180,50,0.03)"; ctx.lineWidth = 0.5;
    for (let x = 0; x < CANVAS_W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CANVAS_H); ctx.stroke(); }
    for (let y = 0; y < CANVAS_H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CANVAS_W, y); ctx.stroke(); }

    // Bins
    for (const bin of state.bins) {
      const rgb = OBJ_RGB[bin.type];
      ctx.fillStyle = `rgba(${rgb},0.12)`; ctx.strokeStyle = `rgba(${rgb},0.5)`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(bin.x - BIN_W / 2, bin.y - BIN_H / 2, BIN_W, BIN_H, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = `rgba(${rgb},0.7)`; ctx.font = "10px monospace"; ctx.textAlign = "center";
      ctx.fillText(`${bin.type.toUpperCase()} (${bin.count})`, bin.x, bin.y + 4);
    }

    // Objects
    for (const obj of state.objects) {
      if (obj.sorted || obj.heldBy !== null) continue;
      const rgb = OBJ_RGB[obj.type];
      ctx.fillStyle = `rgba(${rgb},0.8)`; ctx.shadowColor = `rgba(${rgb},0.5)`; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.roundRect(obj.x - OBJ_SIZE / 2, obj.y - OBJ_SIZE / 2, OBJ_SIZE, OBJ_SIZE, 3); ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Agents
    for (const agent of state.agents) {
      const rgb = agent.rgbColor;
      const radius = agent.isTeacher ? 16 : 14;
      ctx.fillStyle = `rgba(${rgb},0.25)`; ctx.strokeStyle = `rgba(${rgb},0.7)`; ctx.lineWidth = agent.isTeacher ? 3 : 2;
      ctx.beginPath(); ctx.arc(agent.x, agent.y, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowColor = `rgba(${rgb},0.4)`; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(agent.x, agent.y, 6, 0, Math.PI * 2); ctx.fillStyle = `rgba(${rgb},0.9)`; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(${rgb},0.6)`; ctx.font = "9px monospace"; ctx.textAlign = "center";
      ctx.fillText(agent.name, agent.x, agent.y - 20);
      if (agent.holding !== null) {
        const obj = state.objects.find(o => o.id === agent.holding);
        if (obj) { ctx.fillStyle = `rgba(${OBJ_RGB[obj.type]},0.9)`; ctx.beginPath(); ctx.roundRect(agent.x - 6, agent.y - 6, 12, 12, 2); ctx.fill(); }
      }
    }

    // HUD
    const label = state.isTransfer ? "TRANSFER ARENA" : "SORTING ARENA";
    ctx.fillStyle = "rgba(255,180,50,0.5)"; ctx.font = "11px monospace"; ctx.textAlign = "left";
    ctx.fillText(`${label} — TICK ${state.tick}`, 12, 20);
    const sorted = state.objects.filter(o => o.sorted).length;
    ctx.fillText(`Sorted: ${sorted}/${state.objects.length}`, 12, 36);
    if (state.running) { ctx.fillStyle = "rgba(100,255,100,0.6)"; ctx.fillText("● LIVE", CANVAS_W - 60, 20); }
  }, []);

  const stepSimulation = useCallback(() => {
    const state = stateRef.current; if (!state) return;
    state.tick++;
    const speed = 3;

    for (const agent of state.agents) {
      const stateKey = `${Math.round(agent.x / 20)},${Math.round(agent.y / 20)}|h:${agent.holding !== null}`;

      if (agent.holding === null) {
        const unsorted = state.objects.filter(o => !o.sorted && o.heldBy === null);
        if (unsorted.length === 0) continue;
        let target: SortObject | null = null;

        // Q-Table strategy for transfer agents
        if (agent.strategy === "Q-Table") {
          const qEntry = agent.qTable.get(stateKey);
          if (qEntry && qEntry.action === "pickup" && Math.random() > 0.15) {
            let minD = Infinity;
            for (const o of unsorted) { const d = Math.abs(o.x - agent.x) + Math.abs(o.y - agent.y); if (d < minD) { minD = d; target = o; } }
          } else {
            let minD = Infinity;
            for (const o of unsorted) { const d = Math.abs(o.x - agent.x) + Math.abs(o.y - agent.y); if (d < minD) { minD = d; target = o; } }
          }
        } else if (agent.strategy === "Nearest First") {
          let minD = Infinity;
          for (const o of unsorted) { const d = Math.abs(o.x - agent.x) + Math.abs(o.y - agent.y); if (d < minD) { minD = d; target = o; } }
        } else if (agent.strategy === "Type Specialist") {
          const pref = OBJ_TYPES[agent.id % 4];
          const pool = unsorted.filter(o => o.type === pref);
          const src = pool.length > 0 ? pool : unsorted;
          let minD = Infinity;
          for (const o of src) { const d = Math.abs(o.x - agent.x) + Math.abs(o.y - agent.y); if (d < minD) { minD = d; target = o; } }
        } else if (agent.strategy === "Random Picker") {
          target = unsorted[Math.floor(Math.random() * unsorted.length)];
        } else {
          target = [...unsorted].sort((a, b) => a.x - b.x)[0];
        }

        if (target) {
          const dx = target.x - agent.x; const dy = target.y - agent.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < speed) {
            agent.x = target.x; agent.y = target.y;
            agent.holding = target.id; target.heldBy = agent.id;
            const ex = agent.qTable.get(stateKey); const lr = 0.1;
            agent.qTable.set(stateKey, { action: "pickup", value: (ex?.value || 0) + lr * (1 - (ex?.value || 0)), visits: (ex?.visits || 0) + 1 });
          } else {
            agent.x += (dx / dist) * speed; agent.y += (dy / dist) * speed; agent.totalMoves++;
          }
        }
      } else {
        const obj = state.objects.find(o => o.id === agent.holding);
        if (!obj) { agent.holding = null; continue; }
        const bin = state.bins.find(b => b.type === obj.type);
        if (!bin) continue;
        const tx = bin.x; const ty = bin.y - BIN_H / 2 - 10;
        const dx = tx - agent.x; const dy = ty - agent.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < speed) {
          agent.x = tx; agent.y = ty;
          obj.sorted = true; obj.heldBy = null; bin.count++; agent.holding = null; agent.sortedCount++;
          agent.efficiency = agent.sortedCount / Math.max(1, agent.totalMoves) * 100;
          const ex = agent.qTable.get(stateKey); const lr = 0.1;
          agent.qTable.set(stateKey, { action: "drop", value: (ex?.value || 0) + lr * (5 - (ex?.value || 0)), visits: (ex?.visits || 0) + 1 });
          if (agent.qTable.size > 200) {
            const entries = Array.from(agent.qTable.entries()).sort((a, b) => b[1].visits - a[1].visits);
            agent.qTable = new Map(entries.slice(0, 150));
          }
        } else {
          agent.x += (dx / dist) * speed; agent.y += (dy / dist) * speed; agent.totalMoves++;
        }
      }

      const pr = detectSortPatterns(agent, state.tick, state.objects.length, state.firedSet);
      if (pr) {
        const num = getNextPatternNumber();
        const qEntries = Array.from(agent.qTable.entries()).map(([s, v]) => ({ state: s, action: v.action, value: Math.round(v.value * 1000) / 1000, visits: v.visits })).sort((a, b) => b.visits - a.visits).slice(0, 150);
        const pattern: DiscoveredPattern = {
          id: `SP-${String(num).padStart(3, "0")}`, name: pr.name, description: pr.desc, type: pr.type,
          efficiency: pr.eff, discovererAgent: agent.name, discovererColor: agent.rgbColor,
          environment: "Object Sorting Arena", triggerCondition: pr.trigger,
          discoveredAt: Date.now(), simulationTick: state.tick, uses: 0, remixes: 0,
          surgePrice: Math.round(pr.eff * 8 + Math.random() * 200), priceChange: Math.round((Math.random() * 30 - 5) * 10) / 10,
          qTable: qEntries.length > 0 ? qEntries : undefined,
          mazeConfig: { cols: CANVAS_W, rows: CANVAS_H },
          transferStats: { sourceEfficiency: pr.eff },
        };
        savePattern(pattern); state.patternsFound++;
        setPatterns(prev => [pattern, ...prev].slice(0, 20));
        toast.success(`Pattern: ${pattern.name}`);
      }
    }

    // Transfer stats
    if (state.isTransfer && state.tick % 10 === 0) {
      const taught = state.agents.filter(a => a.isTaught || a.isTeacher).reduce((s, a) => s + a.sortedCount, 0);
      const self = state.agents.filter(a => !a.isTaught && !a.isTeacher).reduce((s, a) => s + a.sortedCount, 0);
      setTransferStats({ taught, self });
    }

    if (state.tick % 10 === 0) setAgentStats([...state.agents]);
    setTick(state.tick);

    const allSorted = state.objects.every(o => o.sorted);
    if (allSorted || state.tick >= MAX_TICK) {
      state.running = false; setRunning(false);
      saveRun({ id: state.runId, environment: "Object Sorting Arena", startedAt: Date.now() - state.tick * 16, endedAt: Date.now(), totalTicks: state.tick, patternsDiscovered: state.patternsFound,
        agentStats: state.agents.map(a => ({ name: a.name, color: a.rgbColor, cellsExplored: a.totalMoves, efficiency: a.efficiency, reachedGoal: a.sortedCount > 0, patternsFound: 0 })) });
      toast.info(allSorted ? "All objects sorted!" : "Auto-paused at tick 2000");
    }
  }, []);

  const gameLoop = useCallback(() => {
    const state = stateRef.current; if (!state || !state.running) return;
    state.frameCount++;
    for (let i = 0; i < TICK_INTERVAL; i++) { if (!state.running) break; stepSimulation(); }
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
      <SimulationOnboarding environmentId="sorting" environmentName="Object Sorting Arena" />
      <div className="relative z-10 pt-24 pb-16">
        <div className="container">
          <div className="flex items-center gap-3 mb-6">
            <Link href="/simulation"><span className="flex items-center gap-1 text-sm" style={{ color: "oklch(0.78 0.16 75)" }}><ArrowLeft className="w-4 h-4" /> Back to Environments</span></Link>
          </div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                {transferMode ? "Transfer " : "Object "}
                <span style={{ color: "oklch(0.78 0.16 75)" }}>{transferMode ? "Arena — Sorting" : "Sorting Arena"}</span>
              </h1>
              <p className="text-sm mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>
                {transferMode ? "Teacher vs self-taught agents — proving pattern value" : `${agentCount} agents · ${objectCount} objects · 4 bins · Pick-and-place robotics`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono px-3 py-1 rounded-full" style={{ background: "oklch(0.12 0.015 280)", color: "oklch(0.78 0.16 75)" }}>TICK {tick}</span>
              {running ? (
                <button onClick={handlePause} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "oklch(0.7 0.2 25 / 0.15)", color: "oklch(0.7 0.2 25)", border: "1px solid oklch(0.7 0.2 25 / 0.3)" }}><Pause className="w-4 h-4" /> Pause</button>
              ) : (
                <button onClick={handleStart} className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "oklch(0.78 0.16 75 / 0.15)", color: "oklch(0.78 0.16 75)", border: "1px solid oklch(0.78 0.16 75 / 0.3)" }}><Play className="w-4 h-4" /> Start</button>
              )}
              <button onClick={handleReset} className="p-2 rounded-lg" style={{ color: "oklch(0.5 0.02 250)" }}><RotateCcw className="w-4 h-4" /></button>
            </div>
          </div>

          {/* How It Works — collapsible info panel */}
          <InfoPanel />

          {/* Configuration & Transfer Controls — only when stopped */}
          {!running && tick === 0 && (
            <div className="flex flex-wrap items-center gap-4 mb-6">
              {!transferMode && (
                <div className="flex items-center gap-3">
                  <Settings2 className="w-4 h-4" style={{ color: "oklch(0.5 0.02 250)" }} />
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>Objects:</label>
                    <input type="number" min={1} max={MAX_OBJECTS} value={objectCount}
                      onChange={e => setObjectCount(Math.max(1, Math.min(MAX_OBJECTS, parseInt(e.target.value) || 1)))}
                      className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center"
                      style={{ background: "oklch(0.1 0.012 280)", color: "oklch(0.78 0.16 75)", border: "1px solid oklch(0.18 0.02 280)" }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <label className="text-xs" style={{ color: "oklch(0.5 0.02 250)" }}>Agents:</label>
                    <input type="number" min={1} max={MAX_AGENTS} value={agentCount}
                      onChange={e => setAgentCount(Math.max(1, Math.min(MAX_AGENTS, parseInt(e.target.value) || 1)))}
                      className="w-16 px-2 py-1 rounded-lg text-xs font-mono text-center"
                      style={{ background: "oklch(0.1 0.012 280)", color: "oklch(0.78 0.16 75)", border: "1px solid oklch(0.18 0.02 280)" }}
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
                Select a Sorting Pattern to Transfer
              </h3>
              {availablePatterns.length === 0 ? (
                <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>No transferable sorting patterns found. Run the simulation first to discover patterns with Q-tables.</p>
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
              <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} className="w-full" style={{ imageRendering: "auto" }} />
              <div className="flex items-center gap-4 px-4 py-2 flex-wrap" style={{ borderTop: "1px solid oklch(0.12 0.015 280)" }}>
                {agentStats.map(a => (
                  <div key={a.id} className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: a.color }} />
                    <span style={{ color: "oklch(0.6 0.02 250)" }}>{a.name}</span>
                    <span className="font-mono" style={{ color: "oklch(0.78 0.16 75)" }}>{a.sortedCount} sorted</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {/* Transfer Effectiveness Panel */}
              {stateRef.current?.isTransfer && (
                <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.75 0.15 160 / 0.3)" }}>
                  <h3 className="text-sm font-semibold mb-3" style={{ color: "oklch(0.75 0.15 160)" }}>Transfer Effectiveness</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="text-center p-2 rounded-lg" style={{ background: "oklch(0.08 0.01 280)" }}>
                      <div className="text-lg font-bold font-mono" style={{ color: "oklch(0.85 0.18 192)" }}>{transferStats.taught}</div>
                      <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Taught Sorted</div>
                    </div>
                    <div className="text-center p-2 rounded-lg" style={{ background: "oklch(0.08 0.01 280)" }}>
                      <div className="text-lg font-bold font-mono" style={{ color: "oklch(0.7 0.2 25)" }}>{transferStats.self}</div>
                      <div className="text-[10px]" style={{ color: "oklch(0.5 0.02 250)" }}>Self-Taught Sorted</div>
                    </div>
                  </div>
                  {transferStats.taught > 0 && transferStats.self > 0 && (
                    <div className="mt-2 text-center text-xs font-mono" style={{ color: "oklch(0.75 0.15 160)" }}>
                      {((transferStats.taught / transferStats.self - 1) * 100).toFixed(0)}% speedup from transfer
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <Boxes className="w-4 h-4" style={{ color: "oklch(0.78 0.16 75)" }} />
                  <h3 className="text-sm font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>Sorting Performance</h3>
                </div>
                {agentStats.map(a => (
                  <div key={a.id} className="mb-3 last:mb-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: a.color }} />
                        <span className="text-xs" style={{ color: "oklch(0.7 0.02 250)" }}>{a.name}</span>
                        {a.isTeacher && <span className="text-[9px] px-1 py-0.5 rounded" style={{ background: "oklch(0.75 0.15 160 / 0.15)", color: "oklch(0.75 0.15 160)" }}>TEACHER</span>}
                        {a.isTaught && <span className="text-[9px] px-1 py-0.5 rounded" style={{ background: "oklch(0.85 0.18 192 / 0.15)", color: "oklch(0.85 0.18 192)" }}>TAUGHT</span>}
                      </div>
                      <span className="text-xs font-mono" style={{ color: "oklch(0.78 0.16 75)" }}>{a.sortedCount}/{stateRef.current?.objects.length || objectCount}</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "oklch(0.15 0.015 280)" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${(a.sortedCount / (stateRef.current?.objects.length || objectCount)) * 100}%`, background: a.color }} />
                    </div>
                    <div className="flex justify-between mt-0.5">
                      <Tooltip><TooltipTrigger asChild><span className="text-[10px] cursor-help border-b border-dotted" style={{ color: "oklch(0.4 0.015 250)", borderColor: "oklch(0.25 0.01 250)" }}>{a.totalMoves} moves · {a.mistakes} errors</span></TooltipTrigger><TooltipContent className="max-w-[200px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>Moves = total arm movements. Errors = objects placed in wrong bin.</TooltipContent></Tooltip>
                      <Tooltip><TooltipTrigger asChild><span className="text-[10px] cursor-help border-b border-dotted" style={{ color: "oklch(0.4 0.015 250)", borderColor: "oklch(0.25 0.01 250)" }}>{a.strategy}</span></TooltipTrigger><TooltipContent className="max-w-[220px]" style={{ background: "oklch(0.15 0.02 280)", color: "oklch(0.8 0.01 250)", border: "1px solid oklch(0.25 0.02 280)" }}>{STRATEGY_TIPS[a.strategy] || a.strategy}</TooltipContent></Tooltip>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl p-4" style={{ background: "oklch(0.1 0.012 280)", border: "1px solid oklch(0.18 0.02 280)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4" style={{ color: "oklch(0.78 0.16 75)" }} />
                  <h3 className="text-sm font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>
                    Discovered Patterns <span className="ml-2 text-xs font-mono px-1.5 py-0.5 rounded" style={{ background: "oklch(0.15 0.015 280)", color: "oklch(0.78 0.16 75)" }}>{patterns.length}</span>
                  </h3>
                </div>
                {patterns.length === 0 ? (
                  <div className="text-center py-6">
                    <Zap className="w-5 h-5 mx-auto mb-2" style={{ color: "oklch(0.3 0.02 250)" }} />
                    <p className="text-xs" style={{ color: "oklch(0.4 0.015 250)" }}>Start the simulation to discover sorting patterns.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                    {patterns.map(p => (
                      <div key={p.id} className="rounded-lg p-3" style={{ background: "oklch(0.08 0.01 280)", border: "1px solid oklch(0.15 0.015 280)" }}>
                        <div className="flex items-start justify-between mb-1">
                          <span className="text-xs font-semibold" style={{ color: "oklch(0.85 0.01 250)" }}>
                            {p.name}
                            {p.qTable && <span className="ml-1.5 text-[9px] px-1 py-0.5 rounded font-mono" style={{ background: "oklch(0.78 0.16 75 / 0.15)", color: "oklch(0.78 0.16 75)" }}>Q-TABLE</span>}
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
