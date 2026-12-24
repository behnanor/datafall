// Save carry-over check for the v1.05 new flow. Runs sample saves through the same load functions the game
// uses (migrateTutorial, migrateStory) and checks the expected result for each. No game state, no React.
//
//   sh tools/save-check/save-check.sh                 # all samples in tools/save-check/samples, exit 1 on failure
//   sh tools/save-check/save-check.sh path/save.json  # also print what any real save file loads as
//
// To add a case: drop a JSON save (or the relevant slices of one) in samples/ and add its expectations below.
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { finishLegacyTutorial, getAscensionCost, migrateTutorial } from '../../client/src/lib/useGame';
import { getQuestBoard, makeQuestSnapshot, primeQuestsOnLoad, sumQuestRewards, type QuestSnapshot } from '../../client/src/lib/quests';
import {
  INITIAL_STORY, getLayerSpeedup, recordLayerSeconds,
  formatDepth, getBreachLabel, getChapter, getPendingStoryScene, getChapterBossText, getLayerName, getStoryPosition, getTargetName, isChapterBossAscension, migrateStory,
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
  'v104-chapter-end-asc19.json': { openingDone: true, chaptersSeen: [1, 2, 7], chapter: 2, target: 'Deep Gate', tutorialFinished: true },
  'endless-asc57.json': { openingDone: true, chaptersSeen: [1, 2, 3, 4, 5, 6, 7], chapter: 5, target: 'The Abyss', tutorialFinished: true },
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

  // An old save never opens on a chapter scene; a garbage slice may (it lost what was seen), nothing else.
  const pending = getPendingStoryScene(r.asc, !!save.finale?.completed, r.story.chaptersSeen);
  if (save.story === undefined) check(f, pending === null, `chapter scene ${pending} would play on load`);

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

// Chapter scenes: chapter 2-5 intros and the Core scene, never chapter 1 (the opening) or the Abyss.
const sceneCases: Array<[number, boolean, number[], number | null]> = [
  [0, false, [], null], [8, false, [1], 7], [8, false, [1, 7], null], [9, false, [1], null], [10, false, [1], 2], [10, false, [1, 2], null], [25, false, [], 3],
  [40, false, [1, 2, 3, 4], 5], [49, false, [1, 2, 3, 4, 5], null], [50, false, [1, 2, 3, 4, 5], 6], [57, true, [], null],
];
for (const [asc, won, seen, want] of sceneCases) {
  const got = getPendingStoryScene(asc, won, seen);
  check(`scene asc ${asc} seen [${seen}]`, got === want, `scene ${got}, expected ${want}`);
}

// 3. Quests: state-based, primed on load without reward, never pointing backwards.
console.log('\nQuests:');
{
  // An old asc-0 save that already owns 5 miners, the Click tab and 20 Nodes: those quests are done on load.
  const s = makeQuestSnapshot({ resources: { data: { amount: 50 }, credits: { amount: 20 }, crypto: { amount: 0 } }, upgrades: [{ id: 'data_miner_v1', count: 5 }, { id: 'unlock_click_upgrades', count: 1 }], totalAscensions: 0, totalClicks: 300, manualSells: 2, layerCost: getAscensionCost(0) });
  const primed = primeQuestsOnLoad(s, []);
  console.log(`  primed on load: [${primed}]`);
  check('prime', same(primed, ['l1_click', 'l1_miner', 'l1_nodes', 'l1_click_tab']), `primed ${JSON.stringify(primed)}`);
  check('prime board', getQuestBoard(s, primed).active?.def.id === 'l1_override' && getQuestBoard(s, primed).toComplete.length === 0, `active ${getQuestBoard(s, primed).active?.def.id}`);
}
{
  // A new player walks layer 1; one step is reached "the wrong way" (Nodes from the passive trickle, never Convert).
  const owned: Record<string, number> = {};
  let done: string[] = [];
  const snap = (o: Partial<QuestSnapshot>): QuestSnapshot => ({ totalAscensions: 0, totalClicks: 0, manualSells: 0, data: 0, credits: 0, crypto: 0, dataPerSecond: 0, cryptoPerSecond: 0, layerCost: getAscensionCost(0), owned: { ...owned }, ...o });
  const seen: string[] = [];
  const steps: Array<[string, Partial<QuestSnapshot>, () => void]> = [
    ['click', { totalClicks: 12 }, () => {}],
    ['miners', { totalClicks: 40 }, () => { owned.data_miner_v1 = 3; }],
    ['trickle nodes, no Convert yet', { totalClicks: 60, credits: 6 }, () => {}],
    ['first Convert', { totalClicks: 60, credits: 7, manualSells: 1 }, () => {}],
    ['free click tab', { totalClicks: 60, credits: 1, manualSells: 1 }, () => { owned.unlock_click_upgrades = 1; }],
    ['botnet before override', { totalClicks: 80, manualSells: 1 }, () => { owned.botnet_node = 1; }],
    ['override', { totalClicks: 90, manualSells: 1 }, () => { owned.manual_override = 1; }],
    ['mining', { totalClicks: 99, manualSells: 1 }, () => { owned.unlock_crypto_mining = 1; }],
    ['3 rigs', { totalClicks: 120, crypto: 990, manualSells: 1 }, () => { owned.crypto_rig_basic = 3; }],
    ['full', { totalClicks: 150, crypto: 1000, manualSells: 1 }, () => {}],
  ];
  let paid = { data: 0, credits: 0, crypto: 0 };
  for (const [label, o, act] of steps) {
    act();
    const s = snap(o);
    const b = getQuestBoard(s, done);
    const r = sumQuestRewards(s, b.toComplete);
    paid = { data: paid.data + (r.data ?? 0), credits: paid.credits + (r.credits ?? 0), crypto: paid.crypto + (r.crypto ?? 0) };
    done = [...done, ...b.toComplete.map(q => q.id)];
    const after = getQuestBoard(s, done);
    if (after.active) seen.push(after.active.def.id);
    check(`walk ${label}`, after.toComplete.length === 0, 'quests left unpaid after paying');
  }
  console.log(`  active quests along the way: ${seen.join(' > ')}; paid ${JSON.stringify(paid)}`);
  check('walk order', seen.every((id, i) => i === 0 || seen.indexOf(id) >= seen.indexOf(seen[i - 1])), 'the active quest went backwards');
  check('walk end', done.includes('l1_breach'), `done ${JSON.stringify(done)}`);
  check('crypto cap', paid.crypto <= 10, `crypto paid ${paid.crypto} pushed past the layer cost`);
}
{
  // Layer 7 side goals: crypto rewards are a share of the cost, capped at what is missing, paid once.
  const cost = getAscensionCost(6);
  const s = makeQuestSnapshot({ resources: { crypto: { amount: cost * 0.95 } }, upgrades: [{ id: 'botnet_node', count: 80 }, { id: 'crypto_rig_basic', count: 30 }], totalAscensions: 6, totalClicks: 1, layerCost: cost });
  const b = getQuestBoard(s, []);
  const r = sumQuestRewards(s, b.toComplete);
  console.log(`  layer 7 at 95%: completes [${b.toComplete.map(q => q.id)}], crypto +${r.crypto} of ${Math.floor(cost)}`);
  check('side cap', (r.crypto ?? 0) <= Math.ceil(cost * 0.05), `crypto ${r.crypto} over the missing 5%`);
  check('side once', getQuestBoard(s, b.toComplete.map(q => q.id)).toComplete.length === 0, 'side goals pay twice');
}

// 3b. New-flow tab unlocks (firstHour.ts) on load, before any production tick (data/s counted as 0).
// A save past the first ascension, or one that already bought the unlock, must have the tab at once; a fresh save must not.
// 3c. Layer 2 speed line and the layer 9 signal quest.
{
  let st = recordLayerSeconds(INITIAL_STORY, 1, 581);
  st = recordLayerSeconds(st, 2, 204.4);
  st = recordLayerSeconds(st, 11, 99); // past TIMED_LAYERS: not kept
  const x = getLayerSpeedup(st, 2);
  check('layer seconds', same(st.layerSeconds, [581, 204]) && x !== null && Math.abs(x - 581 / 204) < 1e-9, `${JSON.stringify(st.layerSeconds)} speedup ${x}`);
  check('speedup unknown', getLayerSpeedup(recordLayerSeconds(INITIAL_STORY, 2, 200), 2) === null, 'layer 1 time missing must give null');
  const again = migrateStory({ ...st, layerSeconds: [581, 'x', -3, 204] }, { totalAscensions: 2, totalClicks: 1, ownsAnyUpgrade: true });
  check('layer seconds load', same(again.layerSeconds, [581, 0, 0, 204]), JSON.stringify(again.layerSeconds));
  const l2 = getQuestBoard({ totalAscensions: 1, totalClicks: 0, manualSells: 1, layerSeconds: [581], data: 0, credits: 0, crypto: 0, dataPerSecond: 0, cryptoPerSecond: 0, layerCost: getAscensionCost(1), owned: {} }, []);
  const l2Aria = l2.active?.aria?.[0] ?? '';
  check('layer 2 aria', l2.active?.def.id === 'l2_breach' && l2Aria.includes('9:41'), l2Aria);
  const l9cost = getAscensionCost(8);
  const l9 = getQuestBoard({ totalAscensions: 8, totalClicks: 0, manualSells: 1, data: 0, credits: 0, crypto: 0, dataPerSecond: 0, cryptoPerSecond: 0, layerCost: l9cost, owned: {} }, []);
  check('layer 9 signal first', l9.side[0]?.def.id === 'l9_signal' && !l9.side.some(v => v.def.id === 'l9_halfway'), l9.side.map(v => v.def.id).join(','));
  const half = getQuestBoard({ totalAscensions: 8, totalClicks: 0, manualSells: 1, data: 0, credits: 0, crypto: l9cost / 2, dataPerSecond: 0, cryptoPerSecond: 0, layerCost: l9cost, owned: {} }, []);
  const paid = sumQuestRewards({ totalAscensions: 8, totalClicks: 0, manualSells: 1, data: 0, credits: 0, crypto: l9cost / 2, dataPerSecond: 0, cryptoPerSecond: 0, layerCost: l9cost, owned: {} }, half.toComplete);
  check('layer 9 signal reward', half.toComplete.some(q => q.id === 'l9_signal') && Math.abs(paid.crypto - l9cost * 0.25) < 1, `paid ${paid.crypto} of cost ${l9cost}`);
  const oldSave = migrateStory(undefined, { totalAscensions: 3, totalClicks: 50, ownsAnyUpgrade: true });
  const newSave = migrateStory(undefined, { totalAscensions: 0, totalClicks: 0, ownsAnyUpgrade: false });
  const cleaned = migrateStory({ openingDone: true, hintsSeen: ['camera', 'camera', 'bogus', 3] }, { totalAscensions: 0, totalClicks: 5, ownsAnyUpgrade: true });
  check('room hints', same(oldSave.hintsSeen, ['right_click', 'camera']) && same(newSave.hintsSeen, []) && same(cleaned.hintsSeen, ['camera']),
    `old ${JSON.stringify(oldSave.hintsSeen)} new ${JSON.stringify(newSave.hintsSeen)} cleaned ${JSON.stringify(cleaned.hintsSeen)}`);
  console.log(`\nLayer 2 line: "${l2Aria}"; layer 9 signal pays ${(100 * paid.crypto / l9cost).toFixed(0)}% of the layer`);
}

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
