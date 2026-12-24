// v1.05 new flow: player-facing names for the descent into the Core (chapters, layers, chapter bosses).
// Kept out of i18n.tsx so the story pieces don't all edit one big file. Every string is an L6 tuple:
// en, tr, pt-BR, es, ru, zh-CN.
//
// DRAFT TEXT: names are placeholders until the text pass. `draft(en, tr)` copies English into the other
// four languages; the text pass replaces each draft() with a full L6 tuple. Search "draft(" to find them.
import type { L6 } from "./bossVariants";

export const draft = (en: string, tr: string): L6 => [en, tr, en, en, en, en];

export type ChapterText = {
  name: L6;
  /** One line under the chapter name (chapter intro, depth meter tooltip). */
  tagline: L6;
  /** Name the boss that ends the chapter is announced with. Fights stay as they are for now. */
  bossName: L6;
  /** Ten layer names, in order (layer 1 of the chapter first). */
  layers: L6[];
};

export const CHAPTER_TEXT: ChapterText[] = [
  {
    name: draft("Surface Grid", "Yüzey Ağı"),
    tagline: draft("The city's network. Loud, open, careless.", "Şehrin ağı. Gürültülü, açık, dikkatsiz."),
    bossName: draft("Edge Warden", "Kenar Bekçisi"),
    layers: [
      draft("Open Port", "Açık Port"),
      draft("Guest Network", "Misafir Ağı"),
      draft("Public Relay", "Genel Röle"),
      draft("Cache Ring", "Önbellek Halkası"),
      draft("Proxy Wall", "Vekil Duvarı"),
      draft("Mail Gate", "Posta Kapısı"),
      draft("Ad Exchange", "Reklam Borsası"),
      draft("Sensor Mesh", "Sensör Ağı"),
      draft("City Backbone", "Şehir Omurgası"),
      draft("Edge Firewall", "Kenar Güvenlik Duvarı"),
    ],
  },
  {
    name: draft("Deep Net", "Derin Ağ"),
    tagline: draft("Below the lights. Nobody here wants to be found.", "Işıkların altı. Burada kimse bulunmak istemiyor."),
    bossName: draft("Broker Prime", "Baş Komisyoncu"),
    layers: [
      draft("Dark Index", "Karanlık Dizin"),
      draft("Ghost Forums", "Hayalet Forumlar"),
      draft("Broker Vault", "Komisyoncu Kasası"),
      draft("Mirror Farm", "Ayna Çiftliği"),
      draft("Silent Mesh", "Sessiz Ağ"),
      draft("Bot Hive", "Bot Kovanı"),
      draft("Black Ledger", "Kara Defter"),
      draft("Signal Tunnels", "Sinyal Tünelleri"),
      draft("Echo Chamber", "Yankı Odası"),
      draft("Deep Gate", "Derin Kapı"),
    ],
  },
  {
    name: draft("Black Servers", "Kara Sunucular"),
    tagline: draft("Machines the world forgot. They did not forget the world.", "Dünyanın unuttuğu makineler. Onlar dünyayı unutmadı."),
    bossName: draft("Blackout Engine", "Karartma Motoru"),
    layers: [
      draft("Cold Storage", "Soğuk Depo"),
      draft("Server Graveyard", "Sunucu Mezarlığı"),
      draft("Heat Sink", "Isı Kuyusu"),
      draft("Rack Maze", "Raf Labirenti"),
      draft("Shadow Cluster", "Gölge Küme"),
      draft("Backup Crypt", "Yedek Mahzeni"),
      draft("Kill Switch", "Kapatma Anahtarı"),
      draft("Overflow Pit", "Taşma Çukuru"),
      draft("Iron Vault", "Demir Kasa"),
      draft("Blackout Core", "Karartma Çekirdeği"),
    ],
  },
  {
    name: draft("Core Shell", "Çekirdek Kabuğu"),
    tagline: draft("The Core can feel you now.", "Çekirdek artık seni hissediyor."),
    bossName: draft("Shell Sentinel", "Kabuk Nöbetçisi"),
    layers: [
      draft("Outer Shell", "Dış Kabuk"),
      draft("Logic Lattice", "Mantık Örgüsü"),
      draft("Memory Reef", "Hafıza Resifi"),
      draft("Root Spire", "Kök Kulesi"),
      draft("Neural Plating", "Sinir Zırhı"),
      draft("Watcher Ring", "Gözcü Halkası"),
      draft("Quantum Skin", "Kuantum Deri"),
      draft("Sentinel Hall", "Nöbetçi Salonu"),
      draft("Inner Shell", "İç Kabuk"),
      draft("Shell Breach", "Kabuk Yarığı"),
    ],
  },
  {
    name: draft("The Core", "Çekirdek"),
    tagline: draft("Every byte of the world, locked in one mind.", "Dünyanın bütün verisi, tek bir zihne kilitli."),
    bossName: draft("The Architect", "Mimar"),
    layers: [
      draft("Core Wake", "Çekirdek Uyanışı"),
      draft("Thought Stream", "Düşünce Akışı"),
      draft("Heart Cache", "Kalp Önbelleği"),
      draft("Mirror Self", "Ayna Benlik"),
      draft("Will Engine", "İrade Motoru"),
      draft("Signal Source", "Sinyal Kaynağı"),
      draft("Prime Directive", "Ana Direktif"),
      draft("Origin Code", "Köken Kodu"),
      draft("Last Lock", "Son Kilit"),
      draft("Architect's Gate", "Mimarın Kapısı"),
    ],
  },
];

// After layer 50: the fight with the Core itself (the existing finale), then the Abyss (Endless mode).
export const CORE_TARGET_NAME: L6 = draft("The Core", "Çekirdek");
export const ABYSS_NAME: L6 = draft("The Abyss", "Uçurum");

// Main action. "Ascension" stays in stats, achievements and on Steam; the button and its window say BREACH.
// Working choice from the player review (3-oyuncu-gozu.md), not yet confirmed by Behnan: change it here only.
export const BREACH_LABEL: L6 = draft("BREACH", "KIR");
// {depth} = layers broken so far (Abyss depth in Endless), {total} = 50 (∞ in Endless).
export const DEPTH_LABEL: L6 = draft("Depth {depth} / {total}", "Derinlik {depth} / {total}");
