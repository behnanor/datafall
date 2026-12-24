// Save carry-over check for the v1.05 new flow. Runs sample saves through the same load functions the game
// uses (migrateTutorial, migrateStory) and checks the expected result for each. No game state, no React.
//
//   sh tools/save-check/save-check.sh                 # all samples in tools/save-check/samples, exit 1 on failure
//   sh tools/save-check/save-check.sh path/save.json  # also print what any real save file loads as
//
// To add a case: drop a JSON save (or the relevant slices of one) in samples/ and add its expectations below.
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { finishLegacyTutorial, migrateTutorial } from '../../client/src/lib/useGame';
import {
  formatDepth, getBreachLabel, getChapter, getChapterBossText, getLayerName, getStoryPosition, getTargetName, isChapterBossAscension, migrateStory,
  type StoryState,
} from '../../client/src/lib/story';
import { isClickTabRevealed, isMiningRevealed } from '../../client/src/lib/firstHour';

type Save = Record<string, any>;
type Expect = Partial<Pick<StoryState, 'openingDone' | 'chaptersSeen' | 'questsDone' | 'demoCliffhangerSeen'>> & {
  chapter?: number;
  target?: string; // English name of what the player breaks now
  tutorialFinished?: boolean; // the old tutorial is done or skipped
};

const EXPECT: Record<string, Expect> = {
  'fresh.json': { openingDone: false, chaptersSeen: [], questsDone: [], chapter: 1, target: 'Open Port', tutorialFinished: false },
  'v104-mid-tutorial.json': { openingDone: true, chaptersSeen: [1], chapter: 1, tutorialFinished: false },
  'v103-old-tutorial.json': { openingDone: true, chaptersSeen: [1], chapter: 1, tutorialFinished: false },
  'v104-asc3.json': { openingDone: true, chaptersSeen: [1], chapter: 1, target: 'Cache Ring', tutorialFinished: true },
  'old-demo-asc1.json': { openingDone: true, chaptersSeen: [1], chapter: 1, target: 'Guest Network', tutorialFinished: true },
  'v104-chapter-end-asc19.json': { openingDone: true, chaptersSeen: [1, 2], chapter: 2, target: 'Deep Gate', tutorialFinished: true },
  'endless-asc57.json': { openingDone: true, chaptersSeen: [1, 2, 3, 4, 5], chapter: 5, target: 'The Abyss', tutorialFinished: true },
  'v105-quit-mid-opening.json': { openingDone: false, chaptersSeen: [], chapter: 1, tutorialFinished: false },
  'v105-story-garbage.json': { openingDone: true, chaptersSeen: [1, 2], questsDone: ['first_miner'], demoCliffhangerSeen: false, chapter: 2 },
};

const tutorialFinished = (t: ReturnType<typeof migrateTutorial>) =>
  t.skipped || !!t.rewardGranted || t.completedObjectives.includes('open_ascend');

const load = (save: Save) => {
  const stats = save.stats || {};
  const asc = Number(stats.totalAscensions ?? 0);
  const story = migrateStory(save.story, {
    totalAscensions: asc,
    totalClicks: Number(stats.totalClicks ?? 0),
    ownsAnyUpgrade: Array.isArray(save.upgrades) && save.upgrades.some((u: any) => (u?.count ?? 0) > 0),
  });
  const tutorial = migrateTutorial(save.tutorial);
  const pos = getStoryPosition(asc, !!save.finale?.completed);
  return { asc, story, tutorial, pos, chapter: getChapter(asc).number, target: getTargetName(pos, 'en') };
};

let failures = 0;
const check = (name: string, ok: boolean, detail: string) => {
  if (!ok) { failures++; console.log(`  FAIL ${name}: ${detail}`); }
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// 1. Sample saves.
const dir = join(__dirname, 'samples');
const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
for (const f of files) {
  const save: Save = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const r = load(save);
  console.log(`${f}: asc ${r.asc}, chapter ${r.chapter}, target "${r.target}", opening ${r.story.openingDone ? 'done' : 'plays'}, seen [${r.story.chaptersSeen}], tutorial ${tutorialFinished(r.tutorial) ? 'finished' : `phase ${r.tutorial.currentPhase}`}`);
  const e = EXPECT[f];
  if (!e) { check(f, false, 'no expectations in run-save-check.ts'); continue; }
  for (const key of ['openingDone', 'chaptersSeen', 'questsDone', 'demoCliffhangerSeen'] as const) {
    if (e[key] !== undefined) check(f, same(r.story[key], e[key]), `${key} = ${JSON.stringify(r.story[key])}, expected ${JSON.stringify(e[key])}`);
  }
  if (e.chapter !== undefined) check(f, r.chapter === e.chapter, `chapter ${r.chapter}, expected ${e.chapter}`);
  if (e.target !== undefined) check(f, r.target === e.target, `target "${r.target}", expected "${e.target}"`);
  if (e.tutorialFinished !== undefined) check(f, tutorialFinished(r.tutorial) === e.tutorialFinished, `tutorial finished = ${tutorialFinished(r.tutorial)}`);

  // Saving and loading again must not change the story slice.
  const again = migrateStory(JSON.parse(JSON.stringify(r.story)), { totalAscensions: r.asc, totalClicks: Number(save.stats?.totalClicks ?? 0), ownsAnyUpgrade: false });
  check(f, same(again, r.story), `story changes on a second load: ${JSON.stringify(again)}`);

  // v1.04 rollback: the tutorial slice the new flow writes must load as finished in the old code.
  const rolledBack = migrateTutorial(JSON.parse(JSON.stringify(finishLegacyTutorial(r.tutorial))));
  check(f, tutorialFinished(rolledBack) && rolledBack.phaseRewardsGranted === 5, `finished tutorial does not survive a v1.04 load: ${JSON.stringify(rolledBack)}`);
}

// 2. Layer and chapter table.
console.log('\nLayer table (ascensions done -> what the player breaks next):');
const table: Array<[number, boolean, string, number, boolean]> = [
  // asc, finale won, kind/layer, chapter, chapter boss next
  [0, false, 'layer 1', 1, false],
  [9, false, 'layer 10', 1, true],
  [10, false, 'layer 11', 2, false],
  [19, false, 'layer 20', 2, true],
  [39, false, 'layer 40', 4, true],
  [49, false, 'layer 50', 5, true],
  [50, false, 'core', 5, false],
  [57, true, 'abyss 7', 5, false],
];
for (const [asc, won, want, chapter, boss] of table) {
  const pos = getStoryPosition(asc, won);
  const got = pos.kind === 'layer' ? `layer ${pos.layer}` : pos.kind === 'abyss' ? `abyss ${pos.depth}` : 'core';
  console.log(`  asc ${asc}${won ? ' (finale won)' : ''}: ${got}, chapter ${getChapter(asc).number}, "${getTargetName(pos, 'en')}" / "${getTargetName(pos, 'tr')}"${isChapterBossAscension(asc) ? ', chapter boss' : ''}`);
  check(`table asc ${asc}`, got === want, `${got}, expected ${want}`);
  check(`table asc ${asc}`, getChapter(asc).number === chapter, `chapter ${getChapter(asc).number}, expected ${chapter}`);
  check(`table asc ${asc}`, isChapterBossAscension(asc) === boss, `chapter boss ${isChapterBossAscension(asc)}`);
}
// Chapter bosses: the Architect only at layer 50.
const bosses = [9, 19, 29, 39, 49].map(a => getChapterBossText(a)[0]);
console.log(`  chapter bosses: ${bosses.join(', ')}; button "${getBreachLabel('en')}" / "${getBreachLabel('tr')}", ${formatDepth(getStoryPosition(3, false), 'tr')}, ${formatDepth(getStoryPosition(57, true), 'en')}`);
check('chapter bosses', bosses.indexOf('The Architect') === 4 && bosses.lastIndexOf('The Architect') === 4, bosses.join(', '));
check('depth label', formatDepth(getStoryPosition(3, false), 'en') === 'Depth 3 / 50', formatDepth(getStoryPosition(3, false), 'en'));
const names = new Set(Array.from({ length: 50 }, (_, i) => getLayerName(i + 1, 'en')));
check('layer names', names.size === 50, `${names.size} unique English layer names, expected 50`);

// 3. New-flow tab unlocks (firstHour.ts) on load, before any production tick (data/s counted as 0).
// A save past the first ascension, or one that already bought the unlock, must have the tab at once; a fresh save must not.
console.log('\nTab unlocks on load (new flow):');
for (const f of files) {
  const save: Save = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const asc = Number(save.stats?.totalAscensions ?? 0);
  const ups: Array<{ id: string; count: number }> = Array.isArray(save.upgrades) ? save.upgrades.map((u: any) => ({ id: String(u?.id), count: Number(u?.count ?? 0) })) : [];
  const snap = { totalAscensions: asc, dataPerSecond: 0, upgrades: ups };
  const owned = (id: string) => (ups.find(u => u.id === id)?.count ?? 0) > 0;
  const click = isClickTabRevealed(snap), mining = isMiningRevealed(snap);
  console.log(`  ${f}: Click ${click ? 'open' : 'hidden'}, Mining ${mining ? 'open' : 'hidden'}`);
  if (asc > 0) check(f, click && mining, 'tabs must be open after the first ascension');
  if (owned('unlock_click_upgrades')) check(f, click, 'bought Click unlock must stay open');
  if (owned('unlock_crypto_mining')) check(f, mining, 'bought Mining unlock must stay open');
  if (f === 'fresh.json') check(f, !click && !mining, 'fresh save must start with both tabs hidden');
}

// 4. Real save files from the command line (printed only).
for (const path of process.argv.slice(2)) {
  const r = load(JSON.parse(readFileSync(path, 'utf8')));
  console.log(`\n${basename(path)}: ${JSON.stringify({ asc: r.asc, story: r.story, chapter: r.chapter, target: r.target, tutorialFinished: tutorialFinished(r.tutorial) })}`);
}

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll save checks passed.');
process.exit(failures ? 1 : 0);
