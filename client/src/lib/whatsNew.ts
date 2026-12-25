import type { L6 } from "@/lib/bossVariants";

// In-game "What's new" notes, newest version first.
//
// HOW TO EDIT: one entry = one bullet on the screen. Add or delete entries freely; the screen
// lays itself out from this list. `area` only picks the icon colour. Keep each line to one short
// sentence about what the player notices. The order is: en, tr, pt-BR, es, ru, zh-CN.
//
// The screen shows once to returning players when WHATS_NEW_VERSION (useGame.ts) is newer than
// the version saved in their file, and anyone can reopen it from Settings.

export type WhatsNewArea = "fix" | "boss" | "ui" | "content" | "perf";
export type WhatsNewEntry = { id: string; area: WhatsNewArea; text: L6 };
export type WhatsNewRelease = { version: string; title: L6; entries: WhatsNewEntry[] };

export const WHATS_NEW_RELEASES: WhatsNewRelease[] = [
  {
    version: "1.05",
    title: ["Into the Core", "Çekirdeğe İniş", "Rumo ao Núcleo", "Hacia el Núcleo", "Спуск к Ядру", "坠向核心"],
    entries: [
      { id: "descent-story", area: "content", text: [
        "A story at last: ARIA guides you down 50 layers to the Core, in 5 chapters with short scenes. Every ascension now breaks a layer.",
        "Sonunda bir hikâye: ARIA seni 5 bölümde, kısa sahnelerle 50 katman aşağıya, Çekirdeğe indiriyor. Her yükseliş artık bir katman kırıyor.",
        "Enfim uma história: a ARIA guia você por 50 camadas até o Núcleo, em 5 capítulos com cenas curtas. Cada ascensão agora rompe uma camada.",
        "Por fin una historia: ARIA te guía 50 capas abajo hasta el Núcleo, en 5 capítulos con escenas cortas. Cada ascensión ahora rompe una capa.",
        "Наконец-то сюжет: ARIA ведёт вас на 50 слоёв вниз к Ядру, 5 глав с короткими сценами. Каждое вознесение теперь пробивает слой.",
        "终于有剧情了：ARIA 带你下潜 50 层直达核心，共 5 章，配有简短场景。现在每次飞升都会突破一层。",
      ] },
      { id: "new-opening", area: "content", text: [
        "New opening and quests replace the old tutorial: one clear goal at a time, each with a reward. Have an older save? Start the new story from zero (your old save is kept and Settings > Story brings it back) or continue it.",
        "Eski eğitimin yerine yeni açılış ve görevler: her seferinde tek, net, ödüllü bir hedef. Eski bir kaydın mı var? Yeni hikâyeye sıfırdan başla (eski kaydın saklanır, Ayarlar > Hikâye'den geri getirilir) ya da kaydınla devam et.",
        "Nova abertura e missões no lugar do tutorial antigo: uma meta clara por vez, cada uma com recompensa. Tem um save antigo? Comece a nova história do zero (o save antigo fica guardado e volta em Configurações > História) ou continue com ele.",
        "Nueva introducción y misiones en lugar del tutorial antiguo: un objetivo claro cada vez, con recompensa. ¿Tienes una partida antigua? Empieza la nueva historia desde cero (la antigua se guarda y vuelve desde Ajustes > Historia) o sigue con ella.",
        "Новое вступление и задания вместо старого обучения: одна понятная цель за раз, у каждой награда. Есть старое сохранение? Начните новую историю с нуля (старое сохранится, вернуть его можно в Настройки > История) или продолжите его.",
        "新的开场与任务取代了旧教程：一次只有一个明确目标，每个都有奖励。有旧存档？可以从零开始新故事（旧存档会保留，可在设置 > 剧情中恢复），也可以继续使用旧存档。",
      ] },
      { id: "chapter-bosses", area: "boss", text: [
        "Each chapter ends with a named boss and its own kind of fight: break Shield Relays, type a Cipher Lock, dodge Purge Sweeps, repeat Mirror Nodes. The Architect waits at layer 50 and uses all four.",
        "Her bölüm adı olan bir bossla ve kendine özgü bir dövüşle bitiyor: Kalkan Rölelerini kır, Şifre Kilidini yaz, Temizlik Taramasından kaç, Ayna Düğümlerini tekrarla. Mimar 50. katmanda bekliyor ve dördünü birden kullanıyor.",
        "Cada capítulo termina com um chefe nomeado e um tipo próprio de luta: quebre Relés de Escudo, digite uma Trava Cifrada, desvie da Varredura de Expurgo, repita os Nós Espelho. O Arquiteto espera na camada 50 e usa os quatro.",
        "Cada capítulo termina con un jefe con nombre y su propio tipo de combate: rompe Relés de Escudo, escribe un Cerrojo Cifrado, esquiva el Barrido de Purga, repite los Nodos Espejo. El Arquitecto espera en la capa 50 y usa los cuatro.",
        "Каждая глава заканчивается именным боссом со своим типом боя: сбейте Щитовые реле, введите Шифрозамок, уклонитесь от Зачистки, повторите Зеркальные узлы. Архитектор ждёт на 50-м слое и использует все четыре.",
        "每章结尾都有一位专属首领和独特的战斗方式：击破护盾中继、输入密码锁、躲避清除扫描、复现镜像节点。架构师在第 50 层等候，四种全用。",
      ] },
      { id: "machines-fight", area: "boss", text: [
        "Once a chapter boss shows you a fight, later regular bosses use it too, and the first boss modifier now shows up at layer 6. Rather not click? Turn on \"Let the machines fight\": slower, same rewards.",
        "Bir bölüm bossu sana bir dövüşü gösterdikten sonra sonraki normal bosslar da onu kullanıyor ve ilk boss değiştiricisi artık 6. katmanda çıkıyor. Tıklamak istemiyor musun? \"Makineler dövüşsün\" seçeneğini aç: daha yavaş, ödüller aynı.",
        "Depois que um chefe de capítulo mostra uma luta, os chefes comuns seguintes também a usam, e o primeiro modificador de chefe agora aparece na camada 6. Prefere não clicar? Ative \"Deixe as máquinas lutarem\": mais lento, mesmas recompensas.",
        "Cuando un jefe de capítulo te enseña un combate, los jefes normales posteriores también lo usan, y el primer modificador de jefe ahora aparece en la capa 6. ¿No quieres hacer clic? Activa \"Deja que luchen las máquinas\": más lento, mismas recompensas.",
        "Когда босс главы показал новый бой, следующие обычные боссы тоже его используют, а первый модификатор босса теперь появляется на 6-м слое. Не хотите кликать? Включите «Пусть сражаются машины»: медленнее, награды те же.",
        "章节首领展示过的战斗方式，之后的普通首领也会使用，第一个首领词缀现在在第 6 层出现。不想点击？开启“让机器去战斗”：更慢，奖励相同。",
      ] },
      { id: "new-look", area: "ui", text: [
        "A whole new look: new panels, windows, icons, machines, bosses and effects.",
        "Baştan yeni bir görünüm: yeni paneller, pencereler, simgeler, makineler, bosslar ve efektler.",
        "Visual totalmente novo: painéis, janelas, ícones, máquinas, chefes e efeitos.",
        "Un aspecto totalmente nuevo: paneles, ventanas, iconos, máquinas, jefes y efectos.",
        "Полностью новый облик: панели, окна, значки, машины, боссы и эффекты.",
        "全新外观：新的面板、窗口、图标、机器、首领与特效。",
      ] },
      { id: "room-3d", area: "ui", text: [
        "The room is now real 3D, with new sky themes, and it runs lighter than the old one.",
        "Oda artık gerçek 3D, yeni gökyüzü temaları var ve eskisinden daha hafif çalışıyor.",
        "A sala agora é 3D de verdade, com novos temas de céu, e roda mais leve que a antiga.",
        "La sala ahora es 3D de verdad, con nuevos temas de cielo, y va más ligera que la anterior.",
        "Комната теперь в настоящем 3D, с новыми темами неба, и работает легче прежней.",
        "房间现在是真正的 3D，新增天空主题，运行比旧版更轻快。",
      ] },
      { id: "cpu-lights", area: "perf", text: [
        "Machine lights use far less CPU, so big rooms stay smooth.",
        "Makine ışıkları çok daha az işlemci kullanıyor; büyük odalar akıcı kalıyor.",
        "As luzes das máquinas usam muito menos CPU, e salas grandes continuam fluidas.",
        "Las luces de las máquinas usan mucha menos CPU, así que las salas grandes siguen fluidas.",
        "Огни машин нагружают процессор гораздо меньше, большие комнаты не тормозят.",
        "机器灯光占用的 CPU 大幅降低，大房间也能保持流畅。",
      ] },
      { id: "skill-tree", area: "content", text: [
        "Skill Tree: from ascension 1, spend Skill Points on Clicker, Automation or Miner skills that change how a run plays. One free reset per run.",
        "Yetenek Ağacı: 1. yükselişten itibaren Yetenek Puanlarını Tıklayıcı, Otomasyon ya da Madenci yeteneklerine harca; her biri oynanışı değiştirir. Her turda bir ücretsiz sıfırlama var.",
        "Árvore de Habilidades: a partir da ascensão 1, gaste Pontos de Habilidade em Clicador, Automação ou Minerador e mude o jeito de jogar. Uma redefinição grátis por rodada.",
        "Árbol de Habilidades: desde la ascensión 1, gasta Puntos de Habilidad en Clicador, Automatización o Minero y cambia cómo juegas. Un reinicio gratis por partida.",
        "Дерево навыков: с 1-го вознесения тратьте очки на навыки Кликера, Автоматизации или Майнера, меняющие ход забега. Один бесплатный сброс за забег.",
        "技能树：从第 1 次飞升起，把技能点投入点击流、自动化或矿工技能，改变每轮的玩法。每轮可免费重置一次。",
      ] },
      { id: "room-grid", area: "content", text: [
        "Room Grid: from ascension 2, where machines stand matters. Same-colour neighbours link for +8% each, 3+ neighbours overheat, and glowing Core taps give +15% and never overheat. The taps move every 10 ascensions.",
        "Oda Ağı: 2. yükselişten itibaren makinelerin yeri önemli. Yan yana aynı renk makineler bağ kurar (her biri +%8), 3+ komşusu olan ısınır, parlayan Çekirdek damarları +%15 verir ve asla ısınmaz. Damarlar her 10 yükselişte yer değiştirir.",
        "Rede da Sala: a partir da ascensão 2, a posição das máquinas importa. Vizinhas da mesma cor se ligam (+8% cada), 3+ vizinhas superaquecem e os veios brilhantes do Núcleo dão +15% sem superaquecer. Os veios mudam a cada 10 ascensões.",
        "Red de la Sala: desde la ascensión 2, importa dónde está cada máquina. Vecinas del mismo color se enlazan (+8% cada una), 3+ vecinas se sobrecalientan y las vetas brillantes del Núcleo dan +15% sin sobrecalentarse. Las vetas cambian cada 10 ascensiones.",
        "Сеть комнаты: со 2-го вознесения важно, где стоят машины. Соседи одного цвета связываются (+8% каждому), 3+ соседа дают перегрев, а светящиеся жилы Ядра дают +15% без перегрева. Жилы смещаются каждые 10 вознесений.",
        "房间网络：从第 2 次飞升起，机器的位置很重要。同色相邻机器会连接（每个 +8%），接触 3 台以上会过热，发光的核心脉点提供 +15% 且永不过热。脉点每 10 次飞升移动一次。",
      ] },
      { id: "more-upgrades", area: "content", text: [
        "13 new upgrades: 4 data machines, 4 mining rigs and 5 click upgrades. They open one by one in your first 12 ascensions, each with its own look in the room.",
        "13 yeni yükseltme: 4 veri makinesi, 4 madencilik rig'i ve 5 tıklama yükseltmesi. İlk 12 yükselişinde tek tek açılıyorlar ve her birinin odada kendi görünümü var.",
        "13 novas melhorias: 4 máquinas de dados, 4 rigs de mineração e 5 melhorias de clique. Elas abrem uma a uma nas suas 12 primeiras ascensões, cada uma com seu visual na sala.",
        "13 mejoras nuevas: 4 máquinas de datos, 4 rigs de minería y 5 mejoras de clic. Se abren una a una en tus 12 primeras ascensiones, cada una con su aspecto en la sala.",
        "13 новых улучшений: 4 машины данных, 4 майнинг-установки и 5 улучшений клика. Они открываются по одному за первые 12 вознесений, у каждого свой вид в комнате.",
        "13 项新升级：4 台数据机器、4 台矿机和 5 项点击升级。它们会在前 12 次飞升中逐一解锁，每个在房间里都有独特外观。",
      ] },
      { id: "early-automation", area: "content", text: [
        "Auto-buy now unlocks at ascension 4. Buy modes and auto-ascend still arrive at 15.",
        "Otomatik satın alma artık 4. yükselişte açılıyor. Alım modları ve otomatik yükselme yine 15'te geliyor.",
        "A compra automática agora é liberada na ascensão 4. Modos de compra e ascensão automática continuam na 15.",
        "La compra automática ahora se desbloquea en la ascensión 4. Los modos de compra y la ascensión automática siguen en la 15.",
        "Автопокупка теперь открывается на 4-м вознесении. Режимы покупки и автовознесение, как и раньше, на 15-м.",
        "自动购买现在第 4 次飞升即可解锁。购买模式和自动飞升仍在第 15 次解锁。",
      ] },
      { id: "early-challenges", area: "content", text: [
        "10 challenges now, opening one by one from ascension 8 to 30. The six new ones reward a perk that changes the rules: an extra Skill Point, a guaranteed crit every 10th click, 4 protocols to pick from and more.",
        "Artık 10 meydan okuma var ve 8. yükselişten 30'a kadar tek tek açılıyor. Altı yenisi kuralları değiştiren kalıcı bir yetenek verir: ekstra Yetenek Puanı, her 10. tıklamada kesin kritik, 4 protokolden seçim ve daha fazlası.",
        "Agora são 10 desafios, liberados um a um da ascensão 8 à 30. Os seis novos dão uma vantagem que muda as regras: um Ponto de Habilidade extra, crítico garantido a cada 10 cliques, 4 protocolos para escolher e mais.",
        "Ahora hay 10 desafíos, que se desbloquean uno a uno de la ascensión 8 a la 30. Los seis nuevos dan una ventaja que cambia las reglas: un Punto de Habilidad extra, crítico seguro cada 10 clics, 4 protocolos para elegir y más.",
        "Теперь 10 испытаний, они открываются по одному с 8-го по 30-е вознесение. Шесть новых дают перк, меняющий правила: лишнее очко навыка, гарантированный крит каждые 10 кликов, выбор из 4 протоколов и не только.",
        "现在共有 10 个挑战，从第 8 次到第 30 次飞升逐个解锁。六个新挑战奖励改变规则的永久特性：额外技能点、每第 10 次点击必定暴击、4 个协议可选等。",
      ] },
      { id: "weekly-daily-run", area: "content", text: [
        "Weekly Run and Daily Run (from ascension 10): everyone gets the same start and the same rules for a short timed run, with its own Steam leaderboard. Your main game is saved and waits for you.",
        "Haftalık ve Günlük Tur (10. yükselişten itibaren): herkes kısa, süreli bir turda aynı başlangıç ve aynı kurallarla oynar; her birinin kendi Steam sıralaması var. Ana oyunun kaydedilir ve seni bekler.",
        "Rodada Semanal e Diária (a partir da ascensão 10): todos começam igual e com as mesmas regras numa rodada curta com tempo, com placar próprio na Steam. Seu jogo principal é salvo e espera por você.",
        "Partida Semanal y Diaria (desde la ascensión 10): todos empiezan igual y con las mismas reglas en una partida corta con tiempo, con su propia clasificación en Steam. Tu partida principal se guarda y te espera.",
        "Недельный и дневной забеги (с 10-го вознесения): у всех одинаковый старт и одни правила в коротком забеге на время, со своим рейтингом в Steam. Основная игра сохраняется и ждёт вас.",
        "每周与每日挑战赛（第 10 次飞升起）：所有人以相同起点和规则进行一场限时短局，并有独立的 Steam 排行榜。你的主存档会保存并等你回来。",
      ] },
      { id: "head-start-even", area: "content", text: [
        "Head Start now grows with the next ascension's cost, so late runs no longer flip between a few seconds and several minutes.",
        "Önde Başlangıç artık sıradaki yükselişin maliyetiyle büyüyor; geç turlar bir birkaç saniye, bir birkaç dakika sürmüyor.",
        "A Largada Inicial agora cresce com o custo da próxima ascensão, então as runs finais não alternam mais entre segundos e minutos.",
        "Ventaja Inicial ahora crece con el coste de la próxima ascensión, así que las partidas tardías ya no alternan entre segundos y minutos.",
        "«Фора на старте» теперь растёт со стоимостью следующего вознесения, и поздние забеги больше не скачут от секунд к минутам.",
        "领先开局现在随下次飞升的费用增长，后期轮次不再在几秒和几分钟之间来回跳动。",
      ] },
    ],
  },
  {
    version: "1.04",
    title: ["Fairer, clearer, smoother", "Daha adil, daha net, daha akıcı", "Mais justo, mais claro, mais fluido", "Más justo, más claro, más fluido", "Честнее, понятнее, плавнее", "更公平、更清晰、更流畅"],
    entries: [
      { id: "boss-fair", area: "boss", text: [
        "Fairer bosses: a lost fight keeps 50% of the Prestige, you get one free retry, and an Assist option gives more time.",
        "Daha adil bosslar: kaybedilen savaşta Prestijin %50'si kalır, bir bedava tekrar hakkın var ve Yardım seçeneği daha çok süre verir.",
        "Chefes mais justos: perder mantém 50% do Prestígio, você ganha uma nova tentativa grátis e o modo Assistência dá mais tempo.",
        "Jefes más justos: perder conserva el 50% del Prestigio, tienes un reintento gratis y el modo Asistencia da más tiempo.",
        "Честнее боссы: при поражении остаётся 50% престижа, есть одна бесплатная попытка, а режим помощи даёт больше времени.",
        "首领更公平：战败保留 50% 声望，可免费重试一次，辅助模式提供更多时间。",
      ] },
      { id: "boss-variety", area: "boss", text: [
        "Six different boss designs from ascension 11 on, and your click upgrades now help in boss fights.",
        "Yükseliş 11'den itibaren altı farklı boss tasarımı; tıklama yükseltmelerin artık boss savaşlarında da işe yarıyor.",
        "Seis visuais de chefe diferentes a partir da ascensão 11, e suas melhorias de clique agora ajudam nas lutas.",
        "Seis diseños de jefe distintos desde la ascensión 11, y tus mejoras de clic ahora ayudan en los combates.",
        "Шесть разных боссов начиная с 11-го вознесения, а улучшения клика теперь помогают в бою.",
        "从第 11 次飞升起有六种不同的首领造型，点击升级现在也会在首领战中生效。",
      ] },
      { id: "paragon2", area: "content", text: [
        "Paragon II modules are now as strong as Paragon I and cheaper to start.",
        "Paragon II modülleri artık Paragon I kadar güçlü ve başlangıçta daha ucuz.",
        "Os módulos Paragon II agora são tão fortes quanto os do Paragon I e mais baratos no início.",
        "Los módulos Paragon II ahora son tan fuertes como los de Paragon I y más baratos al principio.",
        "Модули Paragon II теперь так же сильны, как Paragon I, и дешевле на старте.",
        "Paragon II 模块现在与 Paragon I 一样强，且起步更便宜。",
      ] },
      { id: "paragon3", area: "boss", text: [
        "Paragon III modules: Breach Driver (ascension 35) adds boss damage, Chrono Siege (ascension 45) adds boss time.",
        "Paragon III modülleri: Breach Driver (yükseliş 35) boss hasarı, Chrono Siege (yükseliş 45) boss süresi ekliyor.",
        "Módulos Paragon III: Breach Driver (ascensão 35) aumenta o dano no chefe, Chrono Siege (ascensão 45) dá mais tempo.",
        "Módulos Paragon III: Breach Driver (ascensión 35) aumenta el daño al jefe, Chrono Siege (ascensión 45) da más tiempo.",
        "Модули Paragon III: Breach Driver (35-е вознесение) усиливает урон по боссам, Chrono Siege (45-е) добавляет время.",
        "Paragon III 模块：Breach Driver（第 35 次飞升）提升首领伤害，Chrono Siege（第 45 次飞升）增加首领战时间。",
      ] },
      { id: "abyss", area: "content", text: [
        "After the Core: an uncapped Abyss Core module, a choice of 1 of 3 Abyss Boons every 5 Endless depths, and deeper Core Echoes pay more.",
        "Çekirdekten sonra: sınırsız Abyss Core modülü, her 5 Sonsuz derinlikte 3 Abyss Boon'dan birini seçme ve daha derin Çekirdek Yankıları daha çok ödül veriyor.",
        "Depois do Núcleo: o módulo Abyss Core sem limite, escolha 1 de 3 Abyss Boons a cada 5 níveis do Infinito, e Ecos do Núcleo mais fundos pagam mais.",
        "Tras el Núcleo: el módulo Abyss Core sin límite, elige 1 de 3 Abyss Boons cada 5 niveles del Infinito, y los Ecos del Núcleo más profundos pagan más.",
        "После Ядра: безлимитный модуль Abyss Core, выбор 1 из 3 даров Бездны каждые 5 уровней бесконечного режима, и глубокие Эхо Ядра платят больше.",
        "击破核心之后：无上限的 Abyss Core 模块，无尽模式每 5 层三选一的深渊祝福，越深的核心回响奖励越多。",
      ] },
      { id: "network-events", area: "content", text: [
        "Network Events: every few minutes a short surprise like a Data Surge, a Market Spike, an Encrypted Cache to crack or a deal to accept.",
        "Ağ Olayları: birkaç dakikada bir Veri Dalgası, Piyasa Sıçraması, kırılacak Şifreli Önbellek ya da kabul edilecek bir anlaşma gibi kısa bir sürpriz.",
        "Eventos de Rede: a cada poucos minutos uma surpresa curta, como um Surto de Dados, um Pico de Mercado, um Cache Criptografado ou uma oferta.",
        "Eventos de Red: cada pocos minutos una sorpresa breve, como una Oleada de Datos, un Pico del Mercado, una Caché Cifrada o un trato.",
        "Сетевые события: каждые несколько минут короткий сюрприз, например всплеск данных, скачок рынка, тайник для взлома или сделка.",
        "网络事件：每隔几分钟出现一次短暂惊喜，如数据涌流、市场暴涨、待破解的加密缓存或一笔交易。",
      ] },
      { id: "run-protocols", area: "content", text: [
        "Run Protocols: from ascension 3, after each ascension, pick 1 of 3 modifiers for the next run, built for idle or active play.",
        "Tur Protokolleri: 3. yükselişten itibaren her yükselişten sonra bir sonraki tur için 3 değiştiriciden birini seç; boşta ya da aktif oynayışa göre.",
        "Protocolos de Rodada: a partir da ascensão 3, após cada ascensão escolha 1 de 3 modificadores para a próxima rodada, para jogo ocioso ou ativo.",
        "Protocolos de Partida: desde la ascensión 3, tras cada ascensión elige 1 de 3 modificadores para la siguiente partida, para juego pasivo o activo.",
        "Протоколы забега: с 3-го вознесения после каждого вознесения выбери 1 из 3 модификаторов на следующий забег, для АФК или активной игры.",
        "本轮协议：从第 3 次飞升起，每次飞升后，为下一轮从 3 个修正中选 1 个，适合挂机或主动玩法。",
      ] },
      { id: "boss-mods", area: "boss", text: [
        "Three new boss modifiers (Phasing, Bounty, Volatile), and the same modifier no longer repeats fight after fight.",
        "Üç yeni boss değiştiricisi (Faz Kayması, Ödül Avı, Kararsız); aynı değiştirici artık savaştan savaşa tekrar etmiyor.",
        "Três novos modificadores de chefe (Em Fase, Recompensa, Volátil), e o mesmo modificador não se repete luta após luta.",
        "Tres nuevos modificadores de jefe (Desfasado, Recompensa, Volátil), y el mismo modificador ya no se repite combate tras combate.",
        "Три новых модификатора боссов (Фазовый, Награда, Нестабильный), и один и тот же больше не повторяется бой за боем.",
        "新增三种首领词缀（相位、悬赏、不稳定），同一词缀不再连续出现。",
      ] },
      { id: "juice", area: "ui", text: [
        "More punch: crits shake the screen, bigger floating numbers, a click sound that rises as you speed up, and CHECKPOINT! and production milestone banners.",
        "Daha çok his: kritikler ekranı sallıyor, daha büyük uçan sayılar, hızlandıkça yükselen tıklama sesi, CHECKPOINT! ve üretim dönüm noktası afişleri.",
        "Mais impacto: críticos tremem a tela, números flutuantes maiores, som de clique que sobe com a velocidade e banners de CHECKPOINT! e marcos de produção.",
        "Más impacto: los críticos sacuden la pantalla, números flotantes más grandes, un sonido de clic que sube al acelerar y avisos de CHECKPOINT! e hitos de producción.",
        "Больше отдачи: криты трясут экран, крупнее всплывающие числа, звук клика растёт с темпом, баннеры CHECKPOINT! и рубежей производства.",
        "手感更强：暴击震屏、更大的浮动数字、点击越快音调越高，以及 CHECKPOINT! 和产量里程碑横幅。",
      ] },
      { id: "upgrade-cards", area: "ui", text: [
        "Upgrade cards show what a machine really produces, including all your bonuses, and the right checkpoint multiplier.",
        "Yükseltme kartları bir makinenin gerçekte ne ürettiğini tüm bonuslarınla ve doğru eşik çarpanıyla gösteriyor.",
        "Os cartões de melhoria mostram o que a máquina realmente produz, com todos os seus bônus e o multiplicador de checkpoint certo.",
        "Las tarjetas de mejora muestran lo que la máquina produce de verdad, con todos tus bonos y el multiplicador de checkpoint correcto.",
        "Карточки улучшений показывают реальную выработку машины со всеми бонусами и верный множитель рубежа.",
        "升级卡片会显示机器的真实产量（含全部加成）以及正确的检查点倍率。",
      ] },
      { id: "pay-with-data", area: "content", text: [
        "Short on Nodes? After your first ascension, buying sells just enough Data for you. Crypto mining also stays unlocked after ascending.",
        "Dizin'in yetmiyor mu? İlk yükselişten sonra satın alırken eksik kadar Veri senin için satılıyor. Kripto madenciliği de yükselişten sonra açık kalıyor.",
        "Faltam Nodes? Depois da primeira ascensão, a compra vende só os Dados necessários. A mineração de cripto também continua desbloqueada.",
        "¿Te faltan Nodos? Tras tu primera ascensión, al comprar se venden solo los Datos necesarios. La minería de cripto sigue desbloqueada al ascender.",
        "Не хватает узлов? После первого вознесения покупка сама продаст нужные данные. Майнинг крипты теперь остаётся открытым после вознесения.",
        "节点不够？首次飞升后，购买时会自动出售所需的数据。飞升后加密挖矿也保持解锁。",
      ] },
      { id: "prestige-shop", area: "content", text: [
        "Prestige Shop: playstyle tags and a filter, a Best value badge, and three weak upgrades made stronger. Contracts now pay rewards worth taking.",
        "Prestij Dükkânı: oyun tarzı etiketleri ve filtre, En iyi değer rozeti; üç zayıf yükseltme güçlendirildi. Görevler artık değerli ödüller veriyor.",
        "Loja de Prestígio: etiquetas de estilo de jogo e filtro, selo de Melhor valor e três melhorias fracas reforçadas. Contratos agora pagam bem.",
        "Tienda de Prestigio: etiquetas de estilo de juego y filtro, insignia de Mejor valor y tres mejoras débiles reforzadas. Los contratos ahora pagan de verdad.",
        "Магазин престижа: метки стиля игры и фильтр, значок «Лучшая цена», три слабых улучшения усилены. Контракты теперь дают достойные награды.",
        "声望商店：玩法标签与筛选、“最划算”标记，三项较弱的升级已加强。合约奖励现在物有所值。",
      ] },
      { id: "late-pacing", area: "content", text: [
        "Late runs no longer shrink to a minute: ascensions past 15 cost a bit more each time, and Head Start gives 12 seconds per level.",
        "Geç turlar artık bir dakikaya inmiyor: 15'ten sonraki her yükseliş biraz daha pahalı, Önde Başlangıç seviye başına 12 saniye veriyor.",
        "As runs finais não encolhem mais para um minuto: ascensões após a 15 custam um pouco mais a cada vez, e a Largada Inicial dá 12 segundos por nível.",
        "Las partidas tardías ya no se reducen a un minuto: las ascensiones tras la 15 cuestan algo más cada vez, y Ventaja Inicial da 12 segundos por nivel.",
        "Поздние забеги больше не сжимаются до минуты: вознесения после 15-го каждый раз немного дороже, а «Фора на старте» даёт 12 секунд за уровень.",
        "后期轮次不再缩短到一分钟：第 15 次之后每次飞升都会更贵一些，领先开局每级提供 12 秒。",
      ] },
      { id: "tutorial", area: "ui", text: [
        "A shorter tutorial that teaches the real loop: click, build, sell, mine, ascend, with a reward at every step.",
        "Gerçek döngüyü öğreten daha kısa bir öğretici: tıkla, kur, sat, kaz, yüksel; her adımda ödül.",
        "Um tutorial mais curto que ensina o ciclo real: clicar, construir, vender, minerar, ascender, com recompensa a cada passo.",
        "Un tutorial más corto que enseña el ciclo real: clic, construir, vender, minar, ascender, con recompensa en cada paso.",
        "Короткое обучение по настоящему циклу: клик, стройка, продажа, майнинг, вознесение, с наградой за каждый шаг.",
        "更短的教程，教你真正的循环：点击、建造、出售、挖矿、飞升，每一步都有奖励。",
      ] },
      { id: "cosmetics-clear", area: "ui", text: [
        "Cosmetics explained: each slot shows what it boosts, an Equip best button, and the Ascension set bonus is visible.",
        "Kozmetikler artık net: her slot neyi artırdığını gösteriyor, En iyisini tak butonu var ve Yükseliş set bonusu görünüyor.",
        "Cosméticos explicados: cada espaço mostra o que aumenta, há um botão Equipar melhores e o bônus de conjunto aparece.",
        "Cosméticos explicados: cada ranura muestra qué mejora, hay un botón Equipar lo mejor y se ve el bono de conjunto.",
        "Косметика стала понятной: у каждого слота видно, что он усиливает, есть кнопка «Надеть лучшее» и виден бонус комплекта.",
        "装扮说明更清楚：每个栏位标明加成属性，新增一键最佳装备，飞升套装加成可见。",
      ] },
      { id: "help-tips", area: "ui", text: [
        "Hover the ? next to Data, Nodes and Crypto to see what they are for. The Ascend window lists what you keep.",
        "Veri, Dizin ve Kripto yanındaki ?'nin üzerine gel, ne işe yaradıklarını gör. Yükseliş penceresi neyin kaldığını listeliyor.",
        "Passe o mouse no ? ao lado de Dados, Nodes e Cripto para ver para que servem. A janela de Ascensão lista o que você mantém.",
        "Pasa el ratón por el ? junto a Datos, Nodos y Cripto para ver para qué sirven. La ventana de Ascensión muestra lo que conservas.",
        "Наведите на ? рядом с данными, узлами и криптой, чтобы узнать, зачем они. Окно вознесения показывает, что сохраняется.",
        "将鼠标悬停在数据、节点和加密货币旁的 ? 上即可查看用途。飞升窗口会列出保留的内容。",
      ] },
      { id: "settings", area: "ui", text: [
        "New settings: text size, click effects on/off, screen shake on/off, and Reduce Scene Glow.",
        "Yeni ayarlar: yazı boyutu, tıklama efektleri açık/kapalı, ekran sallanması açık/kapalı ve Sahne Parlamasını Azalt.",
        "Novas opções: tamanho do texto, efeitos de clique liga/desliga, tremor de tela liga/desliga e Reduzir brilho da cena.",
        "Nuevas opciones: tamaño de texto, efectos de clic sí/no, sacudida de pantalla sí/no y Reducir brillo de escena.",
        "Новые настройки: размер текста, эффекты кликов и тряска экрана вкл/выкл, «Меньше свечения сцены».",
        "新设置：文字大小、点击特效开关、屏幕震动开关，以及降低场景光晕。",
      ] },
      { id: "saves", area: "fix", text: [
        "Safer saves: rotating backups, and the game never overwrites a save it could not read.",
        "Daha güvenli kayıt: dönüşümlü yedekler var ve oyun okuyamadığı bir kaydın üzerine asla yazmıyor.",
        "Saves mais seguros: backups rotativos, e o jogo nunca sobrescreve um save que não conseguiu ler.",
        "Partidas más seguras: copias rotativas, y el juego nunca sobrescribe una partida que no pudo leer.",
        "Надёжнее сохранения: сменные резервные копии, и игра не перезаписывает сохранение, которое не смогла прочитать.",
        "存档更安全：轮换备份，且游戏绝不会覆盖无法读取的存档。",
      ] },
      { id: "perf", area: "perf", text: [
        "Much lower CPU use while idle, crash recovery, and a fix for alt-tab.",
        "Boştayken çok daha az işlemci kullanımı, çökme kurtarma ve alt-tab düzeltmesi.",
        "Uso de CPU bem menor parado, recuperação de falhas e correção do alt-tab.",
        "Mucho menos uso de CPU en reposo, recuperación ante cierres y arreglo del alt-tab.",
        "Намного меньше нагрузка на процессор в простое, восстановление после сбоев и исправлен alt-tab.",
        "空闲时 CPU 占用大幅降低，新增崩溃恢复，并修复了 Alt-Tab 问题。",
      ] },
      { id: "names", area: "fix", text: [
        "Cleaner names and many missing translations filled in.",
        "Daha düzgün isimler ve eksik çevirilerin çoğu tamamlandı.",
        "Nomes mais claros e muitas traduções que faltavam.",
        "Nombres más claros y muchas traducciones que faltaban.",
        "Понятнее названия, добавлено много недостающих переводов.",
        "名称更清晰，补全了大量缺失的翻译。",
      ] },
    ],
  },
  {
    version: "1.03",
    title: ["The Core Update", "Çekirdek Güncellemesi", "A Atualização do Núcleo", "La Actualización del Núcleo", "Обновление «Ядро»", "核心更新"],
    entries: [
      { id: "pacing", area: "content", text: ["Faster progression: ascension 50 is now about 50 hours away, with something new every 5 ascensions.", "Daha hızlı ilerleme: yükseliş 50 artık yaklaşık 50 saat uzakta ve her 5 yükselişte yeni bir şey açılıyor.", "Progresso mais rápido: a ascensão 50 agora fica a cerca de 50 horas, com algo novo a cada 5 ascensões.", "Progreso más rápido: la ascensión 50 está ahora a unas 50 horas, con algo nuevo cada 5 ascensiones.", "Быстрее прогресс: до 50-го вознесения теперь около 50 часов, и каждые 5 вознесений открывается что-то новое.", "进度更快：第 50 次飞升现在约需 50 小时，每 5 次飞升都会解锁新内容。"] },
      { id: "ending", area: "content", text: ["A real ending: break the Core at ascension 50, then Endless mode with rewards every 5 depths.", "Gerçek bir son: yükseliş 50'de Çekirdeği kır, ardından her 5 derinlikte ödül veren Sonsuz mod.", "Um final de verdade: quebre o Núcleo na ascensão 50 e depois o modo Infinito, com recompensas a cada 5 níveis.", "Un final de verdad: rompe el Núcleo en la ascensión 50 y luego el modo Infinito, con recompensas cada 5 niveles.", "Настоящий финал: сломай Ядро на 50-м вознесении, затем бесконечный режим с наградами каждые 5 уровней.", "真正的结局：在第 50 次飞升击破核心，然后进入每 5 层都有奖励的无尽模式。"] },
      { id: "systems", area: "content", text: ["New systems: Automation (15), Paragon II (25), Challenges (30), the Core Signal boss (45).", "Yeni sistemler: Otomasyon (15), Paragon II (25), Meydan Okumalar (30), Çekirdek Sinyali bossu (45).", "Novos sistemas: Automação (15), Paragon II (25), Desafios (30), o chefe Sinal do Núcleo (45).", "Nuevos sistemas: Automatización (15), Paragon II (25), Desafíos (30), el jefe Señal del Núcleo (45).", "Новые системы: автоматизация (15), Paragon II (25), испытания (30), босс «Сигнал Ядра» (45).", "新系统：自动化 (15)、Paragon II (25)、挑战 (30)、核心信号首领 (45)。"] },
      { id: "modifiers", area: "boss", text: ["Bosses get modifiers; with automation on, only every 5th ascension needs a fight.", "Bosslar artık değiştiricilere sahip; otomasyon açıkken sadece her 5. yükselişte savaş var.", "Os chefes têm modificadores; com a automação ligada, só a cada 5ª ascensão há luta.", "Los jefes tienen modificadores; con la automatización activa, solo cada 5ª ascensión hay combate.", "У боссов появились модификаторы; с автоматизацией бой нужен только каждое 5-е вознесение.", "首领拥有词缀；开启自动化后，每 5 次飞升才需战斗一次。"] },
      { id: "next-goal", area: "ui", text: ["A \"Next goal\" tracker, auto-buy modes, and the Prestige shop rebalanced (any difference was refunded).", "\"Sıradaki hedef\" göstergesi, otomatik alım modları ve yeniden dengelenen Prestij dükkânı (fark sana iade edildi).", "Um marcador de \"Próxima meta\", modos de compra automática e a loja de Prestígio rebalanceada (a diferença foi reembolsada).", "Un indicador de \"Siguiente meta\", modos de compra automática y la tienda de Prestigio reequilibrada (la diferencia se reembolsó).", "Трекер «Следующая цель», режимы автопокупки и перебалансированный магазин престижа (разница возвращена).", "\"下一个目标\"追踪、自动购买模式，以及重新平衡的声望商店（差额已返还）。"] },
      { id: "achievements", area: "fix", text: ["Steam achievements fixed: the ones you already earned unlock automatically.", "Steam başarımları düzeltildi: zaten kazandıkların kendiliğinden açılıyor.", "Conquistas da Steam corrigidas: as que você já ganhou são desbloqueadas automaticamente.", "Logros de Steam corregidos: los que ya conseguiste se desbloquean automáticamente.", "Достижения Steam исправлены: уже заработанные откроются автоматически.", "Steam 成就已修复：已获得的成就会自动解锁。"] },
    ],
  },
];

/** Releases newer than the one the player last saw (all of them for a pre-1.03 save). */
export const getUnseenReleases = (seenVersion: string): WhatsNewRelease[] =>
  WHATS_NEW_RELEASES.filter(r => compareVersions(r.version, seenVersion) > 0);

/** "1.10" > "1.9"; an empty or unknown version counts as 0. */
export const compareVersions = (a: string, b: string): number => {
  const pa = (a || "0").split(".").map(n => parseInt(n, 10) || 0);
  const pb = (b || "0").split(".").map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
};
