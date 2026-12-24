// New flow (v1.05): first-hour economy rules shared by the game (useGame.ts), the quest list (quests.ts)
// and the pacing sim (tools/sim). Pure functions, no React, so the sim runs the exact same rules.
//
// In the new flow the Click and Mining tabs are not bought any more. Their unlock upgrades
// (unlock_click_upgrades, unlock_crypto_mining) stay in the upgrade list and in saves, but the game grants
// them for free (count 1) once these predicates turn true. Everything here only applies while
// STORY_FLOW_ENABLED (story.ts) is on.
//
// Timing targets from the economy review (/mnt/project-files/datafall/v1.05-yeni-akis/2-ekonomi-ve-tempo.md):
// Click tab at ~1-2 min, Mining at ~5 min for a new player. Opening Mining earlier makes new players put
// their data into rigs before the data economy grows, which makes the first ascension slower, not faster.

export interface FirstHourSnapshot {
  totalAscensions: number;
  /** Current data per second (production rate, not counting clicks). */
  dataPerSecond: number;
  upgrades: ReadonlyArray<{ id: string; count: number }>;
}

export const CLICK_UNLOCK_ID = 'unlock_click_upgrades';
export const MINING_UNLOCK_ID = 'unlock_crypto_mining';

/** Click tab opens once the player owns this many Basic Data Miners (or any Advanced Data Miner). */
export const CLICK_TAB_MINERS = 5;
/** Mining opens once the player owns a Botnet Cluster (id botnet_node) and makes this much data per second. */
export const MINING_TAB_BOTNETS = 1;
export const MINING_TAB_DATA_PER_SECOND = 600;

/** Pay-with-data (auto-sell) works in the first run once the player has converted data by hand this many times. */
export const AUTO_SELL_AFTER_MANUAL_SELLS = 1;

const countOf = (s: FirstHourSnapshot, id: string) => s.upgrades.find(u => u.id === id)?.count ?? 0;

export const isClickTabRevealed = (s: FirstHourSnapshot): boolean =>
  s.totalAscensions > 0 ||
  countOf(s, CLICK_UNLOCK_ID) > 0 ||
  countOf(s, 'data_miner_v1') >= CLICK_TAB_MINERS ||
  countOf(s, 'data_miner_v2') > 0;

export const isMiningRevealed = (s: FirstHourSnapshot): boolean =>
  s.totalAscensions > 0 ||
  countOf(s, MINING_UNLOCK_ID) > 0 ||
  (countOf(s, 'botnet_node') >= MINING_TAB_BOTNETS && s.dataPerSecond >= MINING_TAB_DATA_PER_SECOND);

/** True when pay-with-data should work. Old flow: from the first ascension on. New flow: also in run 0 after the first manual sale. */
export const isAutoSellActive = (
  totalAscensions: number,
  manualSells: number,
  storyFlowEnabled: boolean,
  unlockAscension: number,
): boolean =>
  totalAscensions >= unlockAscension || (storyFlowEnabled && manualSells >= AUTO_SELL_AFTER_MANUAL_SELLS);
