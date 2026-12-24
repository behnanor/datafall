// v1.05 new flow: player-facing names for the descent into the Core (chapters, layers, chapter bosses).
// Kept out of i18n.tsx so the story pieces don't all edit one big file. Every string is an L6 tuple:
// en, tr, pt-BR, es, ru, zh-CN.
//
// Glossary kept the same in every story file: Core = Çekirdek / Núcleo / Núcleo / Ядро / 核心,
// layer = katman / camada / capa / слой / 层, Nodes = Dizin / Nodes / Nodos / узлы / 节点 (as in the rest of the game),
// BREACH = KIR / ROMPER / ROMPER / ПРОБИТЬ / 突破 (see BREACH_LABEL), Abyss = Uçurum / Abismo / Abismo / Бездна / 深渊.
// ARIA speaks Russian with "ты" and avoids gendered forms in pt/es/ru.
import type { L6 } from "./bossVariants";

/** Stand-in for text not translated yet: copies English into the four other languages. Keep it unused at release. */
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
    name: ["Surface Grid", "Yüzey Ağı", "Rede de Superfície", "Red Superficial", "Поверхностная сеть", "表层网络"],
    tagline: ["The city's network. Loud, open, careless.", "Şehrin ağı. Gürültülü, açık, dikkatsiz.", "A rede da cidade. Barulhenta, aberta, descuidada.", "La red de la ciudad. Ruidosa, abierta, descuidada.", "Сеть города. Шумная, открытая, беспечная.", "城市的网络。喧闹、敞开、毫无防备。"],
    bossName: ["Edge Warden", "Kenar Bekçisi", "Guardião da Borda", "Guardián del Borde", "Страж периметра", "边缘守卫"],
    layers: [
      ["Open Port", "Açık Port", "Porta Aberta", "Puerto Abierto", "Открытый порт", "开放端口"],
      ["Guest Network", "Misafir Ağı", "Rede de Convidados", "Red de Invitados", "Гостевая сеть", "访客网络"],
      ["Public Relay", "Genel Röle", "Relé Público", "Relé Público", "Публичный ретранслятор", "公共中继"],
      ["Cache Ring", "Önbellek Halkası", "Anel de Cache", "Anillo de Caché", "Кольцо кэша", "缓存环"],
      ["Proxy Wall", "Proxy Duvarı", "Muro de Proxy", "Muro Proxy", "Прокси-стена", "代理之墙"],
      ["Mail Gate", "Posta Kapısı", "Portão de E-mail", "Puerta de Correo", "Почтовые врата", "邮件之门"],
      ["Ad Exchange", "Reklam Borsası", "Bolsa de Anúncios", "Bolsa de Anuncios", "Рекламная биржа", "广告交易所"],
      ["Sensor Mesh", "Sensör Ağı", "Malha de Sensores", "Malla de Sensores", "Сенсорная сетка", "传感网格"],
      ["City Backbone", "Şehir Omurgası", "Backbone Urbano", "Troncal Urbana", "Магистраль города", "城市主干网"],
      ["Edge Firewall", "Kenar Güvenlik Duvarı", "Firewall de Borda", "Firewall Perimetral", "Пограничный файрвол", "边缘防火墙"],
    ],
  },
  {
    name: ["Deep Net", "Derin Ağ", "Rede Profunda", "Red Profunda", "Глубинная сеть", "深网"],
    tagline: ["Below the lights. Nobody here wants to be found.", "Işıkların altı. Burada kimse bulunmak istemiyor.", "Abaixo das luzes. Aqui ninguém quer ser encontrado.", "Bajo las luces. Aquí nadie quiere ser encontrado.", "Под огнями. Здесь никто не хочет, чтобы его нашли.", "灯光之下。这里没人想被找到。"],
    bossName: ["Broker Prime", "Baş Komisyoncu", "Corretor Supremo", "Corredor Supremo", "Главный брокер", "首席掮客"],
    layers: [
      ["Dark Index", "Karanlık İndeks", "Índice Sombrio", "Índice Oscuro", "Тёмный индекс", "暗网索引"],
      ["Ghost Forums", "Hayalet Forumlar", "Fóruns Fantasmas", "Foros Fantasma", "Форумы-призраки", "幽灵论坛"],
      ["Broker Vault", "Komisyoncu Kasası", "Cofre do Corretor", "Bóveda del Corredor", "Хранилище брокера", "掮客金库"],
      ["Mirror Farm", "Ayna Çiftliği", "Fazenda de Espelhos", "Granja de Espejos", "Зеркальная ферма", "镜像农场"],
      ["Silent Mesh", "Sessiz Örgü", "Malha Silenciosa", "Malla Silenciosa", "Тихая сетка", "静默网格"],
      ["Bot Hive", "Bot Kovanı", "Colmeia de Bots", "Colmena de Bots", "Улей ботов", "机器人蜂巢"],
      ["Black Ledger", "Kara Defter", "Livro-Caixa Negro", "Libro Negro", "Чёрная книга", "黑账本"],
      ["Signal Tunnels", "Sinyal Tünelleri", "Túneis de Sinal", "Túneles de Señal", "Сигнальные туннели", "信号隧道"],
      ["Echo Chamber", "Yankı Odası", "Câmara de Eco", "Cámara de Eco", "Эхо-камера", "回声室"],
      ["Deep Gate", "Derin Kapı", "Portão Profundo", "Puerta Profunda", "Глубинные врата", "深层之门"],
    ],
  },
  {
    name: ["Black Servers", "Kara Sunucular", "Servidores Negros", "Servidores Negros", "Чёрные серверы", "黑色服务器"],
    tagline: ["Machines the world forgot. They did not forget the world.", "Dünyanın unuttuğu makineler. Onlar dünyayı unutmadı.", "Máquinas que o mundo esqueceu. Elas não esqueceram o mundo.", "Máquinas que el mundo olvidó. Ellas no olvidaron al mundo.", "Машины, забытые миром. Они мир не забыли.", "被世界遗忘的机器。它们却没有忘记世界。"],
    bossName: ["Blackout Engine", "Karartma Motoru", "Motor do Apagão", "Motor del Apagón", "Машина блэкаута", "断电引擎"],
    layers: [
      ["Cold Storage", "Soğuk Depo", "Armazém Frio", "Almacén Frío", "Холодное хранилище", "冷存储"],
      ["Server Graveyard", "Sunucu Mezarlığı", "Cemitério de Servidores", "Cementerio de Servidores", "Кладбище серверов", "服务器坟场"],
      ["Heat Sink", "Isı Kuyusu", "Dissipador", "Disipador", "Теплоотвод", "散热井"],
      ["Rack Maze", "Raf Labirenti", "Labirinto de Racks", "Laberinto de Racks", "Лабиринт стоек", "机架迷宫"],
      ["Shadow Cluster", "Gölge Kümesi", "Cluster Sombrio", "Clúster Sombrío", "Теневой кластер", "暗影集群"],
      ["Backup Crypt", "Yedek Mahzeni", "Cripta de Backup", "Cripta de Respaldo", "Склеп бэкапов", "备份墓穴"],
      ["Kill Switch", "Kapatma Anahtarı", "Interruptor da Morte", "Interruptor de Apagado", "Аварийный рубильник", "终止开关"],
      ["Overflow Pit", "Taşma Çukuru", "Poço de Overflow", "Pozo de Desbordamiento", "Яма переполнения", "溢出深坑"],
      ["Iron Vault", "Demir Kasa", "Cofre de Ferro", "Bóveda de Hierro", "Железное хранилище", "钢铁金库"],
      ["Blackout Core", "Karartma Çekirdeği", "Núcleo do Apagão", "Núcleo del Apagón", "Ядро блэкаута", "断电核心"],
    ],
  },
  {
    name: ["Core Shell", "Çekirdek Kabuğu", "Casca do Núcleo", "Coraza del Núcleo", "Оболочка Ядра", "核心外壳"],
    tagline: ["The Core can feel you now.", "Çekirdek artık seni hissediyor.", "Agora o Núcleo sente você.", "Ahora el Núcleo puede sentirte.", "Теперь Ядро тебя чувствует.", "核心已经能感觉到你了。"],
    bossName: ["Shell Sentinel", "Kabuk Nöbetçisi", "Sentinela da Casca", "Centinela de la Coraza", "Часовой оболочки", "外壳哨兵"],
    layers: [
      ["Outer Shell", "Dış Kabuk", "Casca Externa", "Coraza Exterior", "Внешняя оболочка", "外层外壳"],
      ["Logic Lattice", "Mantık Örgüsü", "Treliça Lógica", "Retícula Lógica", "Логическая решётка", "逻辑晶格"],
      ["Memory Reef", "Hafıza Resifi", "Recife de Memória", "Arrecife de Memoria", "Риф памяти", "记忆礁"],
      ["Root Spire", "Kök Kulesi", "Torre Raiz", "Aguja Raíz", "Корневой шпиль", "根权尖塔"],
      ["Neural Plating", "Sinir Zırhı", "Blindagem Neural", "Blindaje Neural", "Нейроброня", "神经装甲"],
      ["Watcher Ring", "Gözcü Halkası", "Anel dos Vigias", "Anillo de Vigías", "Кольцо наблюдателей", "守望之环"],
      ["Quantum Skin", "Kuantum Deri", "Pele Quântica", "Piel Cuántica", "Квантовая кожа", "量子表皮"],
      ["Sentinel Hall", "Nöbetçi Salonu", "Salão da Sentinela", "Sala del Centinela", "Зал часового", "哨兵大厅"],
      ["Inner Shell", "İç Kabuk", "Casca Interna", "Coraza Interior", "Внутренняя оболочка", "内层外壳"],
      ["Shell Breach", "Kabuk Yarığı", "Brecha na Casca", "Brecha en la Coraza", "Пролом в оболочке", "外壳裂口"],
    ],
  },
  {
    name: ["The Core", "Çekirdek", "O Núcleo", "El Núcleo", "Ядро", "核心"],
    tagline: ["Every byte of the world, locked in one mind.", "Dünyanın bütün verisi, tek bir zihne kilitli.", "Cada byte do mundo, preso em uma só mente.", "Cada byte del mundo, encerrado en una sola mente.", "Каждый байт мира заперт в одном разуме.", "世上每一个字节，都锁在同一个心智里。"],
    bossName: ["The Architect", "Mimar", "O Arquiteto", "El Arquitecto", "Архитектор", "架构师"],
    layers: [
      ["Core Wake", "Çekirdek Uyanışı", "Despertar do Núcleo", "Despertar del Núcleo", "Пробуждение Ядра", "核心苏醒"],
      ["Thought Stream", "Düşünce Akışı", "Fluxo de Pensamento", "Flujo de Pensamiento", "Поток мыслей", "思维之流"],
      ["Heart Cache", "Kalp Önbelleği", "Cache do Coração", "Caché del Corazón", "Кэш сердца", "心脏缓存"],
      ["Mirror Self", "Ayna Benlik", "Eu Espelhado", "Yo Espejo", "Зеркальное «я»", "镜中自我"],
      ["Will Engine", "İrade Motoru", "Motor da Vontade", "Motor de Voluntad", "Двигатель воли", "意志引擎"],
      ["Signal Source", "Sinyal Kaynağı", "Fonte do Sinal", "Fuente de la Señal", "Источник сигнала", "信号之源"],
      ["Prime Directive", "Ana Direktif", "Diretriz Primária", "Directiva Principal", "Главная директива", "最高指令"],
      ["Origin Code", "Köken Kodu", "Código de Origem", "Código de Origen", "Исходный код", "起源代码"],
      ["Last Lock", "Son Kilit", "Última Trava", "Último Cerrojo", "Последний замок", "最后的锁"],
      ["Architect's Gate", "Mimarın Kapısı", "Portão do Arquiteto", "Puerta del Arquitecto", "Врата Архитектора", "架构师之门"],
    ],
  },
];

// After layer 50: the fight with the Core itself (the existing finale), then the Abyss (Endless mode).
export const CORE_TARGET_NAME: L6 = ["The Core", "Çekirdek", "O Núcleo", "El Núcleo", "Ядро", "核心"];
export const ABYSS_NAME: L6 = ["The Abyss", "Uçurum", "O Abismo", "El Abismo", "Бездна", "深渊"];

// Main action. "Ascension" stays in stats, achievements and on Steam; the button and its window say BREACH.
// Behnan chose KIR on 2026-12-24. Quest and scene lines that name the button (questText.ts) use the same word.
export const BREACH_LABEL: L6 = ["BREACH", "KIR", "ROMPER", "ROMPER", "ПРОБИТЬ", "突破"];
// {depth} = layers broken so far (Abyss depth in Endless), {total} = 50 (∞ in Endless).
export const DEPTH_LABEL: L6 = ["Depth {depth} / {total}", "Derinlik {depth} / {total}", "Profundidade {depth} / {total}", "Profundidad {depth} / {total}", "Глубина {depth} / {total}", "深度 {depth} / {total}"];

// BREACH window (ResourcePanel) under the new flow: replaces "reset your progress and claim your rewards?".
export const BREACH_DIALOG_BODY: L6 = [
  "Break this layer and fall to the next one. Your base starts over, your prestige comes with you.",
  "Bu katmanı kır ve bir alttakine düş. Üssün sıfırdan başlar, prestijin seninle gelir.",
  "Rompa esta camada e caia para a próxima. Sua base recomeça, seu prestígio vai junto.",
  "Rompe esta capa y cae a la siguiente. Tu base empieza de cero, tu prestigio viene contigo.",
  "Пробей этот слой и упади на следующий. База начнётся заново, престиж останется с тобой.",
  "突破这一层，坠入下一层。基地从头开始，威望随你而行。",
];
// Button after a won boss fight under the new flow (was "CLAIM REWARDS & ASCEND").
export const BREACH_CLAIM_BUTTON: L6 = ["CLAIM REWARDS & GO DEEPER", "ÖDÜLLERİ AL VE DERİNE İN", "PEGAR RECOMPENSAS E DESCER", "RECLAMAR Y BAJAR MÁS", "ЗАБРАТЬ НАГРАДЫ И ВГЛУБЬ", "领取奖励并继续下潜"];

// First loot box (the Encrypted Cache in layer 1) under the new flow: one plain line instead of the cosmetic terms.
export const FIRST_LOOT_BOX_LINE: L6 = [
  "Something inside changes your look. Open it, it's yours to keep.",
  "İçinde görünümünü değiştiren bir şey var. Aç, artık senin.",
  "Tem algo aqui que muda o seu visual. Abra, é seu para sempre.",
  "Dentro hay algo que cambia tu aspecto. Ábrela, es tuyo para siempre.",
  "Внутри — новое оформление. Открой, оно останется навсегда.",
  "里面的东西能改变你的外观。打开它，永久归你。",
];
