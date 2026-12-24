// v1.05 new flow: "skip the opening on a new game" (per device, like the display prefs).
// Returning players who reset or start a fresh save can turn the opening scene off here.
const SKIP_OPENING_KEY = "datafall_skip_opening";

export function getSkipOpening(): boolean {
  try { return localStorage.getItem(SKIP_OPENING_KEY) === "on"; } catch { return false; }
}

export function setSkipOpening(skip: boolean) {
  try { localStorage.setItem(SKIP_OPENING_KEY, skip ? "on" : "off"); } catch { /* ignore */ }
}
