// v1.05 new flow: text of the layer 9 signal scene and the layer 2 "broke faster" line.
// Kept apart from chapterText.ts so the story pieces don't edit one file.
// DRAFT TEXT: draft(en, tr) copies English into the other four languages until the text pass.
import type { L6 } from "./bossVariants";
import type { SceneLine, SceneText } from "./chapterText";
import { draft } from "./storyText";

const sys = (en: string, tr: string): SceneLine => ({ speaker: "system", text: draft(en, tr) });
const aria = (en: string, tr: string): SceneLine => ({ speaker: "aria", text: draft(en, tr) });

/** Start of layer 9, the longest run of chapter 1: a reason to push on. Its quest (l9_signal) pays the big reward. */
export const SIGNAL_SCENE: SceneText = {
  eyebrow: draft("LAYER 9 / 50", "KATMAN 9 / 50"),
  title: draft("A Signal", "Bir Sinyal"),
  subtitle: draft("Something on this layer knows ARIA's name", "Bu katmanda bir şey ARIA'nın adını biliyor"),
  lines: [
    sys("> layer 9 ... incoming signal, source unknown", "> katman 9 ... gelen sinyal, kaynak bilinmiyor"),
    aria("Wait. That signal is written in my code.", "Dur. O sinyal benim kodumla yazılmış."),
    aria("A piece of me was left down here. It's still full of crypto.", "Benden bir parça burada kalmış. Hâlâ kripto dolu."),
    aria("Fill half the layer and it's ours. Then the Edge Warden.", "Katmanın yarısını doldur, o bizim. Sonra Kenar Bekçisi."),
  ],
};

/** On the fall after layer 2. {x} = how many times faster than layer 1, e.g. "2.8". */
export const DESCENT_FASTER: L6 = draft("Layer 2 broke {x}x faster than layer 1. That's your prestige.", "2. katman, 1. katmandan {x} kat hızlı kırıldı. İşte prestij bu.");
