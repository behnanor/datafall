// v1.05 new flow: quest and teaser text. DRAFT: English + Turkish, the other languages copy English until the
// text pass (see draft() in storyText.ts). ARIA lines stay under ~12 words: the player reads them while clicking.
import type { L6 } from "./bossVariants";
import { draft } from "./storyText";

export const QUEST_TEXT = {
  click: draft("Hit the Core {n} times", "Çekirdeğe {n} kez vur"),
  ariaClick: draft("There. The Core. Hit it, I'll catch what falls.", "İşte Çekirdek. Vur ona, düşeni ben toplarım."),
  miners: draft("Build {n} Basic Data Miners", "{n} Basit Veri Madencisi kur"),
  ariaMiner: draft("Let a script dig for you. Build a miner.", "Bırak bir betik senin yerine kazsın. Madenci kur."),
  nodes: draft("Convert data into Nodes once", "Bir kez veriyi Node'a çevir"),
  ariaNodes: draft("Data alone is noise. Convert some into Nodes.", "Tek başına veri gürültüdür. Birazını Node'a çevir."),
  clickTab: draft("Build {n} miners to wake the Click upgrades", "Tıklama yükseltmelerini uyandırmak için {n} madenci kur"),
  ariaClickTab: draft("Your hands are a weapon. Let's sharpen them.", "Ellerin bir silah. Hadi bileyelim."),
  override: draft("Buy Manual Override", "Manuel Kontrol al"),
  ariaOverride: draft("Every hit counts double now. Feel that?", "Artık her vuruş daha güçlü. Hissettin mi?"),
  botnet: draft("Build a Botnet Cluster", "Bir Botnet Kümesi kur"),
  ariaBotnet: draft("More machines, more data. Grow the base.", "Daha çok makine, daha çok veri. Üssü büyüt."),
  mining: draft("Reach {n} data/s to open Mining", "Madenciliği açmak için {n} veri/sn'ye ulaş"),
  ariaMining: draft("The layer only opens to crypto. Time to mine.", "Katman sadece kriptoyla açılır. Kazma zamanı."),
  rig: draft("Build a Mining Rig", "Bir Madencilik Teçhizatı kur"),
  ariaRig: draft("One rig. Watch the layer bar start to fill.", "Bir teçhizat. Katman çubuğunun dolmasını izle."),
  rigs: draft("Own {n} Mining Rigs", "{n} Madencilik Teçhizatın olsun"),
  ariaRigs: draft("Faster. The firewall is noticing us.", "Daha hızlı. Güvenlik duvarı bizi fark ediyor."),
  fillLayer: draft("Fill the layer with crypto", "Katmanı kriptoyla doldur"),
  ariaFill: draft("Almost through. Fill it, then BREACH.", "Az kaldı. Doldur, sonra KIR."),
  ariaLayer2: draft("Feel that? Your prestige carries over. This layer breaks faster.", "Hissettin mi? Prestijin seninle geldi. Bu katman daha hızlı kırılır."),
  ariaLayer2Timed: draft("Layer 1 took {time}. Your prestige carries over. Watch this one fall.", "1. katman {time} sürdü. Prestijin seninle geldi. Şimdi bunun düşüşünü izle."),
  ariaLayer: draft("Another layer. Fill it, then BREACH.", "Bir katman daha. Doldur, sonra KIR."),
  sideBuild: draft("Own {n} data machines", "{n} veri makinen olsun"),
  sideMine: draft("Own {n} mining rigs", "{n} madencilik teçhizatın olsun"),
  sideHalfway: draft("Fill half the layer", "Katmanın yarısını doldur"),
  sideSignal: draft("Reach ARIA's cache: fill half the layer", "ARIA'nın deposuna ulaş: katmanın yarısını doldur"),
  // Panel labels.
  layerReady: draft("Layer open. BREACH!", "Katman açık. KIR!"),
  ariaReady: draft("It's open. Hit BREACH and we go deeper.", "Açıldı. KIR'a bas, daha derine iniyoruz."),
  sideTitle: draft("Side goals", "Yan hedefler"),
  reward: draft("Reward", "Ödül"),
} satisfies Record<string, L6>;

// One teaser for the next unlock, keyed by the ascension it unlocks at (0 = any other).
// {layer} = the layer whose breach opens it.
export const TEASER_TEXT: Record<number, L6> = {
  0: draft("Layer {layer}: ???", "Katman {layer}: ???"),
  1: draft("Behind layer {layer}: ??? Something is waiting.", "Katman {layer}'in ardında: ??? Bir şey bekliyor."),
  3: draft("Layer {layer}: ??? The network shifts every run.", "Katman {layer}: ??? Ağ her turda değişiyor."),
  4: draft("Layer {layer}: ??? Your machines could think for themselves.", "Katman {layer}: ??? Makinelerin kendi kendine düşünebilir."),
  5: draft("Layer {layer}: ??? Something old is buried here.", "Katman {layer}: ??? Burada eski bir şey gömülü."),
  8: draft("Layer {layer}: ??? A test only the stubborn pass.", "Katman {layer}: ??? Sadece inatçıların geçtiği bir sınav."),
  10: draft("Layer {layer}: ??? A guardian, and a market in the dark.", "Katman {layer}: ??? Bir bekçi ve karanlıkta bir pazar."),
};
