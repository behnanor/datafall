import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, X } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { pick6 } from "@/lib/bossVariants";
import { DEMO_ASCENSION_LIMIT } from "@/lib/useGame";
import { FULL_GAME_APP_ID } from "./DemoEndScreen";

// v1.03 demo: an always-visible "Get the full game" button, and one gentle reminder when Crypto Mining unlocks.
const REMINDER_KEY = "df_demo_mining_reminder_shown";
const openStore = () => {
  const w = window as unknown as { df?: { openStore?: (id: number) => void } };
  if (w.df?.openStore) w.df.openStore(FULL_GAME_APP_ID);
  else window.open(`https://store.steampowered.com/app/${FULL_GAME_APP_ID}/`, "_blank");
};
const readFlag = () => { try { return localStorage.getItem(REMINDER_KEY) === "1"; } catch { return false; } };
const writeFlag = () => { try { localStorage.setItem(REMINDER_KEY, "1"); } catch { /* ignore */ } };

// hideButton: Settings or a boss screen is open; the button would cover their buttons.
// z-[45] keeps it under every dialog overlay (z-50), so a dialog's buttons are never covered.
// hideReminder: a boss fight or story scene is on screen; the reminder waits until it is over.
// The reminder sits under game windows (z-50) so it never covers a window's buttons (it covered BREACH's), and hides
// by itself after a while.
const REMINDER_AUTO_HIDE_MS = 25000;
export function DemoPrompts({ language, cryptoMiningUnlocked, hideButton = false, hideReminder = false, storyFlow = false }: { language: Language; cryptoMiningUnlocked: boolean; hideButton?: boolean; hideReminder?: boolean; storyFlow?: boolean }) {
  const [showReminder, setShowReminder] = useState(false);
  const [baseline, setBaseline] = useState<boolean | null>(null);

  // Remember the state a few seconds after start (the save has loaded by then), so a save that already had
  // mining does not trigger the reminder.
  const latest = cryptoMiningUnlocked;
  useEffect(() => { const id = setTimeout(() => setBaseline(b => (b === null ? latestRef.current : b)), 4000); return () => clearTimeout(id); }, []);
  const latestRef = useRef(latest);
  latestRef.current = latest;
  useEffect(() => {
    if (baseline === false && cryptoMiningUnlocked && !readFlag()) { writeFlag(); setShowReminder(true); }
  }, [baseline, cryptoMiningUnlocked]);

  const dismiss = () => setShowReminder(false);
  useEffect(() => {
    if (!showReminder) return;
    const id = setTimeout(() => setShowReminder(false), REMINDER_AUTO_HIDE_MS);
    return () => clearTimeout(id);
  }, [showReminder]);
  return (
    <>
      {!hideButton && <button type="button" onClick={openStore} data-testid="button-demo-full-game"
        className="fixed bottom-3 left-1/2 z-[45] -translate-x-1/2 df-btn-main df-c-pink !fixed h-8 gap-1.5 whitespace-nowrap px-4 text-[13px]">
        <ShoppingCart className="h-3.5 w-3.5" />
        {pick6(language, ["Demo · Get the full game", "Demo · Tam oyunu al", "Demo · Jogo completo", "Demo · Juego completo", "Демо · Полная версия", "试玩 · 获取完整版"])}
      </button>}
      <AnimatePresence>
        {showReminder && !hideReminder && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-14 left-1/2 z-[45] w-[min(420px,92vw)] -translate-x-1/2 df-dialog df-c-cyan p-4" data-testid="demo-mining-reminder">
            <button type="button" onClick={dismiss} className="absolute right-2 top-2 text-slate-400 hover:text-white" aria-label="close"><X className="h-4 w-4" /></button>
            <p className="df-dialog-title !text-base">
              {pick6(language, ["Crypto Mining online!", "Kripto Madenciliği açıldı!", "Mineração de Cripto ativa!", "¡Minería de Cripto activa!", "Майнинг крипты запущен!", "加密挖矿已上线！"])}
            </p>
            <p className="mt-1 text-sm text-slate-200">
              {pick6(language, storyFlow
                ? [`The demo runs until layer ${DEMO_ASCENSION_LIMIT}. The full game goes 50 layers down to the Core, then Endless mode, and your demo progress carries over.`, `Demo ${DEMO_ASCENSION_LIMIT}. katmana kadar sürer. Tam oyunda Çekirdek'e kadar 50 katman ve ardından Sonsuz mod var; demo ilerlemen de taşınır.`, `A demo vai até a camada ${DEMO_ASCENSION_LIMIT}. O jogo completo desce 50 camadas até o Núcleo, depois o modo Infinito, e seu progresso é mantido.`, `La demo llega hasta la capa ${DEMO_ASCENSION_LIMIT}. El juego completo baja 50 capas hasta el Núcleo, luego el modo Infinito, y tu progreso se conserva.`, `Демо длится до слоя ${DEMO_ASCENSION_LIMIT}. В полной версии 50 слоёв до Ядра, затем бесконечный режим, а прогресс сохраняется.`, `试玩可进行到第 ${DEMO_ASCENSION_LIMIT} 层。完整版向下 50 层直达核心，之后是无尽模式，且试玩进度可继承。`]
                : [`The demo runs until ascension ${DEMO_ASCENSION_LIMIT}. The full game has 50 ascensions, a final boss, Endless mode, and your demo progress carries over.`, `Demo yükseliş ${DEMO_ASCENSION_LIMIT}'e kadar sürer. Tam oyunda 50 yükseliş, final bossu ve Sonsuz mod var; demo ilerlemen de taşınır.`, `A demo vai até a ascensão ${DEMO_ASCENSION_LIMIT}. O jogo completo tem 50 ascensões, um chefe final e o modo Infinito, e seu progresso é mantido.`, `La demo llega hasta la ascensión ${DEMO_ASCENSION_LIMIT}. El juego completo tiene 50 ascensiones, un jefe final y el modo Infinito, y tu progreso se conserva.`, `Демо длится до вознесения ${DEMO_ASCENSION_LIMIT}. В полной версии 50 вознесений, финальный босс и бесконечный режим, а прогресс сохраняется.`, `试玩可进行到第 ${DEMO_ASCENSION_LIMIT} 次飞升。完整版拥有 50 次飞升、最终首领和无尽模式，且试玩进度可继承。`])}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => { openStore(); dismiss(); }} className="df-btn-main px-3 py-1.5 text-xs">
                {pick6(language, ["View on Steam", "Steam'de gör", "Ver na Steam", "Ver en Steam", "Открыть в Steam", "在 Steam 查看"])}
              </button>
              <button type="button" onClick={dismiss} className="df-btn px-3 py-1.5 text-xs">
                {pick6(language, ["Keep playing", "Oynamaya devam", "Continuar", "Seguir jugando", "Продолжить", "继续游玩"])}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
