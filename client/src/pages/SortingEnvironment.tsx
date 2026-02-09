/*
 * Design: Bioluminescent Data — Organic Futurism
 * Object Sorting Arena: Robotic arm agents sort colored objects into bins
 * Maps to warehouse robotics (pick-and-place)
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { motion } from "framer-motion";
import { useEffect, useRef, useState, useCallback } from "react";
import {
  Play, Pause, RotateCcw, Boxes, ArrowLeft, Sparkles, Zap,
} from "lucide-react";
import { toast } from "sonner";
import { savePattern, getNextPatternNumber, saveRun, type DiscoveredPattern } from "@/lib/patternStore";
import { Link } from "wouter";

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
const OBJ_CLR: Record<ObjType, string> = { red: "oklch(0.65 0.25 25)", blue: "oklch(0.65 0.2 250)", green: "oklch(0.7 0.2 150)", yellow: "oklch(0.8 0.18 85)" };

interface SortObject { id: number; type: ObjType; x: number; y: number; sorted: boolean; heldBy: number | null; }
interface Bin { type: ObjType; x: number; y: number; count: number; }
interface SortAgent {
  id: number; name: string; color: string; rgbColor: string;
  x: number; y: number; holding: number | null; strategy: string;
  sortedCount: number; mistakes: number; totalMoves: number; efficiency: number;
  qTable: Map<string, { action: string; value: number; visits: number }>;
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

function createAgents(): SortAgent[] {
  const strats = ["Nearest First", "Type Specialist", "Sweep Left-Right"];
  const cols = [
    { color: "oklch(0.85 0.18 192)", rgb: "0,240,255" },
    { color: "oklch(0.65 0.22 285)", rgb: "180,120,255" },
    { color: "oklch(0.78 0.16 75)", rgb: "255,180,50" },
  ];
  return strats.map((s, i) => ({
    id: i, name: `Arm-${String.fromCharCode(65 + i)}`, color: cols[i].color, rgbColor: cols[i].rgb,
    x: CANVAS_W / 2 + (i - 1) * 120, y: CANVAS_H / 2, holding: null, strategy: s,
    sortedCount: 0, mistakes: 0, totalMoves: 0, efficiency: 0, qTable: new Map(),
  }));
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
  const k2 = `flawless:${agent.id}`;
  if (agent.sortedCount >= 5 && agent.mistakes === 0 && !fired.has(k2)) {
    fired.add(k2);
    return {
      name: "Flawless Classification", desc: `${agent.name} sorted ${agent.sortedCount} objects with zero misclassifications. Reliable object-to-bin mapping for real pick-and-place systems.`,
      type: "Strategy" as const, eff: Math.round(88 + Math.random() * 10), trigger: `${agent.sortedCount} sorted, 0 mistakes`,
    };
  }
  const k3 = `speed:${agent.id}`;
  if (agent.sortedCount >= 3 && tick < 300 && !fired.has(k3)) {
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

  const stateRef = useRef<{
    objects: SortObject[]; bins: Bin[]; agents: SortAgent[]; tick: number;
    running: boolean; firedSet: Set<string>; frameCount: number; runId: string; patternsFound: number;
  } | null>(null);
  const rafRef = useRef(0);

  const initState = useCallback(() => {
    const objects = createObjects(12);
    const bins = createBins();
    const agents = createAgents();
    stateRef.current = { objects, bins, agents, tick: 0, running: false, firedSet: new Set(), frameCount: 0, runId: `run-${Date.now()}`, patternsFound: 0 };
    setTick(0); setPatterns([]); setAgentStats([...agents]);
    drawFrame();
  }, []);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current; const state = stateRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;

    ctx.fillStyle = "rgba(8,8,20,1)"; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // Grid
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
      ctx.fillStyle = `rgba(${rgb},0.25)`; ctx.strokeStyle = `rgba(${rgb},0.7)`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(agent.x, agent.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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
    ctx.fillStyle = "rgba(255,180,50,0.5)"; ctx.font = "11px monospace"; ctx.textAlign = "left";
    ctx.fillText(`SORTING ARENA — TICK ${state.tick}`, 12, 20);
    const sorted = state.objects.filter(o => o.sorted).length;
    ctx.fillText(`Sorted: ${sorted}/${state.objects.length}`, 12, 36);
    if (state.running) { ctx.fillStyle = "rgba(100,255,100,0.6)"; ctx.fillText("● LIVE", CANVAS_W - 60, 20); }
  }, []);

  const stepSimulation = useCallback(() => {
    const state = stateRef.current; if (!state) return;
    state.tick++;
    const speed = 3;

    for (const agent of state.agents) {
      const stateKey = `${Math.round(agent.x)},${Math.round(agent.y)}|h:${agent.holding !== null}`;

      if (agent.holding === null) {
        const unsorted = state.objects.filter(o => !o.sorted && o.heldBy === null);
        if (unsorted.length === 0) continue;
        let target: SortObject | null = null;

        if (agent.strategy === "Nearest First") {
          let minD = Infinity;
          for (const o of unsorted) { const d = Math.abs(o.x - agent.x) + Math.abs(o.y - agent.y); if (d < minD) { minD = d; target = o; } }
        } else if (agent.strategy === "Type Specialist") {
          const pref = OBJ_TYPES[agent.id % 4];
          const pool = unsorted.filter(o => o.type === pref);
          const src = pool.length > 0 ? pool : unsorted;
          let minD = Infinity;
          for (const o of src) { const d = Math.abs(o.x - agent.x) + Math.abs(o.y - agent.y); if (d < minD) { minD = d; target = o; } }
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
          if (agent.qTable.size > 300) {
            const entries = Array.from(agent.qTable.entries()).sort((a, b) => b[1].visits - a[1].visits);
            agent.qTable = new Map(entries.slice(0, 250));
          }
        } else {
          agent.x += (dx / dist) * speed; agent.y += (dy / dist) * speed; agent.totalMoves++;
        }
      }

      const pr = detectSortPatterns(agent, state.tick, state.objects.length, state.firedSet);
      if (pr) {
        const num = getNextPatternNumber();
        const qEntries = Array.from(agent.qTable.entries()).map(([s, v]) => ({ state: s, action: v.action, value: Math.round(v.value * 1000) / 1000, visits: v.visits })).sort((a, b) => b.visits - a.visits).slice(0, 500);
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
  const handleReset = () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); initState(); setRunning(false); };

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-15" />
      <div className="relative z-10 pt-24 pb-16">
        <div className="container">
          <div className="flex items-center gap-3 mb-6">
            <Link href="/simulation"><span className="flex items-center gap-1 text-sm" style={{ color: "oklch(0.78 0.16 75)" }}><ArrowLeft className="w-4 h-4" /> Back to Environments</span></Link>
          </div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                Object <span style={{ color: "oklch(0.78 0.16 75)" }}>Sorting Arena</span>
              </h1>
              <p className="text-sm mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>3 agents · 12 objects · 4 bins · Pick-and-place robotics</p>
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

          <div className="grid lg:grid-cols-[1fr_320px] gap-6">
            <div className="rounded-xl overflow-hidden" style={{ background: "oklch(0.06 0.01 280)", border: "1px solid oklch(0.15 0.02 280)" }}>
              <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} className="w-full" style={{ imageRendering: "auto" }} />
              <div className="flex items-center gap-4 px-4 py-2" style={{ borderTop: "1px solid oklch(0.12 0.015 280)" }}>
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
                      </div>
                      <span className="text-xs font-mono" style={{ color: "oklch(0.78 0.16 75)" }}>{a.sortedCount}/12</span>
                    </div>
                    <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "oklch(0.15 0.015 280)" }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${(a.sortedCount / 12) * 100}%`, background: a.color }} />
                    </div>
                    <div className="flex justify-between mt-0.5">
                      <span className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>{a.totalMoves} moves · {a.mistakes} errors</span>
                      <span className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>{a.strategy}</span>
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
