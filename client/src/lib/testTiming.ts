// Test builds only (VITE_TEST_BUILD=true): a timing log of the first hour, so playtests give real times
// for the new flow (first sale, tabs opening, first rig, boss, ascension) instead of sim guesses.
// Each mark is written once per session to the console, to window.__datafallTiming and, in the Electron
// build, to the game's log file (Settings > open logs folder) as a line starting with [TIMING].
// In normal and demo builds every function here does nothing.

const ENABLED = import.meta.env.VITE_TEST_BUILD === 'true';
const sessionStart = Date.now();
const seen = new Set<string>();

export interface TimingMark {
  key: string;
  /** Real seconds since the game window opened. */
  sessionSec: number;
  /** stats.playTime at the mark, in seconds (play time of the whole save). */
  playTimeSec?: number;
  ascension?: number;
  note?: string;
}

const marks: TimingMark[] = [];

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

/** Record a timing mark. `once` (default true) keeps only the first mark per key and ascension. */
export const markTiming = (
  key: string,
  info: { playTimeSec?: number; ascension?: number; note?: string } = {},
  once = true,
): void => {
  if (!ENABLED) return;
  const id = `${key}@${info.ascension ?? ''}`;
  if (once && seen.has(id)) return;
  seen.add(id);
  const mark: TimingMark = { key, sessionSec: Math.round((Date.now() - sessionStart) / 1000), ...info };
  marks.push(mark);
  const line = `[TIMING] ${key} session ${fmt(mark.sessionSec)}`
    + (info.playTimeSec !== undefined ? ` play ${fmt(info.playTimeSec)}` : '')
    + (info.ascension !== undefined ? ` asc ${info.ascension}` : '')
    + (info.note ? ` ${info.note}` : '');
  try {
    // eslint-disable-next-line no-console
    console.info(line);
    const w = window as unknown as { __datafallTiming?: TimingMark[]; df?: { logError?: (t: string) => void } };
    w.__datafallTiming = marks;
    w.df?.logError?.(line);
  } catch {
    // never let the log break the game
  }
};
