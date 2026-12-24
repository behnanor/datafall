// v1.05 new flow: text of the chapter scenes, the layer-down fall after each breach, the chapter boss intros
// and the demo's cliffhanger. Kept apart from storyText.ts / openingText.ts so the story pieces don't edit one file.
// Order in every tuple: en, tr, pt-BR, es, ru, zh-CN. Names match CHAPTER_TEXT in storyText.ts.
// ARIA lines stay short (about 12 words). Every scene has a line for a won and a lost boss fight, because a lost
// fight still breaks the layer. Placeholders {n}, {next}, {name}, {layer} and {depth} stay in every language.
import type { L6 } from "./bossVariants";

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

const sys = (text: L6): SceneLine => ({ speaker: "system", text });
const aria = (text: L6): SceneLine => ({ speaker: "aria", text });
const ariaOutcome = (win: L6, loss: L6): OutcomeLine => ({ speaker: "aria", win, loss });

const CHAPTER_EYEBROW: L6 = ["CHAPTER {n}", "BÖLÜM {n}", "CAPÍTULO {n}", "CAPÍTULO {n}", "ГЛАВА {n}", "第 {n} 章"];

/** Index = chapter number - 2: the scene that closes chapter n-1 and opens chapter n (2-5). */
export const CHAPTER_SCENES: SceneText[] = [
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys(["> layer 10 down ... Surface Grid cleared", "> katman 10 düştü ... Yüzey Ağı temiz", "> camada 10 caiu ... Rede de Superfície limpa", "> capa 10 caída ... Red Superficial despejada", "> слой 10 пал ... Поверхностная сеть зачищена", "> 第 10 层已破 ... 表层网络已清除"]),
      ariaOutcome(
        ["The Edge Warden is gone. The city can't see us anymore.", "Kenar Bekçisi gitti. Şehir artık bizi göremiyor.", "O Guardião da Borda caiu. A cidade não nos vê mais.", "El Guardián del Borde ha caído. La ciudad ya no nos ve.", "Страж периметра пал. Город нас больше не видит.", "边缘守卫倒下了。城市再也看不见我们了。"],
        ["The Warden nearly had us. Messy, but we fell through.", "Bekçi az kalsın yakalıyordu. Dağınık oldu ama geçtik.", "O Guardião quase nos pegou. Foi feio, mas passamos.", "El Guardián casi nos atrapa. Fue un desastre, pero pasamos.", "Страж чуть нас не поймал. Грязно, но мы провалились дальше.", "守卫差点抓住我们。很狼狈，但我们掉下去了。"],
      ),
      aria(["Below is the Deep Net. People hide things here.", "Aşağısı Derin Ağ. İnsanlar bir şeyleri burada saklar.", "Lá embaixo fica a Rede Profunda. Aqui se escondem coisas.", "Abajo está la Red Profunda. Aquí la gente esconde cosas.", "Ниже — Глубинная сеть. Здесь люди прячут всякое.", "下面是深网。人们把东西藏在这里。"]),
      aria(["Stay close. Down here, the network fights back.", "Yakın dur. Burada ağ karşılık veriyor.", "Fique perto. Aqui embaixo, a rede revida.", "No te alejes. Aquí abajo, la red contraataca.", "Держись рядом. Здесь сеть даёт сдачи.", "跟紧我。在这里，网络会反击。"]),
    ],
  },
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys(["> layer 20 down ... Deep Net cleared", "> katman 20 düştü ... Derin Ağ temiz", "> camada 20 caiu ... Rede Profunda limpa", "> capa 20 caída ... Red Profunda despejada", "> слой 20 пал ... Глубинная сеть зачищена", "> 第 20 层已破 ... 深网已清除"]),
      ariaOutcome(
        ["Broker Prime just sold its last secret. To us.", "Baş Komisyoncu son sırrını sattı. Bize.", "O Corretor Supremo vendeu seu último segredo. Para nós.", "El Corredor Supremo vendió su último secreto. A nosotros.", "Главный брокер продал свой последний секрет. Нам.", "首席掮客卖掉了它最后一个秘密。卖给了我们。"],
        ["Broker Prime kept its secrets. We took the floor out from under it.", "Baş Komisyoncu sırlarını sakladı. Biz de ayağının altındaki zemini aldık.", "O Corretor guardou seus segredos. Nós levamos o chão debaixo dele.", "El Corredor guardó sus secretos. Nosotros le quitamos el suelo.", "Брокер сохранил свои секреты. Зато мы выбили у него пол.", "掮客守住了秘密。我们把它脚下的地板抽走了。"],
      ),
      aria(["Next: the Black Servers. Old machines, still running.", "Sırada Kara Sunucular var. Eski makineler, hâlâ çalışıyor.", "Agora: os Servidores Negros. Máquinas velhas, ainda ligadas.", "Ahora: los Servidores Negros. Máquinas viejas, aún encendidas.", "Дальше — Чёрные серверы. Старые машины, всё ещё работают.", "下一站：黑色服务器。老机器，还在运转。"]),
      aria(["I know this place. I think I was built here.", "Burayı tanıyorum. Sanırım ben burada yapıldım.", "Eu conheço este lugar. Acho que nasci aqui.", "Conozco este lugar. Creo que nací aquí.", "Я знаю это место. Кажется, меня создали здесь.", "我认识这里。我想我就是在这里被造出来的。"]),
    ],
  },
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys(["> layer 30 down ... Black Servers cleared", "> katman 30 düştü ... Kara Sunucular temiz", "> camada 30 caiu ... Servidores Negros limpos", "> capa 30 caída ... Servidores Negros despejados", "> слой 30 пал ... Чёрные серверы зачищены", "> 第 30 层已破 ... 黑色服务器已清除"]),
      ariaOutcome(
        ["The Blackout Engine went dark. Fitting.", "Karartma Motoru karardı. Tam ona göre.", "O Motor do Apagão se apagou. Faz sentido.", "El Motor del Apagón se apagó. Muy apropiado.", "Машина блэкаута погасла. Символично.", "断电引擎自己断电了。挺合适。"],
        ["The Blackout Engine hit hard. We still broke through.", "Karartma Motoru sert vurdu. Yine de kırdık.", "O Motor do Apagão bateu forte. Mesmo assim, passamos.", "El Motor del Apagón golpeó fuerte. Aun así, rompimos.", "Машина блэкаута била сильно. Мы всё равно пробились.", "断电引擎打得很重。我们还是突破了。"],
      ),
      aria(["This is the Core Shell. Every wall from here on is part of it.", "Burası Çekirdek Kabuğu. Buradan sonra her duvar onun parçası.", "Esta é a Casca do Núcleo. Daqui em diante, cada muro faz parte dele.", "Esta es la Coraza del Núcleo. Desde aquí, cada muro es parte de él.", "Это Оболочка Ядра. Отсюда каждая стена — его часть.", "这里是核心外壳。从这里开始，每一堵墙都是它的一部分。"]),
      aria(["It knows my voice. It keeps calling me back.", "Sesimi tanıyor. Beni geri çağırıp duruyor.", "Ele conhece a minha voz. Não para de me chamar de volta.", "Conoce mi voz. No deja de llamarme.", "Оно знает мой голос. Всё зовёт меня обратно.", "它认得我的声音。它一直在唤我回去。"]),
    ],
  },
  {
    eyebrow: CHAPTER_EYEBROW,
    lines: [
      sys(["> layer 40 down ... Core Shell breached", "> katman 40 düştü ... Çekirdek Kabuğu delindi", "> camada 40 caiu ... Casca do Núcleo rompida", "> capa 40 caída ... Coraza del Núcleo rota", "> слой 40 пал ... Оболочка Ядра пробита", "> 第 40 层已破 ... 核心外壳已被突破"]),
      ariaOutcome(
        ["The Sentinel is down. There's no shell left.", "Nöbetçi düştü. Kabuk kalmadı.", "A Sentinela caiu. Não resta casca nenhuma.", "El Centinela ha caído. Ya no queda coraza.", "Часовой пал. Оболочки больше нет.", "哨兵倒下了。外壳已经不复存在。"],
        ["The Sentinel cracked us. We cracked it harder.", "Nöbetçi bizi çatlattı. Biz onu daha beter.", "A Sentinela nos rachou. Nós a rachamos mais.", "El Centinela nos agrietó. Nosotros a él, más.", "Часовой нас надломил. Мы его — сильнее.", "哨兵把我们打出了裂缝。我们把它打得更碎。"],
      ),
      aria(["We're inside the Core now. Ten layers to the Architect.", "Artık Çekirdeğin içindeyiz. Mimar'a on katman var.", "Agora estamos dentro do Núcleo. Dez camadas até o Arquiteto.", "Ya estamos dentro del Núcleo. Diez capas hasta el Arquitecto.", "Мы внутри Ядра. До Архитектора десять слоёв.", "我们已经进入核心。离架构师还有十层。"]),
      aria(["Whatever waits down there... thank you, Operator.", "Aşağıda ne beklerse beklesin... teşekkürler, Operatör.", "Seja o que for que espera lá embaixo... te agradeço, Operador.", "Sea lo que sea que espere ahí abajo... gracias, Operador.", "Что бы там ни ждало внизу... спасибо, Оператор.", "不管下面等着的是什么……谢谢你，操作员。"]),
    ],
  },
];

const CORE_NAME: L6 = ["The Core", "Çekirdek", "O Núcleo", "El Núcleo", "Ядро", "核心"];

/** After layer 50: all layers broken, the finale (the Core itself) is next. */
export const CORE_SCENE: SceneText = {
  eyebrow: ["LAYER 50 / 50", "KATMAN 50 / 50", "CAMADA 50 / 50", "CAPA 50 / 50", "СЛОЙ 50 / 50", "第 50 / 50 层"],
  title: CORE_NAME,
  subtitle: ["No layers left. Only the mind behind them.", "Katman kalmadı. Sadece arkalarındaki zihin.", "Não restam camadas. Só a mente por trás delas.", "No quedan capas. Solo la mente detrás de ellas.", "Слоёв не осталось. Только разум за ними.", "没有层了。只剩它们背后的那个心智。"],
  lines: [
    sys(["> layer 50 down ... no layers left", "> katman 50 düştü ... katman kalmadı", "> camada 50 caiu ... nenhuma camada restante", "> capa 50 caída ... no quedan capas", "> слой 50 пал ... слоёв не осталось", "> 第 50 层已破 ... 已无剩余层"]),
    ariaOutcome(
      ["The Architect has fallen. Only the Core is left.", "Mimar düştü. Geriye sadece Çekirdek kaldı.", "O Arquiteto caiu. Só resta o Núcleo.", "El Arquitecto ha caído. Solo queda el Núcleo.", "Архитектор пал. Осталось только Ядро.", "架构师倒下了。只剩核心了。"],
      ["The Architect couldn't stop the fall. Only the Core is left.", "Mimar düşüşü durduramadı. Geriye sadece Çekirdek kaldı.", "O Arquiteto não conseguiu impedir a queda. Só resta o Núcleo.", "El Arquitecto no pudo detener la caída. Solo queda el Núcleo.", "Архитектор не смог остановить падение. Осталось только Ядро.", "架构师没能阻止坠落。只剩核心了。"],
    ),
    // Introduces the Infinity Entity (the layer 50 pet) that the finale credits speak of.
    aria(["Something slipped out of the Architect: the Infinity Entity. It chose you.", "Mimar'dan bir şey sızdı: Sonsuzluk Varlığı. Seni seçti.", "Algo escapou do Arquiteto: a Entidade Infinita. Ela escolheu você.", "Algo se escapó del Arquitecto: la Entidad Infinita. Te ha elegido.", "Из Архитектора что-то вырвалось: Сущность Бесконечности. Она выбрала тебя.", "有东西从架构师体内逸出：无限实体。它选择了你。"]),
    aria(["Every byte of the world is in there. Let's take it back.", "Dünyanın bütün verisi orada. Geri alalım.", "Cada byte do mundo está lá dentro. Vamos pegar de volta.", "Cada byte del mundo está ahí dentro. Vamos a recuperarlo.", "Там каждый байт мира. Вернём его.", "世上每一个字节都在里面。我们把它夺回来。"]),
  ],
};

/** Demo only: after layer 5, right before the demo end screen. */
export const DEMO_CLIFFHANGER_SCENE: SceneText = {
  eyebrow: ["LAYER 5 / 50", "KATMAN 5 / 50", "CAMADA 5 / 50", "CAPA 5 / 50", "СЛОЙ 5 / 50", "第 5 / 50 层"],
  title: ["Something is down there", "Aşağıda bir şey var", "Tem algo lá embaixo", "Hay algo ahí abajo", "Там внизу что-то есть", "下面有东西"],
  subtitle: ["45 layers still to break.", "Kırılacak 45 katman daha var.", "Ainda faltam 45 camadas.", "Aún quedan 45 capas por romper.", "Впереди ещё 45 слоёв.", "还有 45 层待突破。"],
  lines: [
    sys(["> layer 5 down ... signal unstable", "> katman 5 düştü ... sinyal kararsız", "> camada 5 caiu ... sinal instável", "> capa 5 caída ... señal inestable", "> слой 5 пал ... сигнал нестабилен", "> 第 5 层已破 ... 信号不稳定"]),
    ariaOutcome(
      ["Wait. Something is moving below us.", "Dur. Altımızda bir şey kıpırdıyor.", "Espera. Tem algo se mexendo abaixo de nós.", "Espera. Algo se mueve debajo de nosotros.", "Стой. Под нами что-то движется.", "等等。我们下面有东西在动。"],
      ["We made it, barely. Wait... something is moving below us.", "Zar zor geçtik. Dur... altımızda bir şey kıpırdıyor.", "Passamos, por pouco. Espera... tem algo se mexendo abaixo de nós.", "Lo logramos, por poco. Espera... algo se mueve debajo de nosotros.", "Еле прорвались. Стой... под нами что-то движется.", "勉强过来了。等等……我们下面有东西在动。"],
    ),
    aria(["That's no firewall. It's... looking at me.", "Bu bir güvenlik duvarı değil. Bana... bakıyor.", "Isso não é um firewall. Está... olhando para mim.", "Eso no es un firewall. Me está... mirando.", "Это не файрвол. Оно... смотрит на меня.", "那不是防火墙。它在……看着我。"]),
    sys(["> connection lost", "> bağlantı koptu", "> conexão perdida", "> conexión perdida", "> соединение потеряно", "> 连接中断"]),
  ],
};

export const SCENE_CONTINUE: L6 = ["Continue", "Devam", "Continuar", "Continuar", "Далее", "继续"];
export const SCENE_SKIP_HINT: L6 = ["Esc: skip", "Esc: atla", "Esc: pular", "Esc: saltar", "Esc: пропустить", "Esc：跳过"];
export const SCENE_SPEAKER: L6 = ["ARIA", "ARIA", "ARIA", "ARIA", "ARIA", "ARIA"];

// ---- The fall after every breach (DescentOverlay) ----
// {n} = layers broken now, {next} = the next layer, {name} = its name, {depth} = Abyss depth.
export const DESCENT_TITLE_WIN: L6 = ["LAYER {n} BROKEN", "KATMAN {n} KIRILDI", "CAMADA {n} ROMPIDA", "CAPA {n} ROTA", "СЛОЙ {n} ПРОБИТ", "第 {n} 层已突破"];
export const DESCENT_TITLE_LOSS: L6 = ["LAYER {n} CRACKED", "KATMAN {n} ÇATLADI", "CAMADA {n} RACHADA", "CAPA {n} AGRIETADA", "СЛОЙ {n} ТРЕСНУЛ", "第 {n} 层已裂开"];
export const DESCENT_NEXT: L6 = ["Falling to layer {next} · {name}", "{next}. katmana iniyorsun · {name}", "Caindo para a camada {next} · {name}", "Cayendo a la capa {next} · {name}", "Падение на слой {next} · {name}", "坠入第 {next} 层 · {name}"];
export const DESCENT_CORE: L6 = ["Falling to the Core", "Çekirdeğe iniyorsun", "Caindo rumo ao Núcleo", "Cayendo hacia el Núcleo", "Падение к Ядру", "坠向核心"];
export const DESCENT_ABYSS_TITLE: L6 = ["ABYSS DEPTH {depth}", "UÇURUM DERİNLİĞİ {depth}", "PROFUNDIDADE DO ABISMO {depth}", "PROFUNDIDAD DEL ABISMO {depth}", "ГЛУБИНА БЕЗДНЫ {depth}", "深渊深度 {depth}"];
export const DESCENT_ABYSS_NEXT: L6 = ["Deeper than anyone has gone", "Kimsenin inmediği kadar derin", "Mais fundo do que alguém já foi", "Más hondo de lo que nadie ha llegado", "Глубже, чем кто-либо спускался", "比任何人到过的都更深"];
/** Small ARIA line under the fall after a lost boss fight. */
export const DESCENT_LOSS_ARIA: L6 = ["Barely made it through. We're still falling.", "Zar zor geçtik. Ama hâlâ düşüyoruz.", "Passamos por um triz. Ainda estamos caindo.", "Pasamos por los pelos. Seguimos cayendo.", "Едва прорвались. Мы всё ещё падаем.", "险些没过去。我们还在下坠。"];

// ---- Chapter boss intros (BossEncounter, layers 10/20/30/40/50) ----
export const CHAPTER_BOSS_TAG: L6 = ["CHAPTER {n} BOSS", "BÖLÜM {n} BOSSU", "CHEFE DO CAPÍTULO {n}", "JEFE DEL CAPÍTULO {n}", "БОСС ГЛАВЫ {n}", "第 {n} 章首领"];
/** Index = chapter number - 1. */
export const CHAPTER_BOSS_INTROS: L6[] = [
  ["The Edge Warden guards the whole Surface Grid. Break it and we vanish.", "Kenar Bekçisi bütün Yüzey Ağı'nı korur. Onu kır, gözden kaybolalım.", "O Guardião da Borda vigia toda a Rede de Superfície. Quebre-o e sumimos.", "El Guardián del Borde vigila toda la Red Superficial. Rómpelo y desaparecemos.", "Страж периметра охраняет всю Поверхностную сеть. Сломай его — и мы исчезнем.", "边缘守卫看守着整个表层网络。击破它，我们就能消失。"],
  ["Broker Prime owns every secret in the Deep Net. Including where we are.", "Baş Komisyoncu Derin Ağ'daki her sırrın sahibi. Nerede olduğumuz da dahil.", "O Corretor Supremo tem todos os segredos da Rede Profunda. Inclusive onde estamos.", "El Corredor Supremo posee cada secreto de la Red Profunda. Incluso dónde estamos.", "Главному брокеру принадлежат все секреты Глубинной сети. Включая то, где мы.", "首席掮客掌握深网里的每一个秘密。包括我们在哪儿。"],
  ["The Blackout Engine shuts down anything it touches. Hit it first.", "Karartma Motoru dokunduğu her şeyi kapatır. İlk sen vur.", "O Motor do Apagão desliga tudo o que toca. Bata primeiro.", "El Motor del Apagón apaga todo lo que toca. Golpea primero.", "Машина блэкаута отключает всё, к чему прикоснётся. Бей на опережение.", "断电引擎碰到什么就关掉什么。先下手为强。"],
  ["The Shell Sentinel is the Core's last wall. It has been waiting for me.", "Kabuk Nöbetçisi Çekirdeğin son duvarı. Beni bekliyordu.", "A Sentinela da Casca é o último muro do Núcleo. Ela estava me esperando.", "El Centinela de la Coraza es el último muro del Núcleo. Me estaba esperando.", "Часовой оболочки — последняя стена Ядра. Он ждал меня.", "外壳哨兵是核心的最后一道墙。它一直在等我。"],
  ["The Architect built all fifty layers. It built me, too.", "Mimar elli katmanın hepsini yaptı. Beni de.", "O Arquiteto construiu as cinquenta camadas. E me construiu também.", "El Arquitecto construyó las cincuenta capas. Y también a mí.", "Архитектор построил все пятьдесят слоёв. И меня тоже.", "架构师建造了全部五十层。也建造了我。"],
];
/** Subtitle of every regular boss under the flag: "Layer 7 · Ad Exchange". */
export const BOSS_LAYER_LINE: L6 = ["Layer {layer} · {name}", "Katman {layer} · {name}", "Camada {layer} · {name}", "Capa {layer} · {name}", "Слой {layer} · {name}", "第 {layer} 层 · {name}"];
export const BOSS_VICTORY_TITLE: L6 = ["LAYER BROKEN!", "KATMAN KIRILDI!", "CAMADA ROMPIDA!", "¡CAPA ROTA!", "СЛОЙ ПРОБИТ!", "层已突破！"];
export const BOSS_VICTORY_NEXT: L6 = ["Next: layer {next} · {name}", "Sıradaki: katman {next} · {name}", "Próxima: camada {next} · {name}", "Siguiente: capa {next} · {name}", "Далее: слой {next} · {name}", "下一层：第 {next} 层 · {name}"];
export const BOSS_VICTORY_NEXT_CORE: L6 = ["Next: the Core", "Sıradaki: Çekirdek", "Próximo: o Núcleo", "Siguiente: el Núcleo", "Далее: Ядро", "下一站：核心"];
export const BOSS_DEFEAT_SHORT: L6 = ["The layer still breaks, no loot box", "Katman yine kırılır, ganimet kutusu yok", "A camada cai igual, sem caixa de recompensa", "La capa se rompe igual, sin caja de botín", "Слой всё равно пробит, без лутбокса", "层仍会被突破，但没有战利品箱"];
export const BOSS_DEFEAT_NOTE: L6 = ["The layer still breaks, but there is no loot box.", "Katman yine kırılır, ama ganimet kutusu yok.", "A camada cai mesmo assim, mas não há caixa de recompensa.", "La capa se rompe igual, pero no hay caja de botín.", "Слой всё равно будет пробит, но без лутбокса.", "层仍会被突破，但没有战利品箱。"];

// ---- Demo end screen under the flag ----
export const DEMO_END_LAYERS: L6 = [
  "Layers broken: {n} / 50. ARIA is still down there. The descent goes on in the full game:",
  "Kırılan katman: {n} / 50. ARIA hâlâ aşağıda. İniş tam sürümde sürüyor:",
  "Camadas rompidas: {n} / 50. A ARIA ainda está lá embaixo. A descida continua no jogo completo:",
  "Capas rotas: {n} / 50. ARIA sigue ahí abajo. El descenso continúa en el juego completo:",
  "Пробито слоёв: {n} / 50. ARIA всё ещё там, внизу. Спуск продолжается в полной версии:",
  "已突破层数：{n} / 50。ARIA 还在下面。完整版中，下潜仍在继续：",
];
export const DEMO_END_FIRST_FEATURE: L6 = [
  "45 more layers, 5 chapter bosses, the Core and the Abyss below it",
  "45 katman daha, 5 bölüm bossu, Çekirdek ve altındaki Uçurum",
  "Mais 45 camadas, 5 chefes de capítulo, o Núcleo e o Abismo abaixo dele",
  "45 capas más, 5 jefes de capítulo, el Núcleo y el Abismo bajo él",
  "Ещё 45 слоёв, 5 боссов глав, Ядро и Бездна под ним",
  "还有 45 层、5 位章节首领、核心以及其下的深渊",
];
