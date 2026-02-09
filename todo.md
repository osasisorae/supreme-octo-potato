# SpiritVerse — Working Flywheel TODO

## Phase 1: Fix Simulation Memory Leak
- [ ] Cap trail history per agent (max N positions)
- [ ] Limit discovered patterns array size
- [ ] Add frame budgeting / throttle tick rate
- [ ] Clean up requestAnimationFrame on unmount properly
- [ ] Test: run simulation 10+ minutes without freeze

## Phase 2: Real Pattern Discovery Engine
- [ ] Define pattern types with detection criteria (e.g., wall-follow streak, backtrack efficiency, exploration coverage milestone, speed record)
- [ ] Implement real-time behavior analysis per agent per tick
- [ ] Generate unique pattern IDs and meaningful descriptions based on actual agent behavior
- [ ] Add rarity/efficiency scoring based on how the pattern was discovered
- [ ] Visual feedback when a pattern is discovered (pulse, notification)

## Phase 3: localStorage Persistence
- [ ] Create a shared store module (patterns, simulation runs)
- [ ] Save discovered patterns to localStorage on discovery
- [ ] Save simulation run metadata (environment, duration, agents, patterns found)
- [ ] Load persisted patterns on app init
- [ ] Add clear/reset functionality

## Phase 4: Wire Marketplace to Real Data
- [ ] Remove all hardcoded mock patterns from Marketplace
- [ ] Read patterns from localStorage store
- [ ] Display real patterns with actual efficiency scores, discovery timestamps
- [ ] Search/filter works on real data
- [ ] Empty state when no patterns discovered yet ("Run a simulation to discover patterns")

## Phase 5: End-to-End Test & Polish
- [ ] Full flow: start simulation → discover pattern → see it in marketplace
- [ ] Verify no memory leaks over extended run
- [ ] Mobile responsiveness check
- [ ] Final checkpoint
