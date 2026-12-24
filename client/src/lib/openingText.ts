// v1.05 new flow: text of the opening scene (dark terminal -> ARIA -> first click cracks the Core).
// Kept apart from storyText.ts so the opening and the quest/chapter pieces don't edit one file.
// DRAFT TEXT: draft(en, tr) copies English into the other four languages until the text pass.
// ARIA lines stay short (about 12 words): the player may already be clicking.
import type { L6 } from "./bossVariants";
import { draft } from "./storyText";

export type OpeningLine = { speaker: "system" | "aria"; text: L6 };

/** Typed one after another on the dark terminal before the first click. */
export const OPENING_BOOT_LINES: OpeningLine[] = [
  { speaker: "system", text: draft("> trace 0x00 ... carrier found", "> iz 0x00 ... taşıyıcı bulundu") },
  { speaker: "aria", text: draft("Signal caught... Are you real?", "Sinyal yakalandı... Sen gerçek misin?") },
  { speaker: "aria", text: draft("If you are, touch the Core.", "Gerçeksen, Çekirdeğe dokun.") },
];

/** Pulses under the Core until the first click. */
export const OPENING_CLICK_PROMPT: L6 = draft("CLICK", "TIKLA");

/** Shown while the room lights up after the Core cracks. */
export const OPENING_AFTER_CRACK: L6 = draft(
  "You're real. Fifty layers to the bottom. Let's start.",
  "Gerçeksin. Dibe elli katman var. Başlayalım.",
);

export const OPENING_SPEAKER: L6 = draft("ARIA", "ARIA");
export const OPENING_SKIP_HINT: L6 = draft("Esc: skip", "Esc: atla");

// Settings > Story
export const OPENING_SETTING_LABEL: L6 = draft("Opening on a new game", "Yeni oyunda açılış");
export const OPENING_SETTING_PLAY: L6 = draft("Play", "Oynat");
export const OPENING_SETTING_SKIP: L6 = draft("Skip", "Atla");
export const OPENING_REPLAY_BUTTON: L6 = draft("Watch the story again", "Hikâyeyi baştan izle");
export const OPENING_REPLAY_NOTE: L6 = draft(
  "Plays the opening now. Chapter scenes show again when you reach them. Your progress stays.",
  "Açılış şimdi oynar. Bölüm sahneleri, o bölüme gelince yeniden çıkar. İlerlemen kalır.",
);
export const STORY_GROUP_TITLE: L6 = draft("Story", "Hikâye");
