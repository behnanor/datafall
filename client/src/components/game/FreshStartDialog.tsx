import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Language } from "@/lib/i18n";
import { getUiIcon } from "@/lib/uiArt";
import { pick6, type L6 } from "@/lib/bossVariants";

// v1.05: shown once to players whose save is from before v1.05. "Start from zero" keeps the old save in a
// file of its own first (Settings can bring it back); "Continue" keeps playing the save as it is.
const TEXT = {
  kicker: ["DataFall 1.05 · Into the Core", "DataFall 1.05 · Çekirdeğe İniş", "DataFall 1.05 · Rumo ao Núcleo", "DataFall 1.05 · Hacia el Núcleo", "DataFall 1.05 · Спуск к Ядру", "DataFall 1.05 · 坠向核心"],
  title: ["A new story begins", "Yeni bir hikâye başlıyor", "Uma nova história começa", "Comienza una nueva historia", "Начинается новая история", "新的故事开始了"],
  body: [
    "Version 1.05 adds a new story: ARIA, a descent through 50 layers to the Core, chapters and boss fights. You can start it from zero like a new player, or keep playing your save.",
    "1.05 sürümü yeni bir hikâye getiriyor: ARIA, Çekirdeğe kadar 50 katmanlık bir iniş, bölümler ve boss dövüşleri. Yeni bir oyuncu gibi sıfırdan başlayabilir ya da kaydınla oynamaya devam edebilirsin.",
    "A versão 1.05 traz uma nova história: ARIA, uma descida por 50 camadas até o Núcleo, capítulos e lutas contra chefes. Você pode começar do zero como um novo jogador ou continuar com o seu save.",
    "La versión 1.05 trae una nueva historia: ARIA, un descenso de 50 capas hasta el Núcleo, capítulos y combates contra jefes. Puedes empezarla desde cero como un jugador nuevo o seguir con tu partida.",
    "В версии 1.05 появилась новая история: ARIA, спуск через 50 слоёв к Ядру, главы и битвы с боссами. Можно начать её с нуля, как новый игрок, или продолжить со своим сохранением.",
    "1.05 版本带来全新故事：ARIA、穿越 50 层直达核心的下潜、章节与首领战。你可以像新玩家一样从零开始，也可以继续使用现有存档。",
  ],
  yourSave: ["Your save", "Kaydın", "Seu save", "Tu partida", "Ваше сохранение", "你的存档"],
  layer: ["layer {n}", "katman {n}", "camada {n}", "capa {n}", "слой {n}", "第 {n} 层"],
  hours: ["h played", "sa oynandı", "h jogadas", "h jugadas", "ч в игре", "小时游戏时间"],
  fresh: ["Start the new story from zero", "Yeni hikâyeye sıfırdan başla", "Começar a nova história do zero", "Empezar la nueva historia desde cero", "Начать новую историю с нуля", "从零开始新故事"],
  freshNote: [
    "Your save is copied to a safe file first. You can bring it back any time in Settings.",
    "Kaydın önce güvenli bir dosyaya kopyalanır. İstediğin zaman Ayarlar'dan geri getirebilirsin.",
    "Seu save é copiado para um arquivo seguro antes. Você pode recuperá-lo quando quiser em Configurações.",
    "Tu partida se copia antes a un archivo seguro. Puedes recuperarla cuando quieras en Ajustes.",
    "Сначала сохранение копируется в отдельный файл. Его можно вернуть в любой момент в Настройках.",
    "你的存档会先复制到一个安全文件中，之后随时可以在设置里恢复。",
  ],
  keep: ["Continue with my save", "Kaydımla devam et", "Continuar com meu save", "Continuar con mi partida", "Продолжить со своим сохранением", "继续使用我的存档"],
  keepNote: [
    "All your progress stays. The new story picks up at your layer.",
    "Tüm ilerlemen kalır. Yeni hikâye bulunduğun katmandan devam eder.",
    "Todo o seu progresso fica. A nova história continua a partir da sua camada.",
    "Conservas todo tu progreso. La nueva historia sigue desde tu capa.",
    "Весь прогресс сохраняется. Новая история продолжится с вашего слоя.",
    "所有进度都会保留，新故事从你当前所在的层继续。",
  ],
  achievements: [
    "Steam achievements you already earned stay unlocked either way.",
    "Kazandığın Steam başarımları her iki durumda da açık kalır.",
    "As conquistas Steam que você já ganhou continuam desbloqueadas em ambos os casos.",
    "Los logros de Steam que ya conseguiste siguen desbloqueados en ambos casos.",
    "Уже полученные достижения Steam останутся в любом случае.",
    "无论选择哪一项，已获得的 Steam 成就都会保留。",
  ],
  confirmTitle: ["Start from zero?", "Sıfırdan başlansın mı?", "Começar do zero?", "¿Empezar desde cero?", "Начать с нуля?", "从零开始？"],
  confirmBody: [
    "Your current save is kept in a separate file, then a new game starts with the opening. To go back to it later: Settings > Bring back my old save.",
    "Mevcut kaydın ayrı bir dosyada saklanır, sonra açılış sahnesiyle yeni bir oyun başlar. Daha sonra geri dönmek için: Ayarlar > Eski kaydımı geri getir.",
    "Seu save atual fica guardado em um arquivo separado e um novo jogo começa com a abertura. Para voltar a ele depois: Configurações > Recuperar meu save antigo.",
    "Tu partida actual se guarda en un archivo aparte y empieza una nueva con la introducción. Para volver a ella más tarde: Ajustes > Recuperar mi partida anterior.",
    "Текущее сохранение будет храниться в отдельном файле, затем начнётся новая игра со вступления. Чтобы вернуться к нему позже: Настройки > Вернуть старое сохранение.",
    "当前存档会保存在单独的文件中，然后从开场开始新游戏。之后想回去：设置 > 恢复旧存档。",
  ],
  confirm: ["Yes, start fresh", "Evet, sıfırdan başla", "Sim, começar do zero", "Sí, empezar de cero", "Да, начать заново", "是，重新开始"],
  back: ["Back", "Geri", "Voltar", "Volver", "Назад", "返回"],
  failed: [
    "Your save could not be copied, so nothing was reset. Try again, or continue with your save.",
    "Kaydın kopyalanamadı, bu yüzden hiçbir şey sıfırlanmadı. Tekrar dene ya da kaydınla devam et.",
    "Não foi possível copiar o seu save, então nada foi apagado. Tente de novo ou continue com o seu save.",
    "No se pudo copiar tu partida, así que no se reinició nada. Inténtalo de nuevo o sigue con tu partida.",
    "Не удалось скопировать сохранение, поэтому ничего не сброшено. Попробуйте снова или продолжите со своим сохранением.",
    "无法复制你的存档，因此没有重置任何内容。请重试，或继续使用你的存档。",
  ],
} satisfies Record<string, L6>;

export function FreshStartDialog({
  language,
  ascensions,
  playSeconds,
  onStartFresh,
  onContinue,
}: {
  language: Language;
  ascensions: number;
  playSeconds: number;
  onStartFresh: () => Promise<boolean>;
  onContinue: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const hours = Math.max(0, playSeconds) / 3600;

  const startFresh = async () => {
    setBusy(true);
    setFailed(false);
    const ok = await onStartFresh();
    if (!ok) {
      setBusy(false);
      setFailed(true);
      setConfirming(false);
    }
  };

  return (
    // pointer-events-auto: stays clickable even if a Radix dialog behind it locked the body.
    <div className="pointer-events-auto fixed inset-0 z-[210] flex items-center justify-center df-overlay" data-testid="fresh-start-dialog">
      <div className="w-[min(600px,92vw)] df-dialog df-c-cyan p-6 text-center">
        <img src={getUiIcon('data')} alt="" className="mx-auto mb-1 h-20 w-20" />
        <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-300/80">{pick6(language, TEXT.kicker)}</p>
        <h2 className="df-dialog-title mt-2 justify-center">{pick6(language, confirming ? TEXT.confirmTitle : TEXT.title)}</h2>
        <p className="mt-3 text-base leading-relaxed text-slate-200">{pick6(language, confirming ? TEXT.confirmBody : TEXT.body)}</p>
        {!confirming && (
          <p className="df-well mx-auto mt-4 w-fit px-4 py-2 text-sm text-slate-300" data-testid="fresh-start-save-summary">
            {pick6(language, TEXT.yourSave)}: <span className="font-semibold text-white">{pick6(language, TEXT.layer).replace('{n}', ascensions.toLocaleString())}</span>
            {hours >= 0.1 && <> · <span className="font-semibold text-white">{hours < 10 ? hours.toFixed(1) : Math.round(hours).toLocaleString()}</span> {pick6(language, TEXT.hours)}</>}
          </p>
        )}
        {failed && <p className="mt-3 text-sm text-red-300" data-testid="fresh-start-failed">{pick6(language, TEXT.failed)}</p>}
        {confirming ? (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="outline" disabled={busy} onClick={() => setConfirming(false)} data-testid="fresh-start-back">{pick6(language, TEXT.back)}</Button>
            <Button className="df-btn-main" disabled={busy} onClick={() => void startFresh()} data-testid="fresh-start-confirm">{pick6(language, TEXT.confirm)}</Button>
          </div>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button type="button" className="df-panel flex flex-col gap-1 p-4 text-left transition hover:border-cyan-300/70" onClick={() => setConfirming(true)} data-testid="fresh-start-new">
              <span className="text-base font-semibold text-cyan-200">{pick6(language, TEXT.fresh)}</span>
              <span className="text-xs leading-snug text-slate-400">{pick6(language, TEXT.freshNote)}</span>
            </button>
            <button type="button" className="df-panel flex flex-col gap-1 p-4 text-left transition hover:border-emerald-300/70" onClick={onContinue} data-testid="fresh-start-continue">
              <span className="text-base font-semibold text-emerald-200">{pick6(language, TEXT.keep)}</span>
              <span className="text-xs leading-snug text-slate-400">{pick6(language, TEXT.keepNote)}</span>
            </button>
          </div>
        )}
        {!confirming && <p className="mt-4 text-xs text-slate-500">{pick6(language, TEXT.achievements)}</p>}
      </div>
    </div>
  );
}

// Settings > "Bring back my old save" texts (shared with SettingsModal).
export const RESTORE_TEXT = {
  label: ["Save from before 1.05", "1.05 öncesi kayıt", "Save de antes da 1.05", "Partida de antes de la 1.05", "Сохранение до 1.05", "1.05 之前的存档"],
  button: ["Bring back my old save", "Eski kaydımı geri getir", "Recuperar meu save antigo", "Recuperar mi partida anterior", "Вернуть старое сохранение", "恢复旧存档"],
  confirmTitle: ["Bring back your old save?", "Eski kaydın geri getirilsin mi?", "Recuperar seu save antigo?", "¿Recuperar tu partida anterior?", "Вернуть старое сохранение?", "恢复旧存档？"],
  confirmBody: [
    "The game loads your save from before 1.05 (layer {asc}) and restarts. Your current run is replaced, but a copy of it stays in the backups folder.",
    "Oyun 1.05 öncesi kaydını (katman {asc}) yükler ve yeniden başlar. Mevcut oyunun bunun yerine geçer, ama bir kopyası yedekler klasöründe kalır.",
    "O jogo carrega seu save de antes da 1.05 (camada {asc}) e reinicia. Sua partida atual é substituída, mas uma cópia fica na pasta de backups.",
    "El juego carga tu partida de antes de la 1.05 (capa {asc}) y se reinicia. Tu partida actual se sustituye, pero queda una copia en la carpeta de copias.",
    "Игра загрузит сохранение до 1.05 (слой {asc}) и перезапустится. Текущая игра будет заменена, но её копия останется в папке резервных копий.",
    "游戏将加载 1.05 之前的存档（第 {asc} 层）并重新启动。当前进度会被替换，但备份文件夹中会保留一份副本。",
  ],
  confirm: ["Yes, bring it back", "Evet, geri getir", "Sim, recuperar", "Sí, recuperar", "Да, вернуть", "是，恢复"],
  cancel: ["Cancel", "Vazgeç", "Cancelar", "Cancelar", "Отмена", "取消"],
  failed: ["The old save could not be loaded. Nothing was changed.", "Eski kayıt yüklenemedi. Hiçbir şey değişmedi.", "Não foi possível carregar o save antigo. Nada foi alterado.", "No se pudo cargar la partida anterior. No se cambió nada.", "Не удалось загрузить старое сохранение. Ничего не изменено.", "无法加载旧存档，未做任何更改。"],
} satisfies Record<string, L6>;
