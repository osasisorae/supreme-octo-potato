/*
 * Design: Bioluminescent Data — Organic Futurism
 * Obstacle Avoidance Course: Agents dodge moving obstacles to reach the goal
 * Maps to autonomous drones, self-driving, delivery robots
 */
import Navigation from "@/components/Navigation";
import ParticleField from "@/components/ParticleField";
import { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, RotateCcw, ShieldAlert, ArrowLeft, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";
import { savePattern, getNextPatternNumber, saveRun, type DiscoveredPattern } from "@/lib/patternStore";
import { Link } from "wouter";

const CW = 640, CH = 440, MAX_TICK = 2000, TICK_INT = 3, RENDER_EVERY = 2;

interface Obstacle { x: number; y: number; vx: number; vy: number; r: number; }
interface AvoidAgent {
  id: number; name: string; color: string; rgb: string;
  x: number; y: number; strategy: string;
  dodges: number; hits: number; goalReached: boolean; goalTick: number | null;
  qTable: Map<string, { action: string; value: number; visits: number }>;
}

const GOAL = { x: CW - 40, y: CH / 2 };

function createObstacles(n: number): Obstacle[] {
  return Array.from({ length: n }, () => ({
    x: 120 + Math.random() * (CW - 200), y: 40 + Math.random() * (CH - 80),
    vx: (Math.random() - 0.5) * 2.5, vy: (Math.random() - 0.5) * 2.5,
    r: 12 + Math.random() * 18,
  }));
}

function createAvoidAgents(): AvoidAgent[] {
  const strats = ["Cautious", "Aggressive", "Predictive", "Reactive"];
  const cols = [
    { c: "oklch(0.85 0.18 192)", r: "0,240,255" },
    { c: "oklch(0.7 0.2 25)", r: "255,100,80" },
    { c: "oklch(0.78 0.16 75)", r: "255,180,50" },
    { c: "oklch(0.65 0.22 285)", r: "180,120,255" },
  ];
  return strats.map((s, i) => ({
    id: i, name: s, color: cols[i].c, rgb: cols[i].r,
    x: 40, y: 80 + i * 80, strategy: s,
    dodges: 0, hits: 0, goalReached: false, goalTick: null,
    qTable: new Map(),
  }));
}

function detectObstaclePatterns(agent: AvoidAgent, tick: number, fired: Set<string>) {
  if (agent.goalReached) {
    const k = `goal:${agent.id}`;
    if (!fired.has(k)) {
      fired.add(k);
      const safeRate = Math.round((agent.dodges / Math.max(1, agent.dodges + agent.hits)) * 100);
      return {
        name: agent.hits === 0 ? "Perfect Evasion Protocol" : "Evasion Master",
        desc: `${agent.name} reached the goal in ${agent.goalTick} ticks with ${agent.dodges} dodges and ${agent.hits} hits. Safety rate: ${safeRate}%. ${agent.hits === 0 ? "Flawless obstacle avoidance — transferable to autonomous navigation." : "Effective evasion with minor collisions."}`,
        type: "Navigation" as const, eff: Math.round(70 + safeRate * 0.3 - agent.hits * 3),
        trigger: `Goal at tick ${agent.goalTick}, ${agent.hits} hits`,
      };
    }
  }
  const dk = `dodge-${20}:${agent.id}`;
  if (agent.dodges >= 20 && !fired.has(dk)) {
    fired.add(dk);
    return {
      name: "Dodge Protocol", desc: `${agent.name} executed ${agent.dodges} successful dodges. Developing reliable obstacle avoidance heuristics.`,
      type: "Strategy" as const, eff: Math.round(75 + Math.random() * 15), trigger: `${agent.dodges} dodges at tick ${tick}`,
    };
  }
  const dk2 = `dodge-${50}:${agent.id}`;
  if (agent.dodges >= 50 && !fired.has(dk2)) {
    fired.add(dk2);
    return {
      name: "Obstacle Awareness", desc: `${agent.name} has dodged ${agent.dodges} obstacles with only ${agent.hits} collisions. Advanced spatial awareness pattern.`,
      type: "Memory" as const, eff: Math.round(82 + Math.random() * 12), trigger: `${agent.dodges} dodges, ${agent.hits} hits`,
    };
  }
  const zk = `zero-hit:${agent.id}`;
  if (agent.dodges >= 30 && agent.hits === 0 && !fired.has(zk)) {
    fired.add(zk);
    return {
      name: "Perfect Evasion Streak", desc: `${agent.name} dodged ${agent.dodges} obstacles with zero collisions. Flawless predictive evasion suitable for safety-critical robotics.`,
      type: "Optimization" as const, eff: Math.round(92 + Math.random() * 7), trigger: `${agent.dodges} dodges, 0 hits`,
    };
  }
  return null;
}

export default function ObstacleEnvironment() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState(0);
  const [patterns, setPatterns] = useState<DiscoveredPattern[]>([]);
  const [agentStats, setAgentStats] = useState<AvoidAgent[]>([]);

  const stateRef = useRef<{
    obstacles: Obstacle[]; agents: AvoidAgent[]; tick: number; running: boolean;
    firedSet: Set<string>; frameCount: number; runId: string; patternsFound: number;
  } | null>(null);
  const rafRef = useRef(0);

  const initState = useCallback(() => {
    stateRef.current = {
      obstacles: createObstacles(15), agents: createAvoidAgents(), tick: 0,
      running: false, firedSet: new Set(), frameCount: 0, runId: `run-${Date.now()}`, patternsFound: 0,
    };
    setTick(0); setPatterns([]); setAgentStats([...stateRef.current.agents]);
    drawFrame();
  }, []);

  const drawFrame = useCallback(() => {
    const canvas = canvasRef.current; const state = stateRef.current;
    if (!canvas || !state) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;

    ctx.fillStyle = "rgba(8,8,20,1)"; ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = "rgba(255,100,80,0.03)"; ctx.lineWidth = 0.5;
    for (let x = 0; x < CW; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke(); }
    for (let y = 0; y < CH; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke(); }

    ctx.fillStyle = "rgba(100,255,100,0.15)"; ctx.strokeStyle = "rgba(100,255,100,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(GOAL.x, GOAL.y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(100,255,100,0.7)"; ctx.font = "10px monospace"; ctx.textAlign = "center";
    ctx.fillText("GOAL", GOAL.x, GOAL.y + 4);

    for (const ob of state.obstacles) {
      ctx.fillStyle = "rgba(255,60,60,0.3)"; ctx.strokeStyle = "rgba(255,60,60,0.6)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    for (const agent of state.agents) {
      if (agent.goalReached) continue;
      const rgb = agent.rgb;
      ctx.fillStyle = `rgba(${rgb},0.25)`; ctx.strokeStyle = `rgba(${rgb},0.7)`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(agent.x, agent.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowColor = `rgba(${rgb},0.5)`; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(agent.x, agent.y, 4, 0, Math.PI * 2); ctx.fillStyle = `rgba(${rgb},0.9)`; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = `rgba(${rgb},0.6)`; ctx.font = "9px monospace"; ctx.textAlign = "center";
      ctx.fillText(agent.name, agent.x, agent.y - 14);
    }

    ctx.fillStyle = "rgba(255,100,80,0.5)"; ctx.font = "11px monospace"; ctx.textAlign = "left";
    ctx.fillText(`OBSTACLE COURSE — TICK ${state.tick}`, 12, 20);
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
          } else if (agent.strategy === "Predictive") {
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

      const moveX = dx / goalDist + avoidX; const moveY = dy / goalDist + avoidY;
      const moveDist = Math.sqrt(moveX * moveX + moveY * moveY) || 1;
      agent.x += (moveX / moveDist) * speed; agent.y += (moveY / moveDist) * speed;
      agent.x = Math.max(8, Math.min(CW - 8, agent.x)); agent.y = Math.max(8, Math.min(CH - 8, agent.y));

      const sk = `${Math.round(agent.x / 20)},${Math.round(agent.y / 20)}|obs:${state.obstacles.filter(o => Math.sqrt((o.x - agent.x) ** 2 + (o.y - agent.y) ** 2) < 50).length}`;
      const action = avoidX !== 0 || avoidY !== 0 ? "dodge" : "advance";
      const reward = action === "dodge" ? 1 : 0.5;
      const ex = agent.qTable.get(sk);
      agent.qTable.set(sk, { action, value: (ex?.value || 0) * 0.9 + reward * 0.1, visits: (ex?.visits || 0) + 1 });
      if (agent.qTable.size > 300) {
        const entries = Array.from(agent.qTable.entries()).sort((a, b) => b[1].visits - a[1].visits);
        agent.qTable = new Map(entries.slice(0, 250));
      }

      const pr = detectObstaclePatterns(agent, state.tick, state.firedSet);
      if (pr) {
        const num = getNextPatternNumber();
        const qEntries = Array.from(agent.qTable.entries()).map(([s, v]) => ({ state: s, action: v.action, value: Math.round(v.value * 1000) / 1000, visits: v.visits })).sort((a, b) => b.visits - a.visits).slice(0, 500);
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
  const handleReset = () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); initState(); setRunning(false); };

  return (
    <div className="min-h-screen" style={{ background: "oklch(0.08 0.01 280)" }}>
      <Navigation />
      <ParticleField className="opacity-15" />
      <div className="relative z-10 pt-24 pb-16">
        <div className="container">
          <div className="flex items-center gap-3 mb-6">
            <Link href="/simulation"><span className="flex items-center gap-1 text-sm" style={{ color: "oklch(0.7 0.2 25)" }}><ArrowLeft className="w-4 h-4" /> Back to Environments</span></Link>
          </div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold" style={{ color: "oklch(0.95 0.005 250)" }}>
                Obstacle <span style={{ color: "oklch(0.7 0.2 25)" }}>Avoidance</span>
              </h1>
              <p className="text-sm mt-1" style={{ color: "oklch(0.5 0.02 250)" }}>4 agents · 15 moving obstacles · Dynamic navigation</p>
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

          <div className="grid lg:grid-cols-[1fr_320px] gap-6">
            <div className="rounded-xl overflow-hidden" style={{ background: "oklch(0.06 0.01 280)", border: "1px solid oklch(0.15 0.02 280)" }}>
              <canvas ref={canvasRef} width={CW} height={CH} className="w-full" style={{ imageRendering: "auto" }} />
              <div className="flex items-center gap-4 px-4 py-2" style={{ borderTop: "1px solid oklch(0.12 0.015 280)" }}>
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
                          <span className="text-xs" style={{ color: "oklch(0.7 0.02 250)" }}>{a.name}</span>
                        </div>
                        <span className="text-xs font-mono" style={{ color: safeRate >= 90 ? "oklch(0.7 0.18 150)" : "oklch(0.7 0.2 25)" }}>{safeRate}% safe</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "oklch(0.15 0.015 280)" }}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${safeRate}%`, background: a.color }} />
                      </div>
                      <div className="flex justify-between mt-0.5">
                        <span className="text-[10px]" style={{ color: "oklch(0.4 0.015 250)" }}>{a.dodges} dodges · {a.hits} hits</span>
                        {a.goalReached && <span className="text-[10px]" style={{ color: "oklch(0.7 0.18 150)" }}>✓ Goal @ {a.goalTick}</span>}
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
