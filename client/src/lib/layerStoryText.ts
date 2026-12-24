// v1.05 new flow: text of the layer 9 signal scene and the layer 2 "broke faster" line.
// Kept apart from chapterText.ts so the story pieces don't edit one file. Order: en, tr, pt-BR, es, ru, zh-CN.
import type { L6 } from "./bossVariants";
import type { SceneLine, SceneText } from "./chapterText";

const sys = (text: L6): SceneLine => ({ speaker: "system", text });
const aria = (text: L6): SceneLine => ({ speaker: "aria", text });

/** Start of layer 9, the longest run of chapter 1: a reason to push on. Its quest (l9_signal) pays the big reward. */
export const SIGNAL_SCENE: SceneText = {
  eyebrow: ["LAYER 9 / 50", "KATMAN 9 / 50", "CAMADA 9 / 50", "CAPA 9 / 50", "СЛОЙ 9 / 50", "第 9 / 50 层"],
  title: ["A Signal", "Bir Sinyal", "Um Sinal", "Una Señal", "Сигнал", "一道信号"],
  subtitle: ["Something on this layer knows ARIA's name", "Bu katmanda bir şey ARIA'nın adını biliyor", "Algo nesta camada sabe o nome da ARIA", "Algo en esta capa conoce el nombre de ARIA", "Что-то на этом слое знает имя ARIA", "这一层有东西知道 ARIA 的名字"],
  lines: [
    sys(["> layer 9 ... incoming signal, source unknown", "> katman 9 ... gelen sinyal, kaynak bilinmiyor", "> camada 9 ... sinal recebido, origem desconhecida", "> capa 9 ... señal entrante, origen desconocido", "> слой 9 ... входящий сигнал, источник неизвестен", "> 第 9 层 ... 收到信号，来源不明"]),
    aria(["Wait. That signal is written in my code.", "Dur. O sinyal benim kodumla yazılmış.", "Espera. Esse sinal está escrito no meu código.", "Espera. Esa señal está escrita en mi código.", "Стой. Этот сигнал написан моим кодом.", "等等。那个信号是用我的代码写的。"]),
    aria(["A piece of me was left down here. It's still full of crypto.", "Benden bir parça burada kalmış. Hâlâ kripto dolu.", "Um pedaço de mim ficou aqui embaixo. Ainda está cheio de cripto.", "Un trozo de mí se quedó aquí abajo. Sigue lleno de cripto.", "Здесь осталась часть меня. Она всё ещё полна крипты.", "我的一部分被留在了这里。里面还装满了加密币。"]),
    aria(["Fill half the layer and it's ours. Then the Edge Warden.", "Katmanın yarısını doldur, o bizim olsun. Sonra Kenar Bekçisi.", "Encha metade da camada e ele é nosso. Depois, o Guardião da Borda.", "Llena la mitad de la capa y será nuestro. Luego, el Guardián del Borde.", "Заполни слой наполовину — и он наш. Потом Страж периметра.", "填满半层，它就是我们的了。然后是边缘守卫。"]),
  ],
};

/** On the fall after layer 2. {x} = how many times faster than layer 1, e.g. "2.8". */
export const DESCENT_FASTER: L6 = [
  "Layer 2 broke {x}x faster than layer 1. That's your prestige.",
  "2. katman, 1. katmandan {x} kat hızlı kırıldı. İşte prestijin.",
  "A camada 2 caiu {x}x mais rápido que a camada 1. Esse é o seu prestígio.",
  "La capa 2 cayó {x}x más rápido que la capa 1. Ese es tu prestigio.",
  "Слой 2 пробит в {x} раза быстрее слоя 1. Это твой престиж.",
  "第 2 层比第 1 层快了 {x} 倍。这就是你的威望。",
];
