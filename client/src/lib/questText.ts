// v1.05 new flow: quest and teaser text, in en, tr, pt-BR, es, ru, zh-CN (L6). ARIA lines stay under ~12 words:
// the player reads them while clicking. Machine names match the shop (gameText.ts / ruText.ts / zhCnText.ts).
// Lines that name the main button use the word in BREACH_LABEL (storyText.ts): BREACH / KIR / ROMPER / ПРОБИТЬ / 突破.
// Placeholders {n}, {layer} and {time} stay in every language.
import type { L6 } from "./bossVariants";
import { ROOM_GRID_TEXT } from "./roomGridText";

export const QUEST_TEXT = {
  click: ["Hit the Core {n} times", "Çekirdeğe {n} kez vur", "Acerte o Núcleo {n} vezes", "Golpea el Núcleo {n} veces", "Ударь по Ядру {n} раз", "点击核心 {n} 次"],
  ariaClick: ["That's the Core. Hit it, I'll catch what falls out.", "İşte Çekirdek. Vur, dökülenleri ben toplarım.", "Esse é o Núcleo. Bata nele, eu pego o que cair.", "Ese es el Núcleo. Golpéalo, yo atrapo lo que caiga.", "Вот Ядро. Бей, а я соберу всё, что выпадет.", "那就是核心。尽管打，掉出来的我来接。"],
  miners: ["Build {n} Basic Data Miners", "{n} Temel Veri Madencisi kur", "Construa {n} Mineradores Básicos de Dados", "Construye {n} Mineros Básicos de Datos", "Построй базовые майнеры данных: {n}", "建造 {n} 台基础数据采集器"],
  ariaMiner: ["Let a script do the digging. Build a miner.", "Bırak kazmayı bir betik yapsın. Madenci kur.", "Deixe um script cavar por você. Construa um minerador.", "Deja que un script cave por ti. Construye un minero.", "Пусть копает скрипт. Построй майнер.", "让脚本替你挖。造一台采集器。"],
  nodes: ["Convert data into Nodes once", "Veriyi bir kez Dizin'e dönüştür", "Converta dados em Nodes uma vez", "Convierte datos en Nodos una vez", "Один раз преобразуй данные в узлы", "将数据转换为节点一次"],
  ariaNodes: ["Raw data is just noise. Convert some into Nodes.", "Ham veri sadece gürültü. Birazını Dizin'e dönüştür.", "Dado bruto é só ruído. Converta um pouco em Nodes.", "Los datos en bruto son solo ruido. Convierte algunos en Nodos.", "Сырые данные — просто шум. Преобразуй часть в узлы.", "原始数据只是噪音。转换一些成节点。"],
  clickTab: ["Build {n} miners to wake the Click upgrades", "Tıklama yükseltmelerini uyandırmak için {n} madenci kur", "Construa {n} mineradores e libere o Clique", "Construye {n} mineros para activar las mejoras de Clic", "Построй майнеры ({n}), чтобы открыть улучшения клика", "建造 {n} 台采集器以唤醒点击升级"],
  ariaClickTab: ["Your hands are a weapon. Let's sharpen them.", "Ellerin bir silah. Hadi bileyelim.", "Suas mãos são uma arma. Vamos afiá-las.", "Tus manos son un arma. Vamos a afilarlas.", "Твои руки — оружие. Давай их заточим.", "你的手就是武器。我们来把它磨利。"],
  override: ["Buy Manual Override", "Manuel Geçersiz Kılma al", "Compre Sobrescrita Manual", "Compra Anulación Manual", "Купи «Ручное управление»", "购买手动接管"],
  ariaOverride: ["Every hit counts double now. Feel that?", "Artık her vuruş iki kat. Hissettin mi?", "Agora cada golpe vale o dobro. Sentiu?", "Ahora cada golpe vale el doble. ¿Lo notas?", "Теперь каждый удар вдвое сильнее. Чувствуешь?", "现在每一击都翻倍了。感觉到了吗？"],
  botnet: ["Build a Botnet Cluster", "Bir Botnet Kümesi kur", "Construa um Cluster de Botnet", "Construye un Clúster de Botnet", "Построй кластер ботнета", "建造一个僵尸网络集群"],
  ariaBotnet: ["More machines, more data. Grow the base.", "Daha çok makine, daha çok veri. Üssü büyüt.", "Mais máquinas, mais dados. Aumente a base.", "Más máquinas, más datos. Haz crecer la base.", "Больше машин — больше данных. Расширяй базу.", "机器越多，数据越多。扩建基地。"],
  mining: ["Reach {n} data/s to open Mining", "Madenciliği açmak için {n} veri/sn'ye ulaş", "Chegue a {n} dados/s para abrir a Mineração", "Alcanza {n} datos/s para abrir la Minería", "Набери {n} данных/с, чтобы открыть майнинг", "达到 {n} 数据/秒以开启挖矿"],
  ariaMining: ["This layer only opens for crypto. Time to mine.", "Bu katman sadece kriptoyla açılır. Kazma vakti.", "Esta camada só abre com cripto. Hora de minerar.", "Esta capa solo se abre con cripto. Hora de minar.", "Этот слой открывается только криптой. Пора майнить.", "这一层只认加密币。该挖矿了。"],
  rig: ["Build a Mining Rig", "Bir Madencilik Düzeni kur", "Construa uma Rig de Mineração", "Construye un Rig de Minería", "Построй майнинг-установку", "建造一台挖矿设备"],
  ariaRig: ["One rig. Watch the layer bar start to fill.", "Bir düzen kuruldu. Katman çubuğunun dolmasını izle.", "Uma rig. Veja a barra da camada começar a encher.", "Un rig. Mira cómo empieza a llenarse la barra de la capa.", "Одна установка. Смотри, как заполняется шкала слоя.", "一台设备。看，层进度条开始涨了。"],
  rigs: ["Own {n} Mining Rigs", "{n} Madencilik Düzenin olsun", "Tenha {n} Rigs de Mineração", "Ten {n} Rigs de Minería", "Собери майнинг-установки: {n}", "拥有 {n} 台挖矿设备"],
  ariaRigs: ["Faster. The firewall is starting to notice us.", "Daha hızlı. Güvenlik duvarı bizi fark etmeye başladı.", "Mais rápido. O firewall está começando a nos notar.", "Más rápido. El firewall empieza a notarnos.", "Быстрее. Файрвол начинает нас замечать.", "再快点。防火墙开始注意到我们了。"],
  fillLayer: ["Fill the layer with crypto", "Katmanı kriptoyla doldur", "Encha a camada com cripto", "Llena la capa de cripto", "Заполни слой криптой", "用加密币填满这一层"],
  ariaFill: ["Almost through. Fill it, then hit BREACH.", "Az kaldı. Doldur, sonra KIR'a bas.", "Quase lá. Encha e aperte ROMPER.", "Casi lo tienes. Llénala y pulsa ROMPER.", "Почти прошли. Заполни и жми «ПРОБИТЬ».", "快穿过去了。填满，然后点「突破」。"],
  ariaLayer2: ["Feel that? Your prestige carries over. This layer breaks faster.", "Hissettin mi? Prestijin seninle geldi. Bu katman daha hızlı kırılır.", "Sentiu? Seu prestígio veio junto. Esta camada cai mais rápido.", "¿Lo notas? Tu prestigio viene contigo. Esta capa cae más rápido.", "Чувствуешь? Престиж остался с тобой. Этот слой падёт быстрее.", "感觉到了吗？你的威望留下来了。这一层会破得更快。"],
  ariaLayer: ["Another layer. Fill it, then hit BREACH.", "Bir katman daha. Doldur, sonra KIR'a bas.", "Mais uma camada. Encha e aperte ROMPER.", "Otra capa. Llénala y pulsa ROMPER.", "Ещё один слой. Заполни и жми «ПРОБИТЬ».", "又一层。填满，然后点「突破」。"],
  sideBuild: ["Own {n} data machines", "{n} veri makinen olsun", "Tenha {n} máquinas de dados", "Ten {n} máquinas de datos", "Собери машины данных: {n}", "拥有 {n} 台数据机器"],
  sideMine: ["Own {n} mining rigs", "{n} madencilik düzenin olsun", "Tenha {n} rigs de mineração", "Ten {n} rigs de minería", "Собери майнинг-установки: {n}", "拥有 {n} 台挖矿设备"],
  ariaLayer2Timed: ["Layer 1 took {time}. Your prestige carries over. Watch this one fall.", "1. katman {time} sürdü. Prestijin seninle geldi. Bu katmanın düşüşünü izle.", "A camada 1 levou {time}. Seu prestígio veio junto. Veja esta cair.", "La capa 1 tardó {time}. Tu prestigio viene contigo. Mira cómo cae esta.", "Слой 1 занял {time}. Престиж остался с тобой. Смотри, как падёт этот.", "第 1 层用了 {time}。你的威望留下来了。看这一层怎么倒。"],
  sideSignal: ["Reach ARIA's cache: fill half the layer", "ARIA'nın deposuna ulaş: katmanın yarısını doldur", "Alcance o cache da ARIA: encha metade da camada", "Llega al caché de ARIA: llena la mitad de la capa", "Доберись до тайника ARIA: заполни слой наполовину", "抵达 ARIA 的缓存：填满半层"],
  sideHalfway: ["Fill half the layer", "Katmanın yarısını doldur", "Encha metade da camada", "Llena la mitad de la capa", "Заполни слой наполовину", "填满半层"],
  // Panel labels.
  // Depth 50/50 before the finale: point at the finale button instead of "fill another layer".
  ariaCore: ["We're at the Core. This is what we came down for. Breach it when you're ready.", "Çekirdeğe vardık. Bunun için indik. Hazır olunca sız.", "Chegamos ao Núcleo. Foi por isso que descemos. Invada quando estiver pronto.", "Llegamos al Núcleo. Para esto bajamos. Rómpelo cuando estés listo.", "Мы у Ядра. Ради этого мы спускались. Взламывай, когда будешь готов.", "我们到核心了。我们就是为此而下来的。准备好就突破它。"],
  coreGoal: ["Press BREACH THE CORE (left panel)", "ÇEKİRDEĞE SIZ'a bas (sol panel)", "Aperte INVADIR O NÚCLEO (painel esquerdo)", "Pulsa ROMPER EL NÚCLEO (panel izquierdo)", "Нажми «ВЗЛОМАТЬ ЯДРО» (левая панель)", "点击「突破核心」（左侧面板）"],
  layerReady: ["Layer open. BREACH!", "Katman açık. KIR!", "Camada aberta. ROMPER!", "Capa abierta. ¡ROMPER!", "Слой открыт. ПРОБИТЬ!", "层已打开。突破！"],
  ariaReady: ["It's open. Hit BREACH and we go deeper.", "Açıldı. KIR'a bas, daha derine inelim.", "Abriu. Aperte ROMPER e vamos mais fundo.", "Está abierta. Pulsa ROMPER y bajamos más.", "Открыто. Жми «ПРОБИТЬ» — и вглубь.", "开了。点「突破」，我们往下走。"],
  sideTitle: ["Side goals", "Yan hedefler", "Metas extras", "Objetivos extra", "Доп. цели", "支线目标"],
  reward: ["Reward", "Ödül", "Recompensa", "Recompensa", "Награда", "奖励"],
} satisfies Record<string, L6>;

// One teaser for the next unlock, keyed by the ascension it unlocks at (0 = any other).
// {layer} = the layer whose breach opens it.
export const TEASER_TEXT: Record<number, L6> = {
  0: ["Layer {layer}: ???", "Katman {layer}: ???", "Camada {layer}: ???", "Capa {layer}: ???", "Слой {layer}: ???", "第 {layer} 层：???"],
  1: ["Layer {layer}: ??? Something is waiting behind it.", "Katman {layer}: ??? Ardında bir şey bekliyor.", "Camada {layer}: ??? Algo espera do outro lado.", "Capa {layer}: ??? Algo espera detrás.", "Слой {layer}: ??? За ним что-то ждёт.", "第 {layer} 层：??? 后面有东西在等着。"],
  2: ROOM_GRID_TEXT.teaser,
  3: ["Layer {layer}: ??? The network shifts every run.", "Katman {layer}: ??? Ağ her turda değişiyor.", "Camada {layer}: ??? A rede muda a cada rodada.", "Capa {layer}: ??? La red cambia en cada partida.", "Слой {layer}: ??? Сеть меняется каждый забег.", "第 {layer} 层：??? 网络每一轮都会变化。"],
  4: ["Layer {layer}: ??? Your machines could think for themselves.", "Katman {layer}: ??? Makinelerin kendi kendine düşünebilir.", "Camada {layer}: ??? Suas máquinas poderiam pensar sozinhas.", "Capa {layer}: ??? Tus máquinas podrían pensar por sí mismas.", "Слой {layer}: ??? Твои машины могли бы думать сами.", "第 {layer} 层：??? 你的机器也许能自己思考。"],
  5: ["Layer {layer}: ??? Something old is buried here.", "Katman {layer}: ??? Burada eski bir şey gömülü.", "Camada {layer}: ??? Algo antigo está enterrado aqui.", "Capa {layer}: ??? Aquí hay algo antiguo enterrado.", "Слой {layer}: ??? Здесь погребено что-то древнее.", "第 {layer} 层：??? 这里埋着某种古老的东西。"],
  8: ["Layer {layer}: ??? A test only the stubborn pass.", "Katman {layer}: ??? Sadece inatçıların geçtiği bir sınav.", "Camada {layer}: ??? Um teste que só os teimosos passam.", "Capa {layer}: ??? Una prueba que solo superan los tercos.", "Слой {layer}: ??? Испытание только для упрямых.", "第 {layer} 层：??? 只有固执的人才能通过的考验。"],
  10: ["Layer {layer}: ??? A guardian, and a market in the dark.", "Katman {layer}: ??? Bir bekçi ve karanlıkta bir pazar.", "Camada {layer}: ??? Um guardião, e um mercado no escuro.", "Capa {layer}: ??? Un guardián, y un mercado en la oscuridad.", "Слой {layer}: ??? Страж и рынок во тьме.", "第 {layer} 层：??? 一名守卫，和一个黑暗中的市场。"],
};
