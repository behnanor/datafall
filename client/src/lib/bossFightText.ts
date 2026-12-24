// v1.05: text for the boss fight styles (bossFights.ts). Order of every entry: en, tr, pt-BR, es, ru, zh-CN.
// {n}, {s} and {x} are filled in by the caller.
import type { L6 } from "./bossVariants";
import type { MechStyle } from "./bossFights";

export interface FightStyleText {
  /** Short name shown as a tag on the intro screen and in the battle header. */
  name: L6;
  /** One or two short sentences on the intro screen: what to do. */
  rule: L6;
  /** One line under the arena during the fight. */
  hint: L6;
}

export const FIGHT_STYLE_TEXT: Record<MechStyle | "architect", FightStyleText> = {
  relays: {
    name: ["Shield Relays", "Kalkan Röleleri", "Relés de Escudo", "Relés de Escudo", "Щитовые реле", "护盾中继"],
    rule: [
      "The boss hides behind a shield. Shoot the orbiting relays to drop it, then hit the core for x{x} damage.",
      "Boss bir kalkanın arkasında. Etrafında dönen röleleri vurup kalkanı düşür, sonra çekirdeğe vur: x{x} hasar.",
      "O chefe se esconde atrás de um escudo. Acerte os relés em órbita para derrubá-lo e depois ataque o núcleo para x{x} de dano.",
      "El jefe se esconde tras un escudo. Dispara a los relés que orbitan para tirarlo y luego golpea el núcleo para x{x} de daño.",
      "Босс прячется за щитом. Сбейте вращающиеся реле, чтобы снять щит, затем бейте ядро: x{x} урона.",
      "Boss 躲在护盾后面。击中环绕的中继器让护盾消失，然后攻击核心造成 x{x} 伤害。",
    ],
    hint: [
      "Shoot the relays, then hit the core",
      "Önce röleler, sonra çekirdek",
      "Acerte os relés, depois o núcleo",
      "Primero los relés, luego el núcleo",
      "Сначала реле, потом ядро",
      "先打中继器，再打核心",
    ],
  },
  cipher: {
    name: ["Cipher Lock", "Şifre Kilidi", "Trava Cifrada", "Cerrojo Cifrado", "Шифрозамок", "密码锁"],
    rule: [
      "Heavy armor: clicks only do {n}%. Type the shown keys in order (or click them) to fire a burst of x{x} damage. A wrong key resets the code.",
      "Ağır zırh: tıklamalar sadece %{n} işler. Gösterilen tuşlara sırayla bas (ya da tıkla), x{x} hasarlık bir patlama at. Yanlış tuş kodu sıfırlar.",
      "Blindagem pesada: cliques causam só {n}%. Digite as teclas mostradas em ordem (ou clique nelas) para disparar x{x} de dano. Uma tecla errada reinicia o código.",
      "Blindaje pesado: los clics solo hacen un {n}%. Pulsa las teclas mostradas en orden (o haz clic en ellas) para lanzar x{x} de daño. Una tecla errónea reinicia el código.",
      "Тяжёлая броня: клики наносят лишь {n}%. Нажимайте показанные клавиши по порядку (или кликайте по ним), чтобы нанести x{x} урона. Ошибка сбрасывает код.",
      "重型装甲：点击只造成 {n}% 伤害。按顺序按下显示的按键（或点击它们）释放 x{x} 伤害。按错会重置密码。",
    ],
    hint: [
      "Type the code: A S D F, or click the keys",
      "Kodu yaz: A S D F, ya da tuşlara tıkla",
      "Digite o código: A S D F, ou clique nas teclas",
      "Escribe el código: A S D F, o haz clic en las teclas",
      "Введите код: A S D F или кликайте по клавишам",
      "输入密码：A S D F，或点击按键",
    ],
  },
  purge: {
    name: ["Purge Sweeps", "Temizlik Taraması", "Varredura de Expurgo", "Barrido de Purga", "Зачистка", "清除扫描"],
    rule: [
      "The boss sweeps half of the arena. When a red zone flashes, keep your cursor out of it. A hit costs {s}s and stuns you.",
      "Boss arenanın yarısını tarar. Kırmızı alan yanıp sönünce imlecini oradan çek. Yakalanırsan {s} sn kaybeder ve sersemlersin.",
      "O chefe varre metade da arena. Quando uma zona vermelha piscar, tire o cursor dela. Ser atingido custa {s}s e te atordoa.",
      "El jefe barre media arena. Cuando parpadee una zona roja, saca el cursor de ella. Un impacto cuesta {s}s y te aturde.",
      "Босс зачищает половину арены. Когда мигает красная зона, уведите курсор оттуда. Попадание: -{s}с и оглушение.",
      "Boss 会扫荡半个战场。红色区域闪烁时，把光标移出去。被击中会损失 {s} 秒并被眩晕。",
    ],
    hint: [
      "Keep your cursor out of the red zone",
      "İmleci kırmızı alanın dışında tut",
      "Mantenha o cursor fora da zona vermelha",
      "Mantén el cursor fuera de la zona roja",
      "Держите курсор вне красной зоны",
      "让光标远离红色区域",
    ],
  },
  mirror: {
    name: ["Mirror Nodes", "Ayna Düğümleri", "Nós Espelho", "Nodos Espejo", "Зеркальные узлы", "镜像节点"],
    rule: [
      "Watch the four nodes light up, then click them in the same order. Get it right and the boss is open for x{x} damage.",
      "Dört düğümün yanış sırasını izle, sonra aynı sırayla tıkla. Doğru yaparsan boss açılır: x{x} hasar.",
      "Veja os quatro nós acenderem e clique neles na mesma ordem. Acerte e o chefe fica exposto para x{x} de dano.",
      "Mira cómo se encienden los cuatro nodos y haz clic en el mismo orden. Si aciertas, el jefe queda expuesto a x{x} de daño.",
      "Смотрите, как загораются четыре узла, затем нажмите их в том же порядке. Верно: босс открыт, x{x} урона.",
      "观察四个节点的亮起顺序，然后按相同顺序点击。答对后 Boss 会暴露，承受 x{x} 伤害。",
    ],
    hint: [
      "Watch the order, then repeat it",
      "Sırayı izle, sonra tekrarla",
      "Veja a ordem e repita",
      "Mira el orden y repítelo",
      "Запомните порядок и повторите",
      "记住顺序，然后重复",
    ],
  },
  architect: {
    name: ["All Four Locks", "Dört Kilit Birden", "As Quatro Travas", "Los Cuatro Cerrojos", "Все четыре замка", "四重锁"],
    rule: [
      "The Architect uses every lock you have broken: relays, then the cipher, then purge sweeps, then the mirror nodes. One for each quarter of its HP.",
      "Mimar kırdığın her kilidi kullanır: önce röleler, sonra şifre, sonra temizlik taraması, en son ayna düğümleri. Canının her çeyreğinde biri.",
      "O Arquiteto usa todas as travas que você quebrou: relés, depois a cifra, depois as varreduras, depois os nós espelho. Uma para cada quarto da vida.",
      "El Arquitecto usa todos los cerrojos que has roto: relés, luego el cifrado, luego los barridos y al final los nodos espejo. Uno por cada cuarto de su vida.",
      "Архитектор использует все замки, что вы сломали: реле, шифр, зачистку и зеркальные узлы. По одному на каждую четверть HP.",
      "建筑师会使用你破解过的所有锁：中继器、密码、清除扫描、镜像节点。每四分之一生命换一种。",
    ],
    hint: ["", "", "", "", "", ""],
  },
};

export const FIGHT_TEXT = {
  shieldUp: ["SHIELD UP · relays left: {n}", "KALKAN AÇIK · kalan röle: {n}", "ESCUDO ATIVO · relés restantes: {n}", "ESCUDO ACTIVO · relés restantes: {n}", "ЩИТ АКТИВЕН · реле осталось: {n}", "护盾开启 · 剩余中继器：{n}"] as L6,
  shieldDown: ["SHIELD DOWN {s}s · x{x} damage", "KALKAN DÜŞTÜ {s} sn · x{x} hasar", "ESCUDO CAIU {s}s · x{x} de dano", "ESCUDO CAÍDO {s}s · x{x} de daño", "ЩИТ СНЯТ {s}с · x{x} урона", "护盾消失 {s}秒 · x{x} 伤害"] as L6,
  relay: ["Relay", "Röle", "Relé", "Relé", "Реле", "中继器"] as L6,
  cipherReady: ["CODE · burst x{x}", "KOD · patlama x{x}", "CÓDIGO · rajada x{x}", "CÓDIGO · ráfaga x{x}", "КОД · залп x{x}", "密码 · 爆发 x{x}"] as L6,
  cipherLocked: ["WRONG KEY · code reset", "YANLIŞ TUŞ · kod sıfırlandı", "TECLA ERRADA · código reiniciado", "TECLA ERRÓNEA · código reiniciado", "НЕВЕРНАЯ КЛАВИША · код сброшен", "按键错误 · 密码已重置"] as L6,
  cipherBurst: ["CIPHER BURST!", "ŞİFRE PATLAMASI!", "RAJADA CIFRADA!", "¡RÁFAGA CIFRADA!", "ШИФРОЗАЛП!", "密码爆发！"] as L6,
  purgeWarn: ["PURGE INCOMING", "TARAMA GELİYOR", "EXPURGO A CAMINHO", "PURGA EN CAMINO", "ЗАЧИСТКА!", "清除即将到来"] as L6,
  purgeSafe: ["Next sweep soon", "Sıradaki tarama yakında", "Próxima varredura em breve", "Próximo barrido pronto", "Скоро новая зачистка", "下一次扫描即将到来"] as L6,
  purgeHit: ["CAUGHT! -{s}s", "YAKALANDIN! -{s} sn", "ATINGIDO! -{s}s", "¡ALCANZADO! -{s}s", "ПОПАДАНИЕ! -{s}с", "被击中！-{s}秒"] as L6,
  stunned: ["STUNNED", "SERSEMLEDİN", "ATORDOADO", "ATURDIDO", "ОГЛУШЕНИЕ", "眩晕"] as L6,
  mirrorWatch: ["WATCH THE ORDER", "SIRAYI İZLE", "VEJA A ORDEM", "MIRA EL ORDEN", "ЗАПОМНИТЕ ПОРЯДОК", "记住顺序"] as L6,
  mirrorInput: ["REPEAT IT · {n} left", "TEKRARLA · {n} kaldı", "REPITA · faltam {n}", "REPÍTELO · quedan {n}", "ПОВТОРИТЕ · осталось {n}", "重复顺序 · 剩余 {n}"] as L6,
  mirrorOpen: ["BOSS OPEN {s}s · x{x} damage", "BOSS AÇIK {s} sn · x{x} hasar", "CHEFE EXPOSTO {s}s · x{x} de dano", "JEFE EXPUESTO {s}s · x{x} de daño", "БОСС ОТКРЫТ {s}с · x{x} урона", "BOSS 暴露 {s}秒 · x{x} 伤害"] as L6,
  mirrorWrong: ["WRONG NODE · watch again", "YANLIŞ DÜĞÜM · tekrar izle", "NÓ ERRADO · veja de novo", "NODO ERRÓNEO · mira otra vez", "НЕ ТОТ УЗЕЛ · смотрите снова", "节点错误 · 再看一次"] as L6,
  architectPhase: ["LOCK {n}/4", "KİLİT {n}/4", "TRAVA {n}/4", "CERROJO {n}/4", "ЗАМОК {n}/4", "锁 {n}/4"] as L6,
  newStyle: ["NEW FIGHT", "YENİ DÖVÜŞ", "NOVA LUTA", "NUEVO COMBATE", "НОВЫЙ БОЙ", "新战斗"] as L6,
  // "Let the machines fight" option.
  autoToggle: ["Let the machines fight", "Makineler dövüşsün", "Deixe as máquinas lutarem", "Deja que luchen las máquinas", "Пусть сражаются машины", "让机器去战斗"] as L6,
  autoDesc: [
    "Your rigs fight for you, no clicking. They win, but slower than a good hand fight. Same rewards.",
    "Makinelerin senin yerine dövüşür, tıklaman gerekmez. Kazanırlar ama iyi bir el dövüşünden yavaş. Ödüller aynı.",
    "Suas máquinas lutam por você, sem cliques. Elas vencem, mas mais devagar que uma boa luta manual. Mesmas recompensas.",
    "Tus máquinas luchan por ti, sin clics. Ganan, pero más despacio que un buen combate a mano. Mismas recompensas.",
    "Ваши установки сражаются за вас, без кликов. Они побеждают, но медленнее хорошего ручного боя. Награды те же.",
    "你的机器替你战斗，无需点击。它们会获胜，但比手动打得好时慢。奖励相同。",
  ] as L6,
  autoLocked: [
    "Unlocks after layer 10.",
    "10. katmandan sonra açılır.",
    "Desbloqueia após a camada 10.",
    "Se desbloquea tras la capa 10.",
    "Открывается после слоя 10.",
    "第 10 层之后解锁。",
  ] as L6,
  autoChapterBoss: [
    "Chapter bosses are fought by hand.",
    "Bölüm boss'larıyla elle dövüşülür.",
    "Chefes de capítulo são enfrentados à mão.",
    "Los jefes de capítulo se pelean a mano.",
    "С боссами глав нужно сражаться вручную.",
    "章节首领需要亲手战斗。",
  ] as L6,
  autoRunning: ["MACHINES ARE FIGHTING", "MAKİNELER DÖVÜŞÜYOR", "AS MÁQUINAS ESTÃO LUTANDO", "LAS MÁQUINAS ESTÁN LUCHANDO", "МАШИНЫ СРАЖАЮТСЯ", "机器正在战斗"] as L6,
};
