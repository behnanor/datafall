import { useEffect, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { BookOpen, LogOut, RotateCcw, SkipForward, Sparkles, X } from 'lucide-react';
import { pick6 } from '@/lib/bossVariants';
import { getUiIcon } from '@/lib/uiArt';
import { Slider } from '@/components/ui/slider';
import { useI18n, type Language } from '@/lib/i18n';
import { FPS_CAP_OPTIONS, getFpsCap, setFpsCap, type FpsCap } from '@/lib/fpsLimiter';
import { canOpenLogsFolder, openLogsFolder } from '@/lib/errorLog';
import { UI_SCALE_OPTIONS, setUiScale, setClickEffectsEnabled, setRoomGraphics, setScreenShakeEnabled, useDisplayPrefs } from '@/lib/displayPrefs';
import { getSkipOpening, setSkipOpening } from '@/lib/openingPrefs';
import { RESTORE_TEXT } from '@/components/game/FreshStartDialog';
import type { KeptSaveInfo } from '@/lib/useGame';
import { OPENING_REPLAY_BUTTON, OPENING_REPLAY_NOTE, OPENING_SETTING_LABEL, OPENING_SETTING_PLAY, OPENING_SETTING_SKIP, STORY_GROUP_TITLE } from '@/lib/openingText';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  masterVolume: boolean;
  onMasterVolumeToggle: () => void;
  musicVolume: number;
  onMusicVolumeChange: (volume: number) => void;
  sfxVolume: number;
  onSfxVolumeChange: (volume: number) => void;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  onSkipTrack?: () => void;
  onQuit: () => void;
  tutorialComplete?: boolean;
  tutorialSkipped?: boolean;
  onSkipTutorial?: () => void;
  onResetTutorial?: () => void;
  onSetFullscreen?: () => void;
  onSetWindowed?: () => void;
  reduceSceneGlow?: boolean;
  onSetReduceSceneGlow?: (reduced: boolean) => void;
  onResetGame?: () => void;
  /** v1.04: reopen the What's new screen. */
  onOpenWhatsNew?: () => void;
  /** v1.05 new flow: set when STORY_FLOW_ENABLED. Replaces the old tutorial buttons with Story settings. */
  storyFlow?: { onReplayOpening: () => void };
  /** v1.05 fresh start: the kept pre-1.05 save, if this player started from zero. */
  keptSave?: KeptSaveInfo | null;
  onRestoreKeptSave?: () => Promise<boolean>;
}

export function SettingsModal({
  isOpen,
  onClose,
  masterVolume,
  onMasterVolumeToggle,
  musicVolume,
  onMusicVolumeChange,
  sfxVolume,
  onSfxVolumeChange,
  isMusicPlaying,
  onToggleMusic,
  onSkipTrack,
  onQuit,
  tutorialComplete,
  tutorialSkipped,
  onSkipTutorial,
  onResetTutorial,
  onSetFullscreen,
  onSetWindowed,
  reduceSceneGlow = false,
  onSetReduceSceneGlow,
  onResetGame,
  onOpenWhatsNew,
  storyFlow,
  keptSave,
  onRestoreKeptSave,
}: SettingsModalProps) {
  const { language, setLanguage, t } = useI18n();
  const [resetArmed, setResetArmed] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreFailed, setRestoreFailed] = useState(false);
  const confirmRestore = async () => {
    if (!onRestoreKeptSave) return;
    setRestoreBusy(true);
    setRestoreFailed(false);
    const ok = await onRestoreKeptSave();
    if (!ok) {
      setRestoreBusy(false);
      setRestoreFailed(true);
      setRestoreConfirmOpen(false);
    }
  };
  const stopPointerEvent = (event: React.PointerEvent | React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const languageOptions = [
    { value: 'tr', label: `TR - ${t('common.turkish')}` },
    { value: 'en', label: `EN - ${t('common.english')}` },
    { value: 'pt-BR', label: `PT-BR - ${t('common.portugueseBrazil')}` },
    { value: 'es', label: `ES - ${t('common.spanish')}` },
    { value: 'ru', label: `RU - ${t('common.russian')}` },
    { value: 'zh-CN', label: `ZH-CN - ${t('common.simplifiedChinese')}` },
  ] as const;
  const reducedGlowLabel =
    language === 'tr'
      ? 'AZALTILMIŞ'
      : language === 'pt-BR'
        ? 'REDUZIDO'
        : language === 'es'
          ? 'REDUCIDO'
          : language === 'ru'
            ? 'СНИЖЕНО'
            : language === 'zh-CN'
              ? '已降低'
              : 'REDUCED';
  const fullGlowLabel =
    language === 'tr'
      ? 'TAM'
      : language === 'pt-BR'
        ? 'COMPLETO'
        : language === 'es'
          ? 'COMPLETO'
          : language === 'ru'
            ? 'ПОЛНОЕ'
            : language === 'zh-CN'
              ? '完整'
              : 'FULL';
  const onOff: Array<[boolean, string]> = [[true, t('common.on')], [false, t('common.off')]];
  useEffect(() => {
    if (!isOpen) {
      setResetArmed(false);
      setResetConfirmOpen(false);
    }
  }, [isOpen]);

  const handleResetData = () => {
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetConfirmOpen(true);
  };

  const confirmResetData = () => {
    onResetGame?.();
    setResetConfirmOpen(false);
    setResetArmed(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onPointerDown={stopPointerEvent}
            onClick={(event) => {
              stopPointerEvent(event);
              onClose();
            }}
            className="df-overlay fixed inset-0 z-[45]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            onPointerDown={stopPointerEvent}
            onClick={(event) => event.stopPropagation()}
            className="fixed left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50"
          >
            <div className="df-dialog df-c-cyan flex max-h-[92vh] w-[min(940px,94vw)] flex-col overflow-hidden p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="df-dialog-title"><img src={getUiIcon('settings')} alt="" draggable={false} />{t('settings.title')}</h2>
                <button type="button" onClick={(event) => { event.stopPropagation(); onClose(); }} className="df-close" aria-label={t('common.close')}><X className="h-4 w-4" /></button>
              </div>

              <div className="-mr-3 grid min-h-0 flex-1 grid-cols-1 items-start gap-4 overflow-y-auto pr-3 md:grid-cols-2">
                <div className="space-y-4">
                  <SettingsGroup title={t('settings.audioSettings')}>
                    <SettingRow label={t('settings.masterVolume')}>
                      <Choice value={masterVolume} options={onOff} onChange={(on) => { if (on !== masterVolume) onMasterVolumeToggle(); }} />
                    </SettingRow>
                    <div className={`space-y-3 ${masterVolume ? '' : 'pointer-events-none opacity-45'}`}>
                      <SettingRow label={t('settings.backgroundMusic')}>
                        <Choice value={isMusicPlaying} options={onOff} onChange={(on) => { if (on !== isMusicPlaying) onToggleMusic(); }} disabled={!masterVolume} />
                      </SettingRow>
                      <VolumeRow label={t('settings.musicVolume')} value={musicVolume} onChange={onMusicVolumeChange} disabled={!masterVolume} />
                      <VolumeRow label={t('settings.sfxVolume')} value={sfxVolume} onChange={onSfxVolumeChange} disabled={!masterVolume} />
                      <Button variant="outline" onClick={onSkipTrack} disabled={!masterVolume || !isMusicPlaying} className="w-full">
                        <SkipForward /> {t('settings.nextTrack')}
                      </Button>
                    </div>
                  </SettingsGroup>

                  <SettingsGroup title={t('settings.languageSettings')}>
                    <Select value={language} onValueChange={(value) => setLanguage(value as typeof language)}>
                      <SelectTrigger className="h-10 w-full border-cyan-500/40 bg-slate-950/70 text-sm text-cyan-50">
                        <SelectValue placeholder={t('settings.languageSettings')} />
                      </SelectTrigger>
                      <SelectContent className="border-cyan-500/40 bg-slate-950 text-cyan-50">
                        {languageOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value} className="text-sm focus:bg-cyan-500/20 focus:text-white">{option.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </SettingsGroup>

                  <SettingsGroup title={storyFlow ? pick6(language, STORY_GROUP_TITLE) : t('common.tutorial')}>
                    {storyFlow ? (
                      <StorySettings language={language} onReplayOpening={storyFlow.onReplayOpening} />
                    ) : !tutorialComplete && !tutorialSkipped ? (
                      <Button variant="outline" onClick={() => { onSkipTutorial?.(); onClose(); }} className="w-full">
                        <SkipForward /> {t('settings.skipTutorial')}
                      </Button>
                    ) : (
                      <>
                        <p className="flex items-center gap-2 text-xs text-slate-300">
                          <BookOpen className="h-4 w-4 text-emerald-400" /> {tutorialSkipped ? t('settings.tutorialStatusSkipped') : t('settings.tutorialStatusComplete')}
                        </p>
                        <Button
                          variant="outline"
                          onClick={() => {
                            if (confirm(t('settings.restartTutorialConfirm'))) {
                              onResetTutorial?.();
                              onClose();
                            }
                          }}
                          className="w-full"
                        >
                          <RotateCcw /> {t('settings.restartTutorial')}
                        </Button>
                      </>
                    )}
                    {onOpenWhatsNew && (
                      <Button variant="outline" onClick={onOpenWhatsNew} className="w-full" data-testid="button-open-whats-new">
                        <Sparkles /> {pick6(language, ["What's new in this version", "Bu sürümde neler yeni", "Novidades desta versão", "Novedades de esta versión", "Что нового в этой версии", "本版本更新内容"])}
                      </Button>
                    )}
                    {keptSave && onRestoreKeptSave && (
                      <div data-testid="kept-save-row">
                        <p className="mb-1 text-[11px] text-slate-400">{pick6(language, RESTORE_TEXT.label)}</p>
                        <Button variant="outline" onClick={() => setRestoreConfirmOpen(true)} className="w-full" data-testid="button-restore-kept-save">
                          <RotateCcw /> {pick6(language, RESTORE_TEXT.button)}
                        </Button>
                        {restoreFailed && <p className="mt-1 text-[11px] text-red-300">{pick6(language, RESTORE_TEXT.failed)}</p>}
                      </div>
                    )}
                  </SettingsGroup>
                </div>

                <SettingsGroup title={t('settings.displaySettings')}>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" onClick={onSetFullscreen}>{t('settings.fullscreen')}</Button>
                    <Button variant="outline" onClick={onSetWindowed}>{t('settings.windowed')}</Button>
                  </div>
                  <DisplayPrefsSelector language={language} onOff={onOff} />
                  <FpsCapSelector language={language} />
                  <div>
                    <SettingRow label={t('settings.disableSceneGlow')}>
                      <Choice value={reduceSceneGlow} options={[[false, fullGlowLabel], [true, reducedGlowLabel]]} onChange={(on) => onSetReduceSceneGlow?.(on)} />
                    </SettingRow>
                    <p className="mt-1 text-[10px] text-slate-400">{t('settings.disableSceneGlowHint')}</p>
                  </div>
                </SettingsGroup>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-700/50 pt-4">
                <div className="mr-auto min-w-0 text-xs text-slate-400">
                  <p>{`DataFall V${__APP_VERSION__}${import.meta.env.VITE_TEST_BUILD === 'true' ? ' TEST' : ''}`} · {t('settings.autoSave')}</p>
                  {canOpenLogsFolder() && (
                  <button
                    type="button"
                    onClick={openLogsFolder}
                    className="text-xs text-slate-400 underline hover:text-white"
                  >
                    {language === 'tr' ? 'Log klasörünü aç' : language === 'pt-BR' ? 'Abrir pasta de logs' : language === 'es' ? 'Abrir carpeta de registros' : language === 'ru' ? 'Открыть папку логов' : language === 'zh-CN' ? '打开日志文件夹' : 'Open log folder'}
                  </button>
                )}
                </div>
                <Button variant="outline" onClick={handleResetData} className={resetArmed ? 'border-red-500/60 bg-red-600/20 text-red-200' : 'text-slate-300'}>
                  <RotateCcw />
                  {resetArmed
                    ? (language === 'tr' ? 'Sıfırlamayı Onayla' : language === 'pt-BR' ? 'Confirmar Reset' : language === 'es' ? 'Confirmar Reinicio' : language === 'ru' ? 'Подтвердить сброс' : language === 'zh-CN' ? '确认重置' : 'Confirm Reset')
                    : (language === 'tr' ? 'Veriyi Sıfırla' : language === 'pt-BR' ? 'Resetar Dados' : language === 'es' ? 'Restablecer Datos' : language === 'ru' ? 'Сбросить данные' : language === 'zh-CN' ? '重置数据' : 'Reset Data')}
                </Button>
                <button type="button" onClick={onQuit} className="df-btn-main h-10 px-5 text-sm">
                  <LogOut className="h-4 w-4" /> {t('settings.saveAndExit')}
                </button>
              </div>
            </div>
          </motion.div>

          <AlertDialog open={restoreConfirmOpen} onOpenChange={(open) => { if (!restoreBusy) setRestoreConfirmOpen(open); }}>
            <AlertDialogContent className="df-dialog df-c-cyan max-w-md" data-testid="restore-kept-save-confirm">
              <AlertDialogHeader>
                <AlertDialogTitle className="df-dialog-title">{pick6(language, RESTORE_TEXT.confirmTitle)}</AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-slate-200">
                  {pick6(language, RESTORE_TEXT.confirmBody).replace('{asc}', (keptSave?.ascensions ?? 0).toLocaleString())}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="text-slate-200" disabled={restoreBusy}>{pick6(language, RESTORE_TEXT.cancel)}</AlertDialogCancel>
                <Button className="df-btn-main" disabled={restoreBusy} onClick={() => void confirmRestore()} data-testid="button-confirm-restore-kept-save">
                  {pick6(language, RESTORE_TEXT.confirm)}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
            <AlertDialogContent className="df-dialog df-c-red max-w-md">
              <AlertDialogHeader>
                <AlertDialogTitle className="df-dialog-title">
                  {language === 'tr' ? 'Tüm veriyi sıfırla?' : language === 'pt-BR' ? 'Resetar todos os dados?' : language === 'es' ? 'Restablecer todos los datos?' : language === 'ru' ? 'Сбросить все данные?' : language === 'zh-CN' ? '重置全部数据？' : 'Reset all data?'}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm text-slate-200">
                  {language === 'tr'
                    ? 'Bu, oyunu en başa döndürür. Tüm kayıtlı veri, yükseltmeler, prestij, kozmetikler ve istatistikler kalıcı olarak silinir. Bu işlem geri alınamaz.'
                    : language === 'pt-BR'
                      ? 'Isso leva o jogo de volta ao inicio. Todos os dados salvos, melhorias, prestigio, cosmeticos e estatisticas serao apagados permanentemente. Esta acao nao pode ser desfeita.'
                      : language === 'es'
                        ? 'Esto devuelve el juego al inicio. Todos los datos guardados, mejoras, prestigio, cosmeticos y estadisticas se borraran permanentemente. Esta accion no se puede deshacer.'
                        : language === 'ru'
                          ? 'Это вернет игру к самому началу. Все сохраненные данные, улучшения, престиж, косметика и статистика будут удалены навсегда. Это действие нельзя отменить.'
                          : language === 'zh-CN'
                            ? '这会将游戏重置到最初状态。所有存档数据、升级、声望、外观和统计都会被永久删除。此操作无法撤销。'
                            : 'This sends the game back to square one. All saved data, upgrades, prestige, cosmetics, and stats will be permanently deleted. This action cannot be undone.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  className="text-slate-200"
                  onClick={() => {
                    setResetConfirmOpen(false);
                    setResetArmed(false);
                  }}
                >
                  {t('common.close')}
                </AlertDialogCancel>
                <AlertDialogAction
                  className="df-btn-main df-c-red"
                  onClick={confirmResetData}
                >
                  {language === 'tr' ? 'Her şeyi sil' : language === 'pt-BR' ? 'Apagar tudo' : language === 'es' ? 'Borrar todo' : language === 'ru' ? 'Удалить все' : language === 'zh-CN' ? '全部删除' : 'Delete everything'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </AnimatePresence>
  );
}

const FPS_LIMIT_LABEL: Record<Language, string> = {
  en: 'FPS Limit (lower = less CPU/GPU)',
  tr: 'FPS Limiti (düşük = daha az CPU/GPU)',
  'pt-BR': 'Limite de FPS (menor = menos CPU/GPU)',
  es: 'Limite de FPS (menor = menos CPU/GPU)',
  ru: 'Лимит FPS (меньше = ниже нагрузка)',
  'zh-CN': '帧率上限（越低越省 CPU/GPU）',
};

const FPS_UNLIMITED_LABEL: Record<Language, string> = {
  en: 'UNLIMITED',
  tr: 'SINIRSIZ',
  'pt-BR': 'ILIMITADO',
  es: 'ILIMITADO',
  ru: 'БЕЗ ЛИМИТА',
  'zh-CN': '不限',
};

// v1.04: text/UI size and click effects on/off (saved per device).
const UI_SCALE_LABEL: Record<Language, string> = {
  en: 'Text & UI size', tr: 'Yazı ve arayüz boyutu', 'pt-BR': 'Tamanho do texto e da interface', es: 'Tamaño de texto e interfaz', ru: 'Размер текста и интерфейса', 'zh-CN': '文字与界面大小',
};
const CLICK_FX_LABEL: Record<Language, string> = {
  en: 'Click effects', tr: 'Tıklama efektleri', 'pt-BR': 'Efeitos de clique', es: 'Efectos de clic', ru: 'Эффекты кликов', 'zh-CN': '点击特效',
};
const SCREEN_SHAKE_LABEL: Record<Language, string> = {
  en: 'Screen shake', tr: 'Ekran sarsıntısı', 'pt-BR': 'Tremor de tela', es: 'Vibración de pantalla', ru: 'Тряска экрана', 'zh-CN': '屏幕震动',
};
const ROOM_GRAPHICS_LABEL: Record<Language, string> = { en: 'Room Graphics', tr: 'Oda Grafikleri', 'pt-BR': 'Gráficos da Sala', es: 'Gráficos de la Sala', ru: 'Графика комнаты', 'zh-CN': '房间画质' };
const ROOM_WEBGL_LABEL: Record<Language, string> = { en: 'New (3D)', tr: 'Yeni (3D)', 'pt-BR': 'Novo (3D)', es: 'Nuevo (3D)', ru: 'Новая (3D)', 'zh-CN': '新版 (3D)' };
const ROOM_CLASSIC_LABEL: Record<Language, string> = { en: 'Classic', tr: 'Klasik', 'pt-BR': 'Clássico', es: 'Clásico', ru: 'Классика', 'zh-CN': '经典' };
function StorySettings({ language, onReplayOpening }: { language: Language; onReplayOpening: () => void }) {
  const [skip, setSkip] = useState(getSkipOpening);
  return (
    <>
      <SettingRow label={pick6(language, OPENING_SETTING_LABEL)}>
        <Choice
          value={skip}
          options={[[false, pick6(language, OPENING_SETTING_PLAY)], [true, pick6(language, OPENING_SETTING_SKIP)]]}
          onChange={(next) => { setSkipOpening(next); setSkip(next); }}
          testId={(on) => `opening-${on ? 'skip' : 'play'}`}
        />
      </SettingRow>
      <Button variant="outline" onClick={onReplayOpening} className="w-full" data-testid="button-replay-story">
        <RotateCcw /> {pick6(language, OPENING_REPLAY_BUTTON)}
      </Button>
      <p className="text-xs text-slate-400">{pick6(language, OPENING_REPLAY_NOTE)}</p>
    </>
  );
}

function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="df-panel space-y-3 p-4">
      <h3 className="df-title">{title}</h3>
      {children}
    </section>
  );
}

function SettingRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0 text-sm text-slate-200">{label}</span>
      <div className="min-w-[150px] shrink-0">{children}</div>
    </div>
  );
}

function Choice<T extends string | number | boolean>({ value, options, onChange, disabled, testId }: {
  value: T;
  options: ReadonlyArray<readonly [T, string]>;
  onChange: (value: T) => void;
  disabled?: boolean;
  testId?: (value: T) => string;
}) {
  return (
    <div className="df-seg">
      {options.map(([option, label]) => (
        <button key={String(option)} type="button" disabled={disabled} data-on={value === option} aria-pressed={value === option} data-testid={testId?.(option)} onClick={() => onChange(option)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function VolumeRow({ label, value, onChange, disabled }: { label: string; value: number; onChange: (value: number) => void; disabled: boolean }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm text-slate-200">
        <span>{label}</span>
        <span className="df-num text-cyan-300">{Math.round(value * 100)}%</span>
      </div>
      <Slider value={[value]} onValueChange={(next) => onChange(next[0])} max={1} step={0.01} disabled={disabled} />
    </div>
  );
}

function DisplayPrefsSelector({ language, onOff }: { language: Language; onOff: Array<[boolean, string]> }) {
  const { uiScale, clickEffects, screenShake, roomGraphics } = useDisplayPrefs();
  const text = (labels: Record<Language, string>) => labels[language] ?? labels.en;
  return (
    <>
      <div className="space-y-1.5">
        <p className="text-sm text-slate-200">{text(UI_SCALE_LABEL)}</p>
        <Choice value={uiScale} options={UI_SCALE_OPTIONS.map((opt) => [opt, `${Math.round(opt * 100)}%`] as const)} onChange={setUiScale} testId={(opt) => `ui-scale-${opt}`} />
      </div>
      <div className="space-y-1.5">
        <p className="text-sm text-slate-200">{text(ROOM_GRAPHICS_LABEL)}</p>
        <Choice value={roomGraphics} options={[['webgl', text(ROOM_WEBGL_LABEL)], ['classic', text(ROOM_CLASSIC_LABEL)]]} onChange={setRoomGraphics} testId={(opt) => `room-graphics-${opt}`} />
      </div>
      <SettingRow label={text(CLICK_FX_LABEL)}>
        <Choice value={clickEffects} options={onOff} onChange={setClickEffectsEnabled} testId={(on) => `click-fx-${on ? 'on' : 'off'}`} />
      </SettingRow>
      <SettingRow label={text(SCREEN_SHAKE_LABEL)}>
        <Choice value={screenShake} options={onOff} onChange={setScreenShakeEnabled} testId={(on) => `screen-shake-${on ? 'on' : 'off'}`} />
      </SettingRow>
    </>
  );
}

function FpsCapSelector({ language }: { language: Language }) {
  const [cap, setCap] = useState<FpsCap>(getFpsCap());
  return (
    <div className="space-y-1.5">
      <p className="text-sm text-slate-200">{FPS_LIMIT_LABEL[language] ?? FPS_LIMIT_LABEL.en}</p>
      <Choice
        value={cap}
        options={FPS_CAP_OPTIONS.map((opt) => [opt, opt === 0 ? (FPS_UNLIMITED_LABEL[language] ?? FPS_UNLIMITED_LABEL.en) : String(opt)] as const)}
        onChange={(opt) => { setFpsCap(opt); setCap(opt); }}
        testId={(opt) => `fps-cap-${opt}`}
      />
    </div>
  );
}
