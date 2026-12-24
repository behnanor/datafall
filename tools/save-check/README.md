# Save carry-over check (v1.05 new flow)

Runs sample saves through the game's own load functions (`migrateTutorial` in `useGame.ts`, `migrateStory`
in `lib/story.ts`) and checks what each one becomes: does the opening play, which chapter intros count as
seen, what layer the player breaks next, and whether the old tutorial is finished. It also checks that the
finished `tutorial` slice the new flow writes still loads as finished in v1.04 code (Steam rollback), and the
layer/chapter table.

```
sh tools/save-check/save-check.sh                  # all samples, exits 1 if a check fails
sh tools/save-check/save-check.sh my-save.json     # also print what a real save file loads as
```

`samples/*.json` hold only the slices that matter (stats, upgrades, tutorial, story, finale), not full saves.
To add a case, add a file there and its expectations in `EXPECT` in `run-save-check.ts`.
