// v1.05 new flow: text of the opening scene (dark terminal -> ARIA -> first click cracks the Core).
// Kept apart from storyText.ts so the opening and the quest/chapter pieces don't edit one file.
// Order in every tuple: en, tr, pt-BR, es, ru, zh-CN. ARIA lines stay short (about 12 words): the player may
// already be clicking.
import type { L6 } from "./bossVariants";

export type OpeningLine = { speaker: "system" | "aria"; text: L6 };

/** Typed one after another on the dark terminal before the first click. */
export const OPENING_BOOT_LINES: OpeningLine[] = [
  { speaker: "system", text: ["> trace 0x00 ... carrier found", "> iz 0x00 ... taşıyıcı bulundu", "> rastreio 0x00 ... portadora encontrada", "> rastreo 0x00 ... portadora encontrada", "> трассировка 0x00 ... несущая найдена", "> 追踪 0x00 ... 发现载波"] },
  { speaker: "aria", text: ["Signal caught... Are you real?", "Sinyal yakalandı... Sen gerçek misin?", "Sinal captado... Você é real?", "Señal captada... ¿Eres real?", "Сигнал пойман... Здесь кто-то есть?", "捕获信号……你是真实的吗？"] },
  { speaker: "aria", text: ["If you are, touch the Core.", "Gerçeksen, Çekirdeğe dokun.", "Se for, toque no Núcleo.", "Si lo eres, toca el Núcleo.", "Если да — коснись Ядра.", "如果是，就触碰核心。"] },
];

/** Pulses under the Core until the first click. */
export const OPENING_CLICK_PROMPT: L6 = ["CLICK", "TIKLA", "CLIQUE", "HAZ CLIC", "ЖМИ", "点击"];

/** Shown while the room lights up after the Core cracks. */
export const OPENING_AFTER_CRACK: L6 = [
  "You're real. Fifty layers to the bottom. Let's go.",
  "Gerçeksin. Dibe elli katman var. Hadi başlayalım.",
  "Você é real. Cinquenta camadas até o fundo. Vamos lá.",
  "Eres real. Cincuenta capas hasta el fondo. Vamos.",
  "Ты здесь. До дна пятьдесят слоёв. Поехали.",
  "你是真实的。到底还有五十层。出发吧。",
];

export const OPENING_SPEAKER: L6 = ["ARIA", "ARIA", "ARIA", "ARIA", "ARIA", "ARIA"];
export const OPENING_SKIP_HINT: L6 = ["Esc: skip", "Esc: atla", "Esc: pular", "Esc: saltar", "Esc: пропустить", "Esc：跳过"];

// Settings > Story
export const OPENING_SETTING_LABEL: L6 = ["Opening on a new game", "Yeni oyunda açılış", "Abertura em um novo jogo", "Introducción en partida nueva", "Вступление в новой игре", "新游戏开场"];
export const OPENING_SETTING_PLAY: L6 = ["Play", "Oynat", "Mostrar", "Mostrar", "Показать", "播放"];
export const OPENING_SETTING_SKIP: L6 = ["Skip", "Atla", "Pular", "Saltar", "Пропустить", "跳过"];
export const OPENING_REPLAY_BUTTON: L6 = ["Watch the story again", "Hikâyeyi baştan izle", "Ver a história de novo", "Ver la historia otra vez", "Посмотреть историю снова", "重看剧情"];
export const OPENING_REPLAY_NOTE: L6 = [
  "Plays the opening now. Chapter scenes show again when you reach them. Your progress stays.",
  "Açılış şimdi oynar. Bölüm sahneleri, o bölüme gelince yeniden çıkar. İlerlemen kalır.",
  "Mostra a abertura agora. As cenas de capítulo voltam quando você chegar nelas. Seu progresso fica.",
  "Muestra la introducción ahora. Las escenas de capítulo vuelven cuando llegues a ellas. Tu progreso se mantiene.",
  "Вступление начнётся сейчас. Сцены глав покажутся снова, когда ты до них дойдёшь. Прогресс сохранится.",
  "立即播放开场。章节场景会在你到达时再次出现。进度不会丢失。",
];
export const STORY_GROUP_TITLE: L6 = ["Story", "Hikâye", "História", "Historia", "История", "剧情"];
