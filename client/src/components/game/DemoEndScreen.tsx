import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import type { Language } from "@/lib/i18n";
import { getBossArt } from "@/lib/uiArt";
import { pick6, type L6 } from "@/lib/bossVariants";
import { DEMO_END_FIRST_FEATURE, DEMO_END_LAYERS } from "@/lib/chapterText";

// v1.03: end screen for the demo build (VITE_DEMO_BUILD=true). Points players to the full game's store page.
export const FULL_GAME_APP_ID = 4291910;

const openFullGameStore = () => {
  const w = window as unknown as { df?: { openStore?: (id: number) => void } };
  if (w.df?.openStore) w.df.openStore(FULL_GAME_APP_ID);
  else window.open(`https://store.steampowered.com/app/${FULL_GAME_APP_ID}/`, "_blank");
};

// v1.05: what the full game adds on top of the demo (which already has the opening, the Skill Tree's first points
// and the Room Grid up to layer 5).
const FEATURES: L6[] = [
  ["50 ascensions, a final boss and an Endless mode", "50 yükseliş, final bossu ve Sonsuz mod", "50 ascensões, um chefe final e o modo Infinito", "50 ascensiones, un jefe final y el modo Infinito", "50 вознесений, финальный босс и бесконечный режим", "50 次飞升、最终首领与无尽模式"],
  ["Boss fights that each play differently: Shield Relays, Cipher Locks, Purge Sweeps, Mirror Nodes", "Her biri farklı oynanan boss dövüşleri: Kalkan Röleleri, Şifre Kilidi, Temizlik Taraması, Ayna Düğümleri", "Lutas de chefe que jogam cada uma de um jeito: Relés de Escudo, Trava Cifrada, Varredura de Expurgo, Nós Espelho", "Combates de jefe que se juegan cada uno a su manera: Relés de Escudo, Cerrojo Cifrado, Barrido de Purga, Nodos Espejo", "Бои с боссами, каждый по-своему: Щитовые реле, Шифрозамок, Зачистка, Зеркальные узлы", "每场都不一样的首领战：护盾中继、密码锁、清除扫描、镜像节点"],
  ["10 challenges with rule-changing perks, plus Weekly and Daily Runs on Steam leaderboards", "Kuralları değiştiren ödüllü 10 meydan okuma, ayrıca Steam sıralamalı Haftalık ve Günlük Turlar", "10 desafios com vantagens que mudam as regras, além de Rodadas Semanais e Diárias com placar na Steam", "10 desafíos con ventajas que cambian las reglas, y Partidas Semanales y Diarias con clasificación en Steam", "10 испытаний с перками, меняющими правила, а также недельные и дневные забеги с рейтингом Steam", "10 个奖励规则改变特性的挑战，以及带 Steam 排行榜的每周与每日挑战赛"],
  ["The full Skill Tree, full automation, Paragon Lab, relics and hundreds of cosmetics", "Tam Yetenek Ağacı, tam otomasyon, Paragon Laboratuvarı, relikler ve yüzlerce kozmetik", "A Árvore de Habilidades completa, automação completa, Laboratório Paragon, relíquias e centenas de cosméticos", "El Árbol de Habilidades completo, automatización completa, Laboratorio Paragon, reliquias y cientos de cosméticos", "Полное дерево навыков, полная автоматизация, лаборатория Paragon, реликвии и сотни косметики", "完整技能树、完整自动化、Paragon 实验室、遗物与数百种外观"],
  ["Your demo progress carries over", "Demo ilerlemen tam sürüme taşınır", "Seu progresso da demo é mantido", "Tu progreso de la demo se conserva", "Прогресс демо сохраняется", "试玩进度可继承"],
];

const DISCORD_URL = "https://discord.com/invite/N4sHghSxuY";
const openUrl = (url: string) => { window.open(url, "_blank"); };

// Like the March demo: the demo ends at its ascension cap; the screen stays (also on relaunch) with store / Discord / quit.
// storyFlow (v1.05 new flow): the same screen told as the descent (layers broken, ARIA still below).
export function DemoEndScreen({ language, ascensions, onQuit, storyFlow = false }: { language: Language; ascensions: number; onQuit: () => void; storyFlow?: boolean }) {
  const features = storyFlow ? [DEMO_END_FIRST_FEATURE, ...FEATURES.slice(1)] : FEATURES;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center df-overlay" data-testid="demo-end-screen">
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="w-[min(560px,92vw)] df-dialog df-c-cyan p-6 text-center">
        <img src={getBossArt("core")} alt="" className="mx-auto -mt-2 mb-1 h-36 w-auto" />
        <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-300/80">DataFall · Demo</p>
        <h2 className="df-dialog-title mt-2 justify-center">
          {pick6(language, ["You reached the end of the demo", "Demonun sonuna ulaştın", "Você chegou ao fim da demo", "Has llegado al final de la demo", "Вы дошли до конца демо", "你已完成试玩内容"])}
        </h2>
        <p className="mt-2 text-base text-slate-200">
          {storyFlow ? pick6(language, DEMO_END_LAYERS).replace("{n}", String(ascensions)) : pick6(language, [`Ascensions done: ${ascensions}. The grid keeps falling in the full game:`, `${ascensions} yükseliş tamamlandı. Tam sürümde ağ düşmeye devam ediyor:`, `Ascensões concluídas: ${ascensions}. A grade continua caindo no jogo completo:`, `Ascensiones completadas: ${ascensions}. La red sigue cayendo en el juego completo:`, `Завершено вознесений: ${ascensions}. В полной версии сеть продолжает падать:`, `已完成 ${ascensions} 次飞升。完整版中网络仍在坠落：`])}
        </p>
        <ul className="df-well mt-4 space-y-2 p-4 text-left text-[15px] text-slate-100">
          {features.map((f, i) => <li key={i} className="flex gap-2"><span className="text-cyan-400">▸</span>{pick6(language, f)}</li>)}
        </ul>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button onClick={openFullGameStore} className="h-11 flex-1 df-btn-main" data-testid="button-demo-store">
            {pick6(language, ["Get the full game on Steam", "Tam sürümü Steam'de al", "Obter o jogo completo na Steam", "Consigue el juego completo en Steam", "Полная версия в Steam", "在 Steam 获取完整版"])}
          </Button>
          <Button variant="outline" onClick={() => openUrl(DISCORD_URL)} className="h-11 px-4" data-testid="button-demo-discord">
            {pick6(language, ["Join Discord", "Discord'a katıl", "Entrar no Discord", "Unirse a Discord", "Discord", "加入 Discord"])}
          </Button>
          <Button variant="ghost" onClick={onQuit} className="h-11 px-4 text-slate-300" data-testid="button-demo-quit">
            {pick6(language, ["Quit", "Çık", "Sair", "Salir", "Выйти", "退出"])}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
