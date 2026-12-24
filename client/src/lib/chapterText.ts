// v1.05 new flow: text of the chapter scenes, the layer-down fall after each breach, the chapter boss intros
// and the demo's cliffhanger. Kept apart from storyText.ts / openingText.ts so the story pieces don't edit one file.
// DRAFT TEXT: draft(en, tr) copies English into the other four languages until the text pass.
// ARIA lines stay short (about 12 words). Every scene has a line for a won and a lost boss fight, because a lost
// fight still breaks the layer.
import type { L6 } from "./bossVariants";
import { draft } from "./storyText";

export type SceneLine = { speaker: "system" | "aria"; text: L6 };
/** A line that reads differently after a lost boss fight. */
export type OutcomeLine = { speaker: "system" | "aria"; win: L6; loss: L6 };

export interface SceneText {
  /** Small line above the title ("CHAPTER 2", "LAYER 5 / 50"). {n} = chapter number. */
  eyebrow: L6;
  /** Big title. Empty: the chapter name from storyText.ts. */
  title?: L6;
  /** Line under the title. Empty: the chapter tagline from storyText.ts. */
  subtitle?: L6;
  /** Typed one after another. The first ARIA line answers the boss fight that just ended. */
  lines: Array<SceneLine | OutcomeLine>;
}

const sys = (en: string, tr: string): SceneLine => ({ speaker: "system", text: draft(en, tr) });
const aria = (en: string, tr: string): SceneLine => ({ speaker: "aria", text: draft(en, tr) });
const ariaOutcome = (win: [string, string], loss: [string, string]): OutcomeLine => ({
  speaker: "aria", win: draft(win[0], win[1]), loss: draft(loss[0], loss[1]),
});

const CHAPTER_EYEBROW = draft("CHAPTER {n}", "BÖLÜM {n}");

/** Index = chapter number - 2: the scene that closes chapter n-1 and opens chapter n (2-5). */
export const CHAPTER_SCENES: SceneText[] = [
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys("> layer 10 down ... Surface Grid cleared", "> katman 10 düştü ... Yüzey Ağı temiz"),
      ariaOutcome(
        ["The Edge Warden is gone. The city can't see us anymore.", "Kenar Bekçisi gitti. Şehir artık bizi göremiyor."],
        ["The Warden nearly had us. Messy, but we fell through.", "Bekçi az kalsın yakalıyordu. Dağınık oldu ama geçtik."],
      ),
      aria("Below is the Deep Net. People hide things here.", "Aşağısı Derin Ağ. İnsanlar bir şeyleri burada saklar."),
      aria("Stay close. Down here, the network fights back.", "Yakın dur. Burada ağ karşılık verir."),
    ],
  },
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys("> layer 20 down ... Deep Net cleared", "> katman 20 düştü ... Derin Ağ temiz"),
      ariaOutcome(
        ["Broker Prime just sold its last secret. To us.", "Baş Komisyoncu son sırrını sattı. Bize."],
        ["Broker Prime kept its secrets. We took the floor instead.", "Baş Komisyoncu sırlarını tuttu. Biz de zemini aldık."],
      ),
      aria("Next: the Black Servers. Old machines, still running.", "Sırada Kara Sunucular var. Eski makineler, hâlâ çalışıyor."),
      aria("I know this place. I think I was built here.", "Burayı tanıyorum. Sanırım ben burada yapıldım."),
    ],
  },
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys("> layer 30 down ... Black Servers cleared", "> katman 30 düştü ... Kara Sunucular temiz"),
      ariaOutcome(
        ["The Blackout Engine went dark. Fitting.", "Karartma Motoru karardı. Yakıştı."],
        ["The Blackout Engine hit hard. We still broke through.", "Karartma Motoru sert vurdu. Yine de kırdık."],
      ),
      aria("This is the Core Shell. Every wall from here is part of it.", "Burası Çekirdek Kabuğu. Buradan sonra her duvar onun parçası."),
      aria("It knows my voice. It keeps calling me back.", "Sesimi tanıyor. Beni geri çağırıp duruyor."),
    ],
  },
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys("> layer 40 down ... Core Shell breached", "> katman 40 düştü ... Çekirdek Kabuğu delindi"),
      ariaOutcome(
        ["The Sentinel is down. There's no shell left.", "Nöbetçi düştü. Kabuk kalmadı."],
        ["The Sentinel cracked us. We cracked it harder.", "Nöbetçi bizi çatlattı. Biz onu daha çok."],
      ),
      aria("We're inside the Core now. Ten layers to the Architect.", "Artık Çekirdeğin içindeyiz. Mimara on katman var."),
      aria("Whatever waits down there... thank you, Operator.", "Aşağıda ne beklerse beklesin... teşekkürler, Operatör."),
    ],
  },
];

/** After layer 50: all layers broken, the finale (the Core itself) is next. */
export const CORE_SCENE: SceneText = {
  eyebrow: draft("LAYER 50 / 50", "KATMAN 50 / 50"),
  title: draft("The Core", "Çekirdek"),
  subtitle: draft("No layers left. Only the mind behind them.", "Katman kalmadı. Sadece arkalarındaki zihin."),
  lines: [
    sys("> layer 50 down ... no layers left", "> katman 50 düştü ... katman kalmadı"),
    ariaOutcome(
      ["The Architect has fallen. Only the Core is left.", "Mimar düştü. Geriye sadece Çekirdek kaldı."],
      ["The Architect couldn't stop the fall. Only the Core is left.", "Mimar düşüşü durduramadı. Geriye sadece Çekirdek kaldı."],
    ),
    aria("Every byte of the world is in there. Let's take it back.", "Dünyanın bütün verisi orada. Geri alalım."),
  ],
};

/** Demo only: after layer 5, right before the demo end screen. */
export const DEMO_CLIFFHANGER_SCENE: SceneText = {
  eyebrow: draft("LAYER 5 / 50", "KATMAN 5 / 50"),
  title: draft("Something is down there", "Aşağıda bir şey var"),
  subtitle: draft("45 layers still to break.", "Kırılacak 45 katman daha var."),
  lines: [
    sys("> layer 5 down ... signal unstable", "> katman 5 düştü ... sinyal kararsız"),
    ariaOutcome(
      ["Wait. Something is moving below us.", "Dur. Altımızda bir şey kıpırdıyor."],
      ["We made it, barely. Wait... something is moving below us.", "Zar zor geçtik. Dur... altımızda bir şey kıpırdıyor."],
    ),
    aria("That's no firewall. It's... looking at me.", "Bu bir güvenlik duvarı değil. Bana... bakıyor."),
    sys("> connection lost", "> bağlantı koptu"),
  ],
};

export const SCENE_CONTINUE: L6 = draft("Continue", "Devam");
export const SCENE_SKIP_HINT: L6 = draft("Esc: skip", "Esc: atla");
export const SCENE_SPEAKER: L6 = draft("ARIA", "ARIA");

// ---- The fall after every breach (DescentOverlay) ----
// {n} = layers broken now, {next} = the next layer, {name} = its name, {depth} = Abyss depth.
export const DESCENT_TITLE_WIN: L6 = draft("LAYER {n} BROKEN", "KATMAN {n} KIRILDI");
export const DESCENT_TITLE_LOSS: L6 = draft("LAYER {n} CRACKED", "KATMAN {n} ÇATLADI");
export const DESCENT_NEXT: L6 = draft("Falling to layer {next} · {name}", "{next}. katmana iniyorsun · {name}");
export const DESCENT_CORE: L6 = draft("Falling to the Core", "Çekirdeğe iniyorsun");
export const DESCENT_ABYSS_TITLE: L6 = draft("ABYSS DEPTH {depth}", "UÇURUM DERİNLİĞİ {depth}");
export const DESCENT_ABYSS_NEXT: L6 = draft("Deeper than anyone has gone", "Kimsenin inmediği kadar derin");
/** Small ARIA line under the fall after a lost boss fight. */
export const DESCENT_LOSS_ARIA: L6 = draft("Barely made it through. We're still falling.", "Zar zor geçtik. Ama düşüyoruz.");

// ---- Chapter boss intros (BossEncounter, layers 10/20/30/40/50) ----
export const CHAPTER_BOSS_TAG: L6 = draft("CHAPTER {n} BOSS", "BÖLÜM {n} BOSSU");
/** Index = chapter number - 1. */
export const CHAPTER_BOSS_INTROS: L6[] = [
  draft("The Edge Warden guards the whole Surface Grid. Break it and we vanish.", "Kenar Bekçisi bütün Yüzey Ağını korur. Kır onu, gözden kaybolalım."),
  draft("Broker Prime owns every secret in the Deep Net. Including where we are.", "Baş Komisyoncu Derin Ağdaki her sırrın sahibi. Nerede olduğumuz dahil."),
  draft("The Blackout Engine shuts down anything it touches. Hit it first.", "Karartma Motoru dokunduğu her şeyi kapatır. Önce sen vur."),
  draft("The Shell Sentinel is the Core's last wall. It has been waiting for me.", "Kabuk Nöbetçisi Çekirdeğin son duvarı. Beni bekliyordu."),
  draft("The Architect built all fifty layers. It built me, too.", "Mimar elli katmanın hepsini yaptı. Beni de."),
];
/** Subtitle of every regular boss under the flag: "Layer 7 · Ad Exchange". */
export const BOSS_LAYER_LINE: L6 = draft("Layer {layer} · {name}", "Katman {layer} · {name}");
export const BOSS_VICTORY_TITLE: L6 = draft("LAYER BROKEN!", "KATMAN KIRILDI!");
export const BOSS_VICTORY_NEXT: L6 = draft("Next: layer {next} · {name}", "Sıradaki: katman {next} · {name}");
export const BOSS_VICTORY_NEXT_CORE: L6 = draft("Next: the Core", "Sıradaki: Çekirdek");
export const BOSS_DEFEAT_SHORT: L6 = draft("The layer still breaks, no loot box", "Katman yine kırılır, ganimet kutusu yok");
export const BOSS_DEFEAT_NOTE: L6 = draft("The layer still breaks, but there is no loot box.", "Katman yine kırılır, ama ganimet kutusu yok.");

// ---- Demo end screen under the flag ----
export const DEMO_END_LAYERS: L6 = draft(
  "Layers broken: {n} / 50. ARIA is still down there. The descent goes on in the full game:",
  "Kırılan katman: {n} / 50. ARIA hâlâ aşağıda. İniş tam sürümde sürüyor:",
);
export const DEMO_END_FIRST_FEATURE: L6 = draft(
  "45 more layers, 5 chapter bosses, the Core and the Abyss below it",
  "45 katman daha, 5 bölüm bossu, Çekirdek ve altındaki Uçurum",
);
