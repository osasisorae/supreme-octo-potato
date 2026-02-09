# Memory Leak Analysis

## Sources of unbounded growth:

1. **agent.visitedSet** — grows indefinitely as agents visit new cells. In a 32x22 maze with ~350 open cells, this is bounded by maze size. NOT the main problem.

2. **agent.qTable (Map)** — grows with every unique state visited. Bounded by maze cells (~350 states max). NOT the main problem.

3. **agent.trace** — capped at 2000 entries in patternDetector. OK.

4. **agent.trail** — capped at MAX_TRAIL=150. OK.

5. **frameCount** — increments forever. At 60fps, after 5 minutes = 18,000 frames. Number type, no memory issue.

6. **setTick / setPatterns / setAgentDisplay** — called every 5 ticks. Each call triggers React re-render. At tick 1000+, that's 200+ re-renders. The patterns array is spread-copied each time: `[...sessionPatternsRef.current]`. This creates garbage but GC should handle it.

7. **THE REAL PROBLEM: requestAnimationFrame running at 60fps with no throttle on the canvas redraw.** The draw function runs every frame (60fps), but agent movement only happens every TICK_INTERVAL=3 frames. So we're redrawing the entire maze grid (32x22 = 704 cells) 60 times per second even when nothing changed. After 5+ minutes, the browser's compositor and GC can't keep up.

8. **setTimeout accumulation** — `setTimeout(() => setNewPatternFlash(null), 2000)` creates a new timeout for every pattern discovered. If many patterns fire close together, these stack up.

## Fixes:

1. **Throttle canvas redraw** — Only redraw when agents actually move (every TICK_INTERVAL frames), not every frame. Use a dirty flag.
2. **Cap Q-table size per agent** — Evict least-visited entries when exceeding 400 states.
3. **Auto-pause at tick 2000** — Simulation has discovered all it can by then. Auto-pause and show a "simulation complete" message.
4. **Batch React state updates** — Use a single state update object instead of 3 separate setState calls.
5. **Clear pattern flash timeout** — Use a ref to clear previous timeout before setting new one.
6. **Use offscreen canvas for maze** — Draw the static maze once to an offscreen canvas, then just blit it each frame.
