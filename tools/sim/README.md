# Pacing sim

`run-sim.ts` imports the real economy code from `client/src/lib/useGame.ts` (upgrade costs, production,
ascension cost and prestige reward), so it always matches the current game numbers.

```
sh tools/sim/sim.sh active 50    # 5 clicks/s, greedy buyer, up to ascension 50
sh tools/sim/sim.sh casual 10    # 2 clicks/s
sh tools/sim/sim.sh idle 10      # 0.5 clicks/s
EVENTS=1 sh tools/sim/sim.sh active 5   # also print the first purchase of every machine per run
```

It prints minutes per run, total hours, the longest wait between two purchases ("dead stretch") and the
prestige earned. It is an optimistic greedy player: no pickups, Time Warp, crits, loot, bosses, Paragon or
Black Market, so real players are slower. Use it to compare before/after a balance change, not as a forecast.

## Full sim (v1.04 systems)

`run-full-sim.ts` adds everything that changes pacing on top of the base sim: Run Protocols (best of the real
seeded offer), Network Events (seeded, real weights/durations), contract crypto (1/2/4% of the ascension cost),
Paragon Lab I/II/III and Abyss Core, boss fights with their modifiers (constants copied from BossEncounter.tsx),
the Core finale, and Endless with Abyss Boons and Core Echoes.

```
sh tools/sim/full-sim.sh active 100           # all systems on, up to ascension 100 (= Endless depth 50)
PREMERGE=1 sh tools/sim/full-sim.sh active 100 # roughly v1.04 before PRs #8-#12 (no protocols/events/contract share/Paragon III/boons)
POLICY=skilled sh tools/sim/full-sim.sh active 100   # buyer tries several data/crypto balances per run (slower to run)
BOSSTABLE=1 ... / BOSSPROBE=1 ...              # clicks per second each boss fight needs
```

`SKILLS=clicker|automation|miner` adds a v1.05 Skill Tree build (off by default; `SKILLS2` picks the second path).
Autopilot only counts with `CPS=0`, and the greedy buyer never saves data, so Data Interest is undervalued.

Toggles (set to 0 to switch off): PROTO EVENTS CONTRACTS PARAGON BOSSES. What-if knobs: NOHEAD=1 (no Head Start),
HEADMULT, FIXED=<protocol id|standard>, CPS, ABYSSMULT, ABYSSPCT, BOONPCT, VERBOSE=1, DEBUGRUN=1.
Same caveat as the base sim: optimistic, no time spent in menus, boss intros or loot boxes. Compare runs, don't forecast.

Head Start uses the game's `getHeadStartData` (v1.05: tied to the run's ascension cost). To check run lengths for a
zigzag, compare neighbouring runs: `VERBOSE=1 POLICY=skilled sh tools/sim/full-sim.sh active 50`.

## New flow (v1.05, first hour)

`FLOW=1` uses the new first-hour rules from `client/src/lib/firstHour.ts`: the Click and Mining tabs open by
themselves (Click at 5 Basic Data Miners, Mining at a Botnet Cluster + 600 data/s) instead of being bought,
pay-with-data turns on after the first manual Convert, and the quests from `client/src/lib/quests.ts` pay their
rewards (`getQuestBoard` / `sumQuestRewards`, crypto capped at the amount still missing) instead of contracts. `QUESTS=0` turns the quest rewards off. The default follows
`STORY_FLOW_ENABLED` in `story.ts`. `DECIDE=<s>` makes the buyer look at the shop only every few seconds (a new
player is about `DECIDE=15`), and `PHASES=1` prints the run-0 timeline. Both sims share the same rules.

```
FLOW=1 PHASES=1 DECIDE=15 sh tools/sim/full-sim.sh casual 10   # new player, new flow
FLOW=0 PHASES=1 DECIDE=15 sh tools/sim/full-sim.sh casual 10   # same player, old flow
```

## Challenges (v1.05)

`CHAL=1` assumes the player clears every challenge in the run where it opens (the handicap itself is not simulated),
so from the next run on they have its flat bonus or perk (Quick Boot, Wide Offer, Hidden/Deep Branch, Specialist;
Overcharge is skipped because the sim has no click crits). `CHALSET=old|new|all` picks the 4 flat-bonus ones, the 6
perk ones, or all. Default off.

```
CHAL=1 SKILLS=miner sh tools/sim/full-sim.sh active 50
```

## Extra tiers (v1.05)

13 upgrades added in v1.05 (4 data machines, 4 rigs, 5 click upgrades) open at ascensions 1-12 via `requiredAscensions`,
so run 0 is unchanged. Keystroke Macro (`click_multiplier`) multiplies the whole click; both sims count it.
Check (FLOW=1, before -> after): first ascension 4.6/6.8 min unchanged; active asc 50 5.81 -> 5.62 h; casual asc 40 5.34 -> 5.15 h;
idle asc 30 4.24 -> 4.05 h; Endless depth 50 12.6 -> 11.3 h.
