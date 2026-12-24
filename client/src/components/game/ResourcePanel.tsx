import { memo, useEffect, useState, type ReactNode } from "react";
import type { PanelReveal } from "@/lib/quests";
import { Resource, ResourceType, formatNumber, Upgrade, getAscensionCost, type PrestigeGainBreakdown, type AutomationSettings, AUTO_BUY_MODES, AUTO_BUY_UNLOCK_ASCENSION, AUTOMATION_UNLOCK_ASCENSION, AUTO_ASCEND_MULTIPLE_OPTIONS, type ChallengeId, type ChallengeState, CHALLENGES, RARITY_ECONOMY, CHALLENGE_UNLOCK_ASCENSION, CHALLENGE_SPRINT_LIMIT_SECONDS, FINALE_UNLOCK_ASCENSION, getEndlessDepth } from "@/lib/useGame";
import { getBoostLines } from "@/lib/gameLocale";

// v1.04: cheapest Nodes cosmetic; above this the Ascend window reminds players to spend their Nodes first.
const COSMETIC_MIN_PRICE = RARITY_ECONOMY.common.price;
import { NextGoal } from "./NextGoal";
import { CurrencyHelp, getCurrencyHelpText } from "./CurrencyHelp";
import { getAbyssBoon, getAbyssBoonName, groupAbyssBoons, ABYSS_BOON_EVERY_DEPTHS, getAbyssBoonPicksEarned, type AbyssBoonId } from "@/lib/abyssBoons";
import { getEndlessTitle, getNextEndlessRewardDepth, getUnlockedAbyssVariants, ABYSS_VARIANT_NAMES, ABYSS_VARIANT_HUES } from "@/lib/endless";
import { BREACH_DIALOG_BODY } from "@/lib/storyText";
import { ECHO_EVERY_DEPTHS, getEchoPrestigeMultiplier, pick6 } from "@/lib/bossVariants";
import { SKILL_TREE_UI, SKILL_TREE_UNLOCK_ASCENSION } from "@/lib/skillTree";

type LocalizedTuple = [en: string, tr: string, pt: string, es: string, ru: string];
const CHALLENGE_TEXT: Record<ChallengeId, { name: LocalizedTuple; rule: LocalizedTuple }> = {
  no_clicks: {
    name: ['Hands Off', 'Eller Uzakta', 'Mãos Livres', 'Manos Fuera', 'Руки прочь'],
    rule: ['Clicks earn nothing. Ascend on production alone.', 'Tıklamalar hiçbir şey kazandırmaz. Sadece üretimle yüksel.', 'Cliques não rendem nada. Ascenda só com produção.', 'Los clics no dan nada. Asciende solo con producción.', 'Клики ничего не дают. Вознеситесь только на производстве.'],
  },
  half_crypto: {
    name: ['Crypto Drought', 'Kripto Kuraklığı', 'Seca de Cripto', 'Sequía de Cripto', 'Криптозасуха'],
    rule: ['All crypto production is halved.', 'Tüm kripto üretimi yarıya iner.', 'Toda a produção de cripto cai pela metade.', 'Toda la producción de cripto se reduce a la mitad.', 'Вся добыча крипты уменьшена вдвое.'],
  },
  sprint: {
    name: ['Overclock Sprint', 'Hız Koşusu', 'Sprint Overclock', 'Sprint Overclock', 'Разгонный спринт'],
    rule: ['Ascend within 30 minutes.', '30 dakika içinde yüksel.', 'Ascenda em até 30 minutos.', 'Asciende en menos de 30 minutos.', 'Вознеситесь за 30 минут.'],
  },
  bare_metal: {
    name: ['Bare Metal', 'Çıplak Metal', 'Metal Puro', 'Metal Desnudo', 'Голое железо'],
    rule: ['Cosmetic and relic bonuses are turned off.', 'Kozmetik ve relik bonusları kapalı.', 'Bônus de cosméticos e relíquias desligados.', 'Bonos de cosméticos y reliquias desactivados.', 'Бонусы косметики и реликвий отключены.'],
  },
};
import type { SteamLeaderboardEntry } from "@/lib/steamIntegration";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ChevronsDown, ChevronsUp, Keyboard, Lock, RotateCcw } from "lucide-react";
import { getUiIcon } from "@/lib/uiArt";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { UpgradePathVisualizer } from "./UpgradePathVisualizer";
import { CurrencyIcon } from "@/components/game/CurrencyIcon";
import { localizeInlineText, useI18n, type Language } from "@/lib/i18n";

interface ResourcePanelProps {
  finaleCompleted?: boolean;
  finaleWeaken?: number;
  abyssVariant?: number;
  onSetAbyssVariant?: (variant: number) => void;
  // v1.04 Endless: Abyss Boons owned / waiting to be picked.
  abyssBoons?: AbyssBoonId[];
  pendingAbyssBoons?: number;
  onOpenAbyssBoons?: () => void;
  echoBonus?: number;
  onStartFinale?: () => void;
  challenges?: ChallengeState;
  onStartChallenge?: (id: ChallengeId) => void;
  onAbandonChallenge?: () => void;
  automation?: AutomationSettings;
  onSetAutomation?: (next: AutomationSettings) => void;
  prestigeBreakdown?: PrestigeGainBreakdown;
  // < 1 when the catch-up assist makes floating pickups appear faster (slow upgrade pace).
  floaterPaceMultiplier?: number;
  resources: Record<ResourceType, Resource>;
  upgrades: Upgrade[];
  onSell: (type: ResourceType, amount: number) => void;
  onSellAll: (type: ResourceType) => void;
  conversionDataCost?: number;
  conversionNodeGain?: number;
  totalCritChance?: number;
  blackMarketUnlocked?: boolean;
  onSettingsClick?: () => void;
  onAchievementsClick?: () => void;
  onStatsClick?: () => void;
  onCosmeticsClick?: () => void;
  achievementCount?: { unlocked: number; total: number };
  unclaimedAchievements?: number;
  elapsedTime?: number;
  prestigeAmount: number;
  onStartBossEncounter: () => void;
  getPrestigeGain: () => number;
  ascensionLevel: number;
  onOpenPrestige: () => void;
  onAscendTutorialStep?: () => void;
  /** Lets the page hold back other pop-ups (tutorial reward) while the Ascend window is open. */
  onAscendDialogOpenChange?: (open: boolean) => void;
  onCryptoRelicsClick?: () => void;
  cryptoRelicShopUnlocked?: boolean;
  cryptoRelicUnlockRequirement?: number;
  onOpenBlackMarket?: () => void;
  blackMarketUnlockRequirement?: number;
  onOpenSkillTree?: () => void;
  /** A Skill Point can be spent right now (shows the badge). */
  canLearnSkill?: boolean;
  onOpenParagonLab?: () => void;
  paragonLabUnlocked?: boolean;
  paragonLabUnlockRequirement?: number;
  tutorialHighlight?: string | null;
  playSound?: (type: any) => void;
  leaderboardEntries?: SteamLeaderboardEntry[];
  leaderboardLoading?: boolean;
  leaderboardError?: string | null;
  leaderboardMyRank?: number | null;
  onRefreshLeaderboard?: () => void;
  onOpenLeaderboard?: () => void;
  /** v1.05 new flow: the quest panel replaces the Next goal card. */
  questPanel?: ReactNode;
  /** v1.05 new flow: BREACH label on the main button, and what stays hidden until earned. */
  storyFlow?: { breachLabel: string; reveal: PanelReveal } | null;
}

function LockNote({ level }: { level: number }) {
  const { language } = useI18n();
  return <em className="flex items-center gap-1"><Lock className="h-3 w-3" />{pick6(language, ['Asc.', 'Yük.', 'Asc.', 'Asc.', 'Возн.', '飞升'])} {level}</em>;
}

/** Menu names are stored in capitals; the tiles use normal writing. */
const sentenceCase = (text: string, language: Language) => {
  const locale = language === 'tr' ? 'tr-TR' : language === 'zh-CN' ? 'zh-CN' : undefined;
  return text.toLocaleLowerCase(locale).replace(/(^|\s)\S/g, letter => letter.toLocaleUpperCase(locale));
};

export const ResourcePanel = memo(function ResourcePanel({
  resources,
  upgrades,
  onSell,
  onSellAll,
  conversionDataCost = 100,
  conversionNodeGain = 1,
  totalCritChance = 0,
  blackMarketUnlocked = false,
  onSettingsClick,
  onAchievementsClick,
  onStatsClick,
  onCosmeticsClick,
  achievementCount = { unlocked: 0, total: 0 },
  unclaimedAchievements = 0,
  elapsedTime = 0,
  prestigeAmount,
  onStartBossEncounter,
  getPrestigeGain,
  prestigeBreakdown,
  floaterPaceMultiplier = 1,
  automation,
  onSetAutomation,
  challenges,
  onStartChallenge,
  onAbandonChallenge,
  finaleCompleted = false,
  finaleWeaken = 0,
  abyssVariant = 0,
  onSetAbyssVariant,
  abyssBoons = [],
  pendingAbyssBoons = 0,
  onOpenAbyssBoons,
  echoBonus = 0,
  onStartFinale,
  ascensionLevel,
  onOpenPrestige,
  onAscendTutorialStep,
  onAscendDialogOpenChange,
  onCryptoRelicsClick,
  cryptoRelicShopUnlocked = false,
  cryptoRelicUnlockRequirement = 5,
  onOpenBlackMarket,
  blackMarketUnlockRequirement = 15,
  onOpenSkillTree,
  canLearnSkill = false,
  onOpenParagonLab,
  paragonLabUnlocked = false,
  paragonLabUnlockRequirement = 25,
  tutorialHighlight,
  playSound,
  leaderboardEntries = [],
  leaderboardLoading = false,
  leaderboardError = null,
  leaderboardMyRank = null,
  onRefreshLeaderboard,
  onOpenLeaderboard,
  questPanel,
  storyFlow = null,
}: ResourcePanelProps) {
  const { language, t } = useI18n();
  const [isAscendDialogOpen, setIsAscendDialogOpen] = useState(false);
  const [armedChallenge, setArmedChallenge] = useState<ChallengeId | null>(null);
  const [isCustomConvertOpen, setIsCustomConvertOpen] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [customError, setCustomError] = useState('');
  const lowerDataLabel = t('common.data').toLowerCase();
  const lowerNodesLabel = t('common.nodes').toLowerCase();
  const formatConversionOutput = (amount: number) => {
    const converted = amount * conversionNodeGain;
    if (Number.isInteger(converted)) return formatNumber(converted);
    return converted.toFixed(2).replace(/\.?0+$/, '');
  };
  const getConversionCost = (amount: number) => conversionDataCost * amount;

  const handleCustomConvert = () => {
    const amount = parseInt(customAmount);
    if (!customAmount || isNaN(amount) || amount <= 0) {
      setCustomError(t('resourcePanel.invalidAmount'));
      return;
    }
    const dataNeeded = getConversionCost(amount);
    if (resources.data.amount < dataNeeded) {
      setCustomError(t('resourcePanel.needData', {
        needed: dataNeeded,
        current: Math.floor(resources.data.amount),
      }));
      return;
    }
    onSell('data', amount);
    setCustomAmount('');
    setCustomError('');
    setIsCustomConvertOpen(false);
  };
  
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };
  
  const prestigeGain = getPrestigeGain();
  const ascensionCost = getAscensionCost(ascensionLevel);
  const canAscend = resources.crypto.amount >= ascensionCost;
  const missingCrypto = Math.max(0, ascensionCost - resources.crypto.amount);
  const isBlackMarketUnlocked = blackMarketUnlocked || ascensionLevel >= blackMarketUnlockRequirement;
  
  useEffect(() => {
    onAscendDialogOpenChange?.(isAscendDialogOpen);
  }, [isAscendDialogOpen, onAscendDialogOpenChange]);

  const handleAscendClick = () => {
    onAscendTutorialStep?.();
    if (canAscend) {
      playSound?.('prestige_realm');
    }
    setIsAscendDialogOpen(true);
  };
  
  const confirmAscend = () => {
    if (!canAscend) return;
    setIsAscendDialogOpen(false);
    onStartBossEncounter();
  };
  
  const fullAutomation = ascensionLevel >= AUTOMATION_UNLOCK_ASCENSION;
  const convertAmounts = [1, 10, 100, 1000];
  const lockedAt = (requirement: number) => t('resourcePanel.unlockAtAscension', { requirement, current: ascensionLevel });
  return (
    <div className="df-side df-side--left w-80 p-3 flex flex-col gap-3 h-full z-10 overflow-y-auto overflow-x-hidden">
      <div className="flex shrink-0 items-center gap-2 px-1 pt-0.5">
        <span className="font-display text-[23px] font-extrabold leading-none tracking-wide text-white" style={{ textShadow: '0 0 18px rgba(34, 211, 238, 0.65)' }}>
          DATA<span className="text-cyan-300">FALL</span>
        </span>
        {ascensionLevel > 0 && (
          <span className="df-badge df-c-violet" title={`${t('resourcePanel.currentAscension')} #${ascensionLevel}`} data-testid="ascension-badge">#{ascensionLevel}</span>
        )}
        <button type="button" onClick={onSettingsClick} aria-label={t('common.settings')} title={t('common.settings')}
          className="ml-auto rounded-lg border border-slate-600/50 bg-slate-950/50 p-0.5 transition hover:border-cyan-300" data-testid="button-settings">
          <img src={getUiIcon('settings')} alt="" className="h-8 w-8" draggable={false} />
        </button>
      </div>

      <div className="df-panel df-c-violet shrink-0 space-y-2.5 p-3">
        {questPanel}
        {!questPanel && !finaleCompleted && <NextGoal language={language} resources={resources} upgrades={upgrades} ascensionLevel={ascensionLevel} />}
        {!questPanel && finaleCompleted && (
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="df-dim">{t('resourcePanel.required')}: <b className="df-num text-white">{formatNumber(ascensionCost)}</b> {t('common.crypto')}</span>
            <span className={`font-semibold ${canAscend ? 'text-emerald-300' : 'text-violet-200/70'}`}>{canAscend ? t('common.ready') : t('common.locked')}</span>
          </div>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleAscendClick}
            data-idle={!canAscend}
            className={`df-btn-main h-12 min-w-0 flex-1 px-2 text-[16px] ${canAscend ? 'ascend-glow' : ''} ${tutorialHighlight === 'ascend_button' ? 'tutorial-highlight' : ''}`}
            data-testid="button-ascend"
          >
            {storyFlow ? <ChevronsDown className="h-6 w-6 shrink-0" strokeWidth={3} /> : <ChevronsUp className="h-6 w-6 shrink-0" strokeWidth={3} />}
            <span className="truncate">{storyFlow ? storyFlow.breachLabel : t('resourcePanel.ascend')}</span>
          </button>
          {(!storyFlow || storyFlow.reveal.prestige) && <button
            type="button"
            className={`df-btn-main df-c-amber h-12 shrink-0 gap-1 px-2.5 text-[17px] ${tutorialHighlight === 'prestige_button' ? 'tutorial-highlight' : ''}`}
            data-idle="true"
            onClick={onOpenPrestige}
            title={`${pick6(language, ['Prestige', 'Prestij', 'Prestígio', 'Prestigio', 'Престиж', '声望'])}: ${getCurrencyHelpText('prestige', language)}`}
            data-testid="button-prestige-menu"
          >
            <img src={getUiIcon('prestige')} alt="" className="h-9 w-9" draggable={false} />
            <span className="text-white">{formatNumber(Math.floor(prestigeAmount))}</span>
          </button>}
        </div>
      </div>

      {(!storyFlow || storyFlow.reveal.convert) && <div className={`df-panel df-c-cyan shrink-0 p-3 ${tutorialHighlight === 'sell_button' ? 'tutorial-highlight' : ''}`}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="df-title">{t('resourcePanel.convertLabel')}</h3>
          <span className="flex items-center gap-1 text-[13px] font-semibold text-slate-200">
            <img src={getUiIcon('data')} alt="" className="h-5 w-5" />{formatNumber(conversionDataCost)}
            <span className="df-dim px-0.5">→</span>
            <img src={getUiIcon('nodes')} alt="" className="h-5 w-5" />{formatConversionOutput(1)}
          </span>
        </div>
        <TooltipProvider>
          <div className={`df-seg df-seg--act ${['convert', 'conversion'].includes(String(tutorialHighlight || '')) ? 'tutorial-highlight' : ''}`}>
            {convertAmounts.map(amount => (
              <Tooltip key={amount}>
                <TooltipTrigger asChild>
                  <button type="button" onClick={() => onSell('data', amount)} disabled={resources.data.amount < getConversionCost(amount)} data-testid={`button-convert-${amount}`}>
                    {amount === 1000 ? '1K' : amount}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="bottom">{`${formatNumber(getConversionCost(amount))} ${lowerDataLabel} → ${formatConversionOutput(amount)} ${lowerNodesLabel}`}</TooltipContent>
              </Tooltip>
            ))}
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="df-c-amber" style={{ flexGrow: 1.4 }} onClick={() => onSellAll('data')} disabled={resources.data.amount < getConversionCost(1)} data-testid="button-convert-all">
                  {t('resourcePanel.convertAll')}
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{`${formatNumber(conversionDataCost)} ${lowerDataLabel} → ${formatConversionOutput(1)} ${lowerNodesLabel}`}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="df-c-green" onClick={() => setIsCustomConvertOpen(true)} aria-label={t('resourcePanel.customAmount')} data-testid="button-convert-custom">
                  <Keyboard className="mx-auto h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{t('resourcePanel.customAmount')}</TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
        {floaterPaceMultiplier < 0.98 && (
          <div className="mt-2 text-[12.5px] text-emerald-300/90" data-testid="catchup-assist">
            {localizeInlineText(language, `Catch-up: floaters x${(1 / floaterPaceMultiplier).toFixed(1)} faster`, `Telafi: yüzenler x${(1 / floaterPaceMultiplier).toFixed(1)} daha hızlı`, `Recuperação: itens x${(1 / floaterPaceMultiplier).toFixed(1)} mais rápidos`, `Recuperación: objetos x${(1 / floaterPaceMultiplier).toFixed(1)} más rápido`, `Догоняющий бонус: бонусы x${(1 / floaterPaceMultiplier).toFixed(1)} быстрее`)}
          </div>
        )}
      </div>}

      <nav className="grid shrink-0 grid-cols-3 gap-1.5">
        {!(storyFlow && ascensionLevel < SKILL_TREE_UNLOCK_ASCENSION) && <button type="button" className="df-tile df-c-green" onClick={onOpenSkillTree} disabled={ascensionLevel < SKILL_TREE_UNLOCK_ASCENSION || !onOpenSkillTree}
          title={ascensionLevel < SKILL_TREE_UNLOCK_ASCENSION ? lockedAt(SKILL_TREE_UNLOCK_ASCENSION) : undefined} data-testid="button-skill-tree">
          <img src={getUiIcon('skill_tree')} alt="" draggable={false} />
          <span>{pick6(language, SKILL_TREE_UI.title)}</span>
          {ascensionLevel < SKILL_TREE_UNLOCK_ASCENSION && <LockNote level={SKILL_TREE_UNLOCK_ASCENSION} />}
          {canLearnSkill && <i className="df-badge not-italic" data-testid="skill-tree-badge">!</i>}
        </button>}
        <button type="button" className={`df-tile df-c-pink ${tutorialHighlight === 'cosmetics_button' ? 'tutorial-highlight' : ''}`} onClick={onCosmeticsClick} data-testid="button-cosmetics">
          <img src={getUiIcon('cosmetics')} alt="" draggable={false} />
          <span>{pick6(language, ['Cosmetics', 'Kozmetik', 'Cosméticos', 'Cosméticos', 'Косметика', '装扮'])}</span>
        </button>
        <button type="button" className="df-tile df-c-amber" onClick={onAchievementsClick} data-testid="button-achievements">
          <img src={getUiIcon('achievements')} alt="" draggable={false} />
          <span>{pick6(language, ['Achievements', 'Başarımlar', 'Conquistas', 'Logros', 'Достижения', '成就'])}</span>
          <em>{achievementCount.unlocked}/{achievementCount.total}</em>
          {unclaimedAchievements > 0 && <i className="df-badge not-italic">{unclaimedAchievements > 9 ? '9+' : unclaimedAchievements}</i>}
        </button>
        {!(storyFlow && !cryptoRelicShopUnlocked) && <button type="button" className="df-tile df-c-red" onClick={onCryptoRelicsClick} disabled={!cryptoRelicShopUnlocked || !onCryptoRelicsClick}
          title={cryptoRelicShopUnlocked ? undefined : lockedAt(cryptoRelicUnlockRequirement)} data-testid="button-crypto-relic-shop">
          <img src={getUiIcon('relic_forge')} alt="" draggable={false} />
          <span>{sentenceCase(t('resourcePanel.relicForge'), language)}</span>
          {!cryptoRelicShopUnlocked && <LockNote level={cryptoRelicUnlockRequirement} />}
        </button>}
        {!(storyFlow && !isBlackMarketUnlocked) && <button type="button" className="df-tile df-c-pink" onClick={onOpenBlackMarket} disabled={!isBlackMarketUnlocked || !onOpenBlackMarket}
          title={isBlackMarketUnlocked ? undefined : lockedAt(blackMarketUnlockRequirement)} data-testid="button-black-market-ship">
          <img src={getUiIcon('black_market')} alt="" draggable={false} />
          <span>{sentenceCase(t('resourcePanel.blackMarket'), language)}</span>
          {!isBlackMarketUnlocked && <LockNote level={blackMarketUnlockRequirement} />}
        </button>}
        {!(storyFlow && !paragonLabUnlocked) && <button type="button" className="df-tile df-c-violet" onClick={onOpenParagonLab} disabled={!paragonLabUnlocked || !onOpenParagonLab}
          title={paragonLabUnlocked ? undefined : lockedAt(paragonLabUnlockRequirement)} data-testid="button-paragon-lab">
          <img src={getUiIcon('paragon')} alt="" draggable={false} />
          <span>{sentenceCase(t('resourcePanel.paragonLab'), language)}</span>
          {!paragonLabUnlocked && <LockNote level={paragonLabUnlockRequirement} />}
        </button>}
        {(!storyFlow || storyFlow.reveal.ascensionTiles) && <UpgradePathVisualizer upgrades={upgrades} resources={resources} />}
        {(!storyFlow || storyFlow.reveal.ascensionTiles) && <button type="button" className="df-tile df-c-cyan" onClick={onStatsClick} data-testid="button-stats">
          <img src={getUiIcon('stats')} alt="" draggable={false} />
          <span>{t('common.stats')}</span>
        </button>}
        {(!storyFlow || storyFlow.reveal.ascensionTiles) && <button type="button" className="df-tile df-c-orange" onClick={onOpenLeaderboard} data-testid="button-open-leaderboards">
          <img src={getUiIcon('leaderboard')} alt="" draggable={false} />
          <span>{pick6(language, ['Leaderboard', 'Sıralama', 'Ranking', 'Clasificación', 'Рейтинг', '排行榜'])}</span>
          {leaderboardMyRank !== null && leaderboardMyRank > 0 && <em>#{leaderboardMyRank}</em>}
        </button>}
      </nav>

      {onStartFinale && ascensionLevel >= FINALE_UNLOCK_ASCENSION && !finaleCompleted && (
        <Button onClick={onStartFinale} className="df-btn-main df-c-orange w-full h-12 shrink-0 text-[16px]" data-testid="button-breach-core">
          {localizeInlineText(language, 'BREACH THE CORE', 'ÇEKİRDEĞE SIZ', 'INVADIR O NÚCLEO', 'ROMPER EL NÚCLEO', 'ВЗЛОМАТЬ ЯДРО')}
          {finaleWeaken > 0 && <span className="ml-2 text-[10px] font-mono opacity-90">({localizeInlineText(language, 'Core weakened', 'Çekirdek zayıfladı', 'Núcleo enfraquecido', 'Núcleo debilitado', 'Ядро ослаблено')}: -{Math.round(finaleWeaken * 100)}%)</span>}
        </Button>
      )}
      {finaleCompleted && (
        <div className="df-panel df-c-orange shrink-0 px-3 py-2.5 text-center" data-testid="endless-badge">
          <p className="text-[11px] font-bold uppercase tracking-widest text-orange-300">{localizeInlineText(language, 'Endless mode', 'Sonsuz mod', 'Modo infinito', 'Modo infinito', 'Бесконечный режим')}</p>
          <p className="text-[10px] font-mono text-orange-200/80">{localizeInlineText(language, 'Depth', 'Derinlik', 'Profundidade', 'Profundidad', 'Глубина')}: {getEndlessDepth(ascensionLevel)}</p>
          {(() => {
            const depth = getEndlessDepth(ascensionLevel);
            const title = getEndlessTitle(depth, language);
            const unlocked = getUnlockedAbyssVariants(depth);
            const nextEcho = (Math.floor(depth / ECHO_EVERY_DEPTHS) + 1) * ECHO_EVERY_DEPTHS;
            return (
              <div className="mt-1 space-y-1" data-testid="endless-rewards">
                {title && <p className="text-xs font-bold text-amber-200">{title}</p>}
                <p className="text-[10px] font-mono text-orange-200/70">
                  {pick6(language, ['Next reward', 'Sıradaki ödül', 'Próxima recompensa', 'Siguiente recompensa', 'Следующая награда', '下一个奖励'])}: {getNextEndlessRewardDepth(depth)} · {pick6(language, ['Core Echo', 'Çekirdek Yankısı', 'Eco do Núcleo', 'Eco del Núcleo', 'Эхо Ядра', '核心回响'])}: {nextEcho} (x{getEchoPrestigeMultiplier(nextEcho) + echoBonus})
                </p>
                {onOpenAbyssBoons && (pendingAbyssBoons > 0 ? (
                  <button type="button" onClick={onOpenAbyssBoons} className="df-btn-main df-c-orange mt-1 w-full animate-pulse rounded border border-orange-400 px-2 py-1 text-[11px] font-bold" data-testid="button-abyss-boon">
                    {pick6(language, ['Choose an Abyss Boon', 'Uçurum Lütfu seç', 'Escolher Bênção Abissal', 'Elegir Bendición Abisal', 'Выбрать дар бездны', '选择深渊恩赐'])}{pendingAbyssBoons > 1 ? ` (${pendingAbyssBoons})` : ''}
                  </button>
                ) : (
                  <p className="text-[10px] font-mono text-orange-200/70">
                    {pick6(language, ['Next Abyss Boon', 'Sıradaki Uçurum Lütfu', 'Próxima Bênção Abissal', 'Siguiente Bendición Abisal', 'Следующий дар бездны', '下一项深渊恩赐'])}: {(getAbyssBoonPicksEarned(depth) + 1) * ABYSS_BOON_EVERY_DEPTHS}
                  </p>
                ))}
                {abyssBoons.length > 0 && (
                  <p className="text-[10px] leading-snug text-slate-300" data-testid="abyss-boon-summary">
                    {groupAbyssBoons(abyssBoons).map((g, i) => (
                      <span key={g.id}>{i > 0 ? ' · ' : ''}<span style={{ color: getAbyssBoon(g.id).color }}>{getAbyssBoonName(g.id, language)}</span>{g.count > 1 ? ` x${g.count}` : ''}</span>
                    ))}
                  </p>
                )}
                {unlocked > 0 && onSetAbyssVariant && (
                  <div className="flex flex-wrap justify-center gap-1 pt-1" data-testid="abyss-variants">
                    <button type="button" onClick={() => onSetAbyssVariant(0)} className={`h-5 px-1.5 rounded border text-[9px] font-mono ${abyssVariant === 0 ? 'border-orange-300 text-orange-100' : 'border-slate-600 text-slate-400'}`}>{pick6(language, ['off', 'kapalı', 'desl.', 'apag.', 'выкл', '关'])}</button>
                    {Array.from({ length: unlocked }, (_, i) => (
                      <button key={i} type="button" title={pick6(language, ABYSS_VARIANT_NAMES[i])} onClick={() => onSetAbyssVariant(i + 1)}
                        className={`h-5 w-5 rounded-full border-2 ${abyssVariant === i + 1 ? 'border-white' : 'border-transparent'}`}
                        style={{ background: `hsl(${ABYSS_VARIANT_HUES[i]}, 85%, 55%)` }} />
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}
      {automation && onSetAutomation && !(storyFlow && ascensionLevel < AUTO_BUY_UNLOCK_ASCENSION) && (
        <div className="df-panel df-c-green shrink-0 p-3 space-y-2.5" data-testid="automation-panel">
          <h3 className="df-title">{localizeInlineText(language, 'Automation', 'Otomasyon', 'Automação', 'Automatización', 'Автоматизация')}</h3>
          {ascensionLevel < AUTO_BUY_UNLOCK_ASCENSION ? (
            <p className="text-[10px] font-mono text-slate-400">{localizeInlineText(language, `Unlocks at ascension ${AUTO_BUY_UNLOCK_ASCENSION}`, `Yükseliş ${AUTO_BUY_UNLOCK_ASCENSION} ile açılır`, `Desbloqueia na ascensão ${AUTO_BUY_UNLOCK_ASCENSION}`, `Se desbloquea en la ascensión ${AUTO_BUY_UNLOCK_ASCENSION}`, `Открывается на вознесении ${AUTO_BUY_UNLOCK_ASCENSION}`)}</p>
          ) : (
            <>
              <label className="flex items-center justify-between gap-2 text-[14px] text-slate-100 cursor-pointer">
                <span>{localizeInlineText(language, 'Auto-buy miners & rigs', 'Madenci ve rigleri otomatik al', 'Comprar mineradores e rigs', 'Comprar mineros y rigs', 'Автопокупка майнеров и ригов')}</span>
                <input type="checkbox" className="df-switch" checked={automation.autoBuy} onChange={(e) => onSetAutomation({ ...automation, autoBuy: e.target.checked })} data-testid="toggle-auto-buy" />
              </label>
              {fullAutomation && automation.autoBuy && (
                <div className="flex gap-1" data-testid="auto-buy-modes">
                  {AUTO_BUY_MODES.map(mode => (
                    <button key={mode} type="button" onClick={() => onSetAutomation({ ...automation, autoBuyMode: mode })}
                      className={`flex-1 h-6 rounded border text-[10px] font-mono ${automation.autoBuyMode === mode ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100' : 'border-slate-600 text-slate-400 hover:text-slate-200'}`}>
                      {mode === 'cheapest'
                        ? localizeInlineText(language, 'Cheapest', 'En ucuz', 'Mais barato', 'Más barato', 'Дешёвое')
                        : mode === 'payback'
                          ? localizeInlineText(language, 'Best payback', 'En iyi geri dönüş', 'Melhor retorno', 'Mejor retorno', 'Окупаемость')
                          : localizeInlineText(language, 'Crypto first', 'Önce kripto', 'Cripto primeiro', 'Cripto primero', 'Сначала крипта')}
                    </button>
                  ))}
                </div>
              )}
              {fullAutomation ? (
                <>
                  <label className="flex items-center justify-between gap-2 text-[14px] text-slate-100 cursor-pointer">
                    <span>{localizeInlineText(language, 'Auto-ascend', 'Otomatik yüksel', 'Ascender automaticamente', 'Ascender automáticamente', 'Автовознесение')}</span>
                    <input type="checkbox" className="df-switch" checked={automation.autoAscend} onChange={(e) => onSetAutomation({ ...automation, autoAscend: e.target.checked })} data-testid="toggle-auto-ascend" />
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-slate-400">{localizeInlineText(language, 'at crypto x required', 'gereken kriptonun katı', 'com cripto x necessária', 'con cripto x necesaria', 'при крипте x от нужной')}</span>
                    <div className="flex gap-1">
                      {AUTO_ASCEND_MULTIPLE_OPTIONS.map(multiple => (
                        <button key={multiple} type="button" onClick={() => onSetAutomation({ ...automation, autoAscendMultiple: multiple })} className={`rounded px-1.5 py-0.5 text-[10px] font-mono border ${automation.autoAscendMultiple === multiple ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100' : 'border-slate-600 text-slate-400 hover:text-slate-200'}`} data-testid={`auto-ascend-x${multiple}`}>x{multiple}</button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-[10px] font-mono text-slate-400" data-testid="full-automation-locked">{pick6(language, [`Auto-ascend and buy modes unlock at ascension ${AUTOMATION_UNLOCK_ASCENSION}`, `Otomatik yükselme ve alım modları yükseliş ${AUTOMATION_UNLOCK_ASCENSION} ile açılır`, `Ascensão automática e modos de compra na ascensão ${AUTOMATION_UNLOCK_ASCENSION}`, `Ascensión automática y modos de compra en la ascensión ${AUTOMATION_UNLOCK_ASCENSION}`, `Автовознесение и режимы покупки откроются на вознесении ${AUTOMATION_UNLOCK_ASCENSION}`, `第 ${AUTOMATION_UNLOCK_ASCENSION} 次飞升解锁自动飞升和购买模式`])}</p>
              )}
            </>
          )}
        </div>
      )}

      {challenges && onStartChallenge && onAbandonChallenge && !(storyFlow && ascensionLevel < CHALLENGE_UNLOCK_ASCENSION) && (
        <div className="df-panel df-c-orange shrink-0 p-3 space-y-2.5" data-testid="challenges-panel">
          <h3 className="df-title">{localizeInlineText(language, 'Challenges', 'Meydan Okumalar', 'Desafios', 'Desafíos', 'Испытания')}</h3>
          {ascensionLevel < CHALLENGE_UNLOCK_ASCENSION ? (
            <p className="text-[10px] font-mono text-slate-400">{localizeInlineText(language, `Unlocks at ascension ${CHALLENGE_UNLOCK_ASCENSION}`, `Yükseliş ${CHALLENGE_UNLOCK_ASCENSION} ile açılır`, `Desbloqueia na ascensão ${CHALLENGE_UNLOCK_ASCENSION}`, `Se desbloquea en la ascensión ${CHALLENGE_UNLOCK_ASCENSION}`, `Открывается на вознесении ${CHALLENGE_UNLOCK_ASCENSION}`)}</p>
          ) : (
            <>
              <p className="text-[10px] text-slate-400">{localizeInlineText(language, 'Starting restarts your current run. Ascend during the challenge to complete it.', 'Başlatmak mevcut turu yeniden başlatır. Tamamlamak için meydan okuma sırasında yüksel.', 'Começar reinicia a run atual. Ascenda durante o desafio para concluí-lo.', 'Empezar reinicia la partida actual. Asciende durante el desafío para completarlo.', 'Старт перезапускает текущий забег. Вознеситесь во время испытания, чтобы пройти его.')}</p>
              {CHALLENGES.map(challenge => {
                const text = CHALLENGE_TEXT[challenge.id];
                const done = challenges.completed.includes(challenge.id);
                const active = challenges.active === challenge.id;
                if (ascensionLevel < challenge.unlockAscension && !active && !done) {
                  return (
                    <div key={challenge.id} className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-slate-900/20 px-2 py-1 text-[10px] text-slate-500" data-testid={`challenge-locked-${challenge.id}`}>
                      <span>{localizeInlineText(language, ...text.name)}</span>
                      <span className="font-mono">{pick6(language, [`Ascension ${challenge.unlockAscension}`, `Yükseliş ${challenge.unlockAscension}`, `Ascensão ${challenge.unlockAscension}`, `Ascensión ${challenge.unlockAscension}`, `Вознесение ${challenge.unlockAscension}`, `第 ${challenge.unlockAscension} 次飞升`])}</span>
                    </div>
                  );
                }
                return (
                  <div key={challenge.id} className={`rounded border px-2 py-1.5 ${active ? 'border-orange-400/70 bg-orange-500/10' : done ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-700 bg-slate-900/40'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-100">{localizeInlineText(language, ...text.name)}</span>
                      {done && <span className="text-[10px] font-mono text-emerald-300">✓</span>}
                    </div>
                    <p className="text-[10px] text-slate-400">{localizeInlineText(language, ...text.rule)}</p>
                    <p className="text-[10px] text-emerald-300/90">{localizeInlineText(language, 'Reward', 'Ödül', 'Recompensa', 'Recompensa', 'Награда')}: {getBoostLines(challenge.reward, language).join(', ')}</p>
                    {active ? (
                      <div className="mt-1 flex items-center justify-between gap-2">
                        {challenge.id === 'sprint' && (
                          <span className="text-[10px] font-mono text-orange-200">{formatTime(Math.max(0, CHALLENGE_SPRINT_LIMIT_SECONDS - elapsedTime))}</span>
                        )}
                        <button type="button" onClick={onAbandonChallenge} className="ml-auto rounded border border-red-500/50 px-2 py-0.5 text-[10px] text-red-200 hover:bg-red-500/15" data-testid={`challenge-abandon-${challenge.id}`}>
                          {localizeInlineText(language, 'Abandon', 'Bırak', 'Abandonar', 'Abandonar', 'Сдаться')}
                        </button>
                      </div>
                    ) : !challenges.active && (
                      <button
                        type="button"
                        onClick={() => {
                          if (armedChallenge === challenge.id) { setArmedChallenge(null); onStartChallenge(challenge.id); }
                          else setArmedChallenge(challenge.id);
                        }}
                        className={`mt-1 w-full rounded border px-2 py-0.5 text-[10px] ${armedChallenge === challenge.id ? 'border-orange-400 bg-orange-500/25 text-orange-100' : 'border-slate-600 text-slate-300 hover:bg-slate-800'}`}
                        data-testid={`challenge-start-${challenge.id}`}
                      >
                        {armedChallenge === challenge.id
                          ? localizeInlineText(language, 'Confirm: restart run', 'Onayla: turu yeniden başlat', 'Confirmar: reiniciar run', 'Confirmar: reiniciar partida', 'Подтвердить: перезапуск')
                          : done
                            ? localizeInlineText(language, 'Play again', 'Tekrar oyna', 'Jogar de novo', 'Jugar de nuevo', 'Ещё раз')
                            : localizeInlineText(language, 'Start', 'Başlat', 'Começar', 'Empezar', 'Начать')}
                      </button>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
      <div className="df-dim mt-auto flex shrink-0 justify-between px-1 text-[12.5px]">
        <span>v{__APP_VERSION__}</span>
        <span className="df-num">{formatTime(elapsedTime)}</span>
      </div>

      <Dialog open={isAscendDialogOpen} onOpenChange={setIsAscendDialogOpen}>
        <DialogContent className="df-c-violet max-w-md">
          <DialogHeader>
            <DialogTitle art="ascend">
              {storyFlow ? storyFlow.breachLabel : t('resourcePanel.confirmAscension')}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {storyFlow ? pick6(language, BREACH_DIALOG_BODY) : t('resourcePanel.confirmAscensionBody')}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{t('resourcePanel.currentCrypto')}</span>
                  <span className="font-mono text-lg text-red-400">{formatNumber(resources.crypto.amount)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{t('resourcePanel.requiredCrypto')}</span>
                  <span className="font-mono text-lg text-purple-300">{formatNumber(ascensionCost)}</span>
                </div>
              {!canAscend && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{t('resourcePanel.missing')}</span>
                  <span className="font-mono text-sm text-red-300">{formatNumber(missingCrypto)}</span>
                </div>
              )}
              <div className="border-t border-purple-500/30 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">{t('resourcePanel.prestigeReward')}</span>
                  <span className="font-mono text-2xl text-purple-400 font-bold">
                    {canAscend ? `+${prestigeGain}` : `${t('common.none')} (0)`}
                  </span>
                </div>
                {canAscend && prestigeBreakdown && prestigeBreakdown.total > 0 && (
                  <div className="mt-2 space-y-0.5 text-[10px] font-mono text-purple-200/80" data-testid="ascension-breakdown">
                    <div className="flex justify-between"><span>{localizeInlineText(language, 'Crypto reward', 'Kripto ödülü', 'Recompensa de cripto', 'Recompensa de cripto', 'Награда за крипту')}</span><span>{formatNumber(prestigeBreakdown.base)}</span></div>
                    <div className="flex justify-between"><span>{localizeInlineText(language, 'Veteran bonus', 'Kıdem bonusu', 'Bônus de veterano', 'Bono de veterano', 'Бонус ветерана')}</span><span>x{prestigeBreakdown.veteranMultiplier.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>{localizeInlineText(language, 'Extra crypto bonus', 'Fazla kripto bonusu', 'Bônus de cripto extra', 'Bono de cripto extra', 'Бонус за лишнюю крипту')}</span><span>x{prestigeBreakdown.overshootMultiplier.toFixed(2)}</span></div>
                    <div className="flex justify-between"><span>{localizeInlineText(language, 'Ascension bonus', 'Yükseliş bonusu', 'Bônus de ascensão', 'Bono de ascensión', 'Бонус вознесения')}</span><span>+{formatNumber(prestigeBreakdown.flatBonus)}</span></div>
                    <div className="flex justify-between"><span>{localizeInlineText(language, 'Prestige upgrades', 'Prestij yükseltmeleri', 'Melhorias de prestígio', 'Mejoras de prestigio', 'Улучшения престижа')}</span><span>x{prestigeBreakdown.upgradeMultiplier.toFixed(2)}</span></div>
                    <p className="pt-1 text-cyan-300/70">{localizeInlineText(language, 'Holding 2x the required crypto gives +50% (up to x3).', 'Gerekenin 2 katı kripto +%50 verir (en fazla x3).', 'Ter 2x a cripto necessária dá +50% (até x3).', 'Tener 2x la cripto necesaria da +50% (hasta x3).', 'Вдвое больше нужной крипты даёт +50% (до x3).')}</p>
                  </div>
                )}
              </div>
            </div>
            
            {canAscend && onCosmeticsClick && resources.credits.amount >= COSMETIC_MIN_PRICE && (
              <div className="flex items-center gap-2 rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-2.5" data-testid="ascend-spend-nodes">
                <CurrencyIcon kind="credits" className="h-4 w-4 shrink-0" />
                <p className="flex-1 text-[11px] text-yellow-100">
                  {pick6(language, [
                    `You still have ${formatNumber(Math.floor(resources.credits.amount))} Nodes. They reset now, but cosmetics you buy with them stay forever.`,
                    `Hâlâ ${formatNumber(Math.floor(resources.credits.amount))} Dizin'in var. Şimdi sıfırlanacak, ama onlarla aldığın kozmetikler kalıcı.`,
                    `Você ainda tem ${formatNumber(Math.floor(resources.credits.amount))} Nodes. Eles zeram agora, mas cosméticos comprados com eles ficam para sempre.`,
                    `Aún tienes ${formatNumber(Math.floor(resources.credits.amount))} Nodos. Se reinician ahora, pero los cosméticos que compres con ellos son permanentes.`,
                    `У вас ещё ${formatNumber(Math.floor(resources.credits.amount))} узлов. Сейчас они сгорят, а купленная на них косметика останется навсегда.`,
                    `你还有 ${formatNumber(Math.floor(resources.credits.amount))} 节点。它们将被清零，但用它们购买的装扮会永久保留。`,
                  ])}
                </p>
                <Button size="sm" variant="outline" className="h-7 shrink-0 border-yellow-500/50 px-2 text-[11px] text-yellow-200 hover:bg-yellow-500/20" onClick={() => { setIsAscendDialogOpen(false); onCosmeticsClick(); }} data-testid="ascend-open-cosmetics">
                  {pick6(language, ['Spend first', 'Önce harca', 'Gastar antes', 'Gastar antes', 'Сначала потратить', '先去花掉'])}
                </Button>
              </div>
            )}

            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3">
              <p className="text-xs text-amber-300 font-medium mb-1">{t('resourcePanel.warningReset')}</p>
              <ul className="text-[10px] text-muted-foreground space-y-1">
                <li>- {t('resourcePanel.resetDataNodesCrypto')}</li>
                <li>- {t('resourcePanel.resetUpgrades')}</li>
                <li>- {t('resourcePanel.resetTimer')}</li>
              </ul>
              <p className="text-xs text-emerald-400 mt-2">{t('resourcePanel.keptPrestige')}</p>
              <p className="text-[10px] text-emerald-300/80 mt-1" data-testid="ascend-kept-cosmetics">{pick6(language, ['Also kept: all cosmetics, relics and achievements.', 'Ayrıca kalanlar: tüm kozmetikler, relikler ve başarımlar.', 'Também mantidos: todos os cosméticos, relíquias e conquistas.', 'También se conservan: cosméticos, reliquias y logros.', 'Также сохраняются: вся косметика, реликвии и достижения.', '同样保留：所有装扮、遗物与成就。'])}</p>
              <p className="text-[10px] text-cyan-400/70 mt-1">{t('resourcePanel.moreCryptoTip')}</p>
            </div>
          </div>
          
          <div className="flex gap-3">
            <Button 
              variant="outline" 
              onClick={() => setIsAscendDialogOpen(false)}
              className="flex-1 border-muted-foreground/30"
            >
              {t('common.cancel')}
            </Button>
            <Button 
              onClick={confirmAscend}
              disabled={!canAscend}
              className="df-btn-main df-c-violet flex-1"
              data-testid="button-confirm-ascend"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              {t('resourcePanel.faceFirewall')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isCustomConvertOpen} onOpenChange={setIsCustomConvertOpen}>
        <DialogContent className="df-c-cyan max-w-sm">
          <DialogHeader>
            <DialogTitle art="nodes">
              {t('resourcePanel.customConversion')}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              {t('resourcePanel.customConversionBody')}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-cyan-400 uppercase">{t('resourcePanel.nodesToReceive')}</label>
              <Input
                type="number"
                placeholder={t('resourcePanel.enterAmount')}
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value);
                  setCustomError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleCustomConvert();
                  }
                }}
                className="bg-cyan-500/10 border-cyan-500/40 text-cyan-300 placeholder:text-cyan-600/50 focus:border-cyan-400"
                data-testid="input-custom-convert"
                autoFocus
              />
              {customAmount && (
                <div className="text-xs font-mono text-cyan-400/70">
                  {t('resourcePanel.willCost', { amount: formatNumber(parseInt(customAmount) * 100) })}
                </div>
              )}
            </div>

            {customError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                <p className="text-xs text-red-400">{customError}</p>
              </div>
            )}

            <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">{t('resourcePanel.availableData')}</span>
                <span className="font-mono text-cyan-300">{formatNumber(Math.floor(resources.data.amount))}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setIsCustomConvertOpen(false);
                setCustomAmount('');
                setCustomError('');
              }}
              className="flex-1 border-muted-foreground/30"
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleCustomConvert}
              className="df-btn-main df-c-cyan flex-1"
              data-testid="button-confirm-custom-convert"
            >
              {t('common.convert')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});


