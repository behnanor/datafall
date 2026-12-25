import { Upgrade, ResourceType, Resource, formatNumber, ContractsState } from "@/lib/useGame";
import { ScrollArea } from "@/components/ui/scroll-area";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Lock } from "lucide-react";
import { getResourceIcon, getUpgradeArt } from "@/lib/uiArt";
import { memo, useMemo, useRef, useState, useEffect } from "react";
import { bumpElement, clickJuiceAllowed } from "@/lib/juice";
import { getCheckpointProgress, getCheckpointMultiplier, getEffectiveValue, getAutoSellPlan, type NodeSaleRate } from "@/lib/useGame";
import { progressionText } from "@/lib/progressionText";
import { ContractsTerminal } from "./ContractsTerminal";
import { translate, useI18n, type Language } from "@/lib/i18n";
import { getResourceLabel, getUpgradeCategoryLabel } from "@/lib/gameText";

interface UpgradePanelProps {
  upgrades: Upgrade[];
  resources: Record<ResourceType, Resource>;
  onBuy: (id: string, quantity?: number) => void;
  playSound: (type: 'click' | 'buy_fab' | 'buy_black') => void;
  getUpgradePreview: (upgrade: Upgrade) => string;
  getBulkProductionGain: (upgrade: Upgrade, quantity: number) => number;
  // Global multipliers on machine output (prestige, cosmetics, Paragon...). Cards show real totals with them.
  productionMultipliers?: ProductionMultipliers;
  // Set after the first ascension: buying with too few Nodes sells the missing data automatically.
  autoSellRate?: NodeSaleRate | null;
  selectedBulkOption: 1 | 10 | 100 | 'max';
  onBulkOptionChange: (option: 1 | 10 | 100 | 'max') => void;
  contracts: ContractsState;
  onClaimContractReward: (contractId: string) => void;
  onRefreshContracts: () => void;
  totalCritChance?: number;
  ascensionLevel?: number;
  tutorialHighlight?: string | null;
  activeUpgradeTab?: string;
  onSetActiveUpgradeTab?: (tab: string) => void;
  /** v1.05 new flow: locked tabs are hidden (not shown with a lock) and the Jobs tab is gone (side quests replace it). */
  storyFlow?: boolean;
}

type BuyMode = '1x' | '10x' | '100x' | 'MAX';
type ProductionMultipliers = { data: number; crypto: number };
const NO_MULTIPLIERS: ProductionMultipliers = { data: 1, crypto: 1 };

const CATEGORY_STYLES: Record<string, { accent: string }> = {
  fabrication: { accent: 'df-c-cyan' },
  click_upgrades: { accent: 'df-c-amber' },
  crypto_mining: { accent: 'df-c-red' },
};

const toResourceLabel = (resource: string, language: Language): string => getResourceLabel(resource, language);

const getQuantityForMode = (upgrade: Upgrade, resources: Record<ResourceType, Resource>, buyMode: BuyMode, isOneTimeUnlock: boolean): number => {
  if (isOneTimeUnlock) return 1;
  if (buyMode === '1x') return 1;
  if (buyMode === '10x') return 10;
  if (buyMode === '100x') return 100;
  return calculateMaxAffordable(upgrade, resources);
};

// v1.04: use the game's own per-level value. The old copy here multiplied by 3 per checkpoint, so cards
// promised x9 / x27 / x81 at levels 50 / 75 / 100 while the game gives x5 / x7.5 / x10.
const getEffectiveUpgradeValue = (upgrade: Upgrade, count: number): number =>
  count <= 0 ? 0 : getEffectiveValue({ ...upgrade, count });

// Production machines: every level adds its own output, so the machine's total is the sum of all levels.
const getMachineTotal = (upgrade: Upgrade, count: number): number => {
  let total = 0;
  for (let level = 1; level <= count; level++) total += getEffectiveUpgradeValue(upgrade, level);
  return total;
};

const formatUpgradeEffect = (upgrade: Upgrade, count: number, language: Language, multipliers: ProductionMultipliers = NO_MULTIPLIERS): string => {
  if (upgrade.effect.type === 'unlock') {
    return upgrade.count > 0
      ? translate(language, 'upgradePanel.unlocked')
      : translate(language, 'upgradePanel.unlockCategory', {
          category: getUpgradeCategoryLabel(String(upgrade.effect.unlocksCategory || ''), language),
        });
  }
  if (count <= 0) return translate(language, 'upgradePanel.noBonus');

  const value = getEffectiveUpgradeValue(upgrade, count);
  if (upgrade.effect.type === 'production' && upgrade.effect.resource) {
    // Whole machine output with all bonuses (was: only the newest level, without bonuses).
    const multiplier = upgrade.effect.resource === 'crypto' ? multipliers.crypto : multipliers.data;
    return `+${formatNumber(getMachineTotal(upgrade, count) * multiplier)} ${toResourceLabel(upgrade.effect.resource, language)}/s`;
  }
  if (upgrade.effect.type === 'click') return `+${formatNumber(value)} ${translate(language, 'upgradePanel.clickValue')}`;
  if (upgrade.effect.type === 'click_multiplier') return `+${(value * 100).toFixed(0)}% ${translate(language, 'upgradePanel.clickMultiplier')}`;
  if (upgrade.effect.type === 'crit_chance') return `+${(value * 100).toFixed(1)}% ${translate(language, 'upgradePanel.critChanceValue')}`;
  if (upgrade.effect.type === 'crit_multiplier') return `+${formatNumber(value)}x ${translate(language, 'upgradePanel.critMultiplier')}`;
  return '';
};

const getMissingCostLine = (costs: Record<string, number>, resources: Record<ResourceType, Resource>, language: Language): string | null => {
  const deficits = Object.entries(costs)
    .map(([res, cost]) => {
      const missing = cost - resources[res as ResourceType].amount;
      return { res, missing };
    })
    .filter(x => x.missing > 0);

  if (deficits.length === 0) return null;
  const missingSegments = deficits.map(
    ({ res, missing }) => `${formatNumber(Math.ceil(missing))} ${toResourceLabel(res, language)}`
  );
  return translate(language, 'upgradePanel.needResources', { resources: missingSegments.join(' + ') });
};

const calculateMaxAffordable = (upgrade: Upgrade, resources: Record<ResourceType, Resource>): number => {
  let count = 0;
  let tempResources = { ...resources };
  
  for (let i = 0; i < 10000; i++) {
    let canAfford = true;
    for (const [res, baseCost] of Object.entries(upgrade.baseCost)) {
      const cost = Math.floor((baseCost as number) * Math.pow(upgrade.costMultiplier, upgrade.count + count));
      if (tempResources[res as ResourceType].amount < cost) {
        canAfford = false;
        break;
      }
    }
    if (!canAfford) break;
    
    for (const [res, baseCost] of Object.entries(upgrade.baseCost)) {
      const cost = Math.floor((baseCost as number) * Math.pow(upgrade.costMultiplier, upgrade.count + count));
      tempResources[res as ResourceType] = {
        ...tempResources[res as ResourceType],
        amount: tempResources[res as ResourceType].amount - cost
      };
    }
    count++;
  }
  return Math.max(1, count);
};

const calculateUpgradeCost = (upgrade: Upgrade, quantity: number): Record<string, number> => {
  const costs: Record<string, number> = {};
  for (const [res, amount] of Object.entries(upgrade.baseCost)) {
    let totalCost = 0;
    for (let i = 0; i < quantity; i++) {
      totalCost += Math.floor((amount as number) * Math.pow(upgrade.costMultiplier, upgrade.count + i));
    }
    costs[res] = totalCost;
  }
  return costs;
};

// Shown on an upgrade during the ascension it opens at, until it is bought.
const NEW_LABEL: Partial<Record<Language, string>> = { en: 'New', tr: 'Yeni', 'pt-BR': 'Novo', es: 'Nuevo', ru: 'Новое', 'zh-CN': '新' };

const UpgradeCard = memo(({ upgrade, category, resources, onBuy, getUpgradePreview, buyMode, getBulkProductionGain, language, productionMultipliers = NO_MULTIPLIERS, autoSellRate = null, isNew = false }: {
  productionMultipliers?: ProductionMultipliers;
  autoSellRate?: NodeSaleRate | null;
  upgrade: Upgrade;
  category: string;
  resources: Record<ResourceType, Resource>;
  onBuy: (id: string, quantity?: number) => void;
  getUpgradePreview: (u: Upgrade) => string;
  buyMode: BuyMode;
  getBulkProductionGain: (upgrade: Upgrade, quantity: number) => number;
  language: Language;
  isNew?: boolean;
}) => {
  const isOneTimeUnlock = upgrade.effect?.type === 'unlock';
  const styles = CATEGORY_STYLES[category] ?? CATEGORY_STYLES.fabrication;

  const quantity = useMemo(() => {
    return getQuantityForMode(upgrade, resources, buyMode, isOneTimeUnlock);
  }, [buyMode, isOneTimeUnlock, upgrade, resources]);

  const totalCost = useMemo(() => calculateUpgradeCost(upgrade, quantity), [upgrade, quantity]);
  
  const hasEnough = useMemo(() => Object.entries(totalCost).every(
    ([key, cost]) => resources[key as ResourceType].amount >= cost
  ), [totalCost, resources]);
  // Short on Nodes only? The purchase sells the missing data itself (after the first ascension).
  const autoSell = useMemo(
    () => hasEnough ? null : getAutoSellPlan(totalCost, { data: resources.data.amount, credits: resources.credits.amount }, autoSellRate),
    [hasEnough, totalCost, resources, autoSellRate]
  );
  const canAfford = hasEnough || autoSell !== null;

  const missingCostLine = useMemo(() => getMissingCostLine(totalCost, resources, language), [totalCost, resources, language]);
  const currentEffect = useMemo(() => formatUpgradeEffect(upgrade, upgrade.count, language, productionMultipliers), [upgrade, language, productionMultipliers]);
  const afterBuyEffect = useMemo(() => formatUpgradeEffect(upgrade, upgrade.count + quantity, language, productionMultipliers), [upgrade, quantity, language, productionMultipliers]);
  const bonusMultiplier = upgrade.effect.type === 'production'
    ? (upgrade.effect.resource === 'crypto' ? productionMultipliers.crypto : productionMultipliers.data)
    : 1;

  const checkpointProgress = useMemo(() => getCheckpointProgress(upgrade.count, category), [upgrade.count, category]);
  const progressPercent = (checkpointProgress.current / checkpointProgress.max) * 100;
  const isOnline = upgrade.count > 0;

  // Game feel: the card bumps and flashes on purchase and a "+N" pops up from it.
  const cardRef = useRef<HTMLDivElement>(null);
  const [buyPops, setBuyPops] = useState<{ id: number; n: number }[]>([]);
  useEffect(() => {
    if (buyPops.length === 0) return;
    const timeout = window.setTimeout(() => setBuyPops([]), 700);
    return () => window.clearTimeout(timeout);
  }, [buyPops]);
  const handleBuy = () => {
    onBuy(upgrade.id, quantity);
    if (!clickJuiceAllowed()) return;
    bumpElement(cardRef.current, 1.025, 180);
    cardRef.current?.animate?.([{ filter: 'brightness(1.5)' }, { filter: 'brightness(1)' }], { duration: 260, easing: 'ease-out' });
    if (!isOneTimeUnlock) setBuyPops(prev => [...prev.slice(-3), { id: Date.now() + Math.random(), n: quantity }]);
  };

  const levels = Math.min(100, progressPercent);
  const art = getUpgradeArt(upgrade.id);
  const gain = buyMode !== '1x' && upgrade.effect.type === 'production'
    ? `+${formatNumber(getBulkProductionGain(upgrade, quantity))} ${toResourceLabel(upgrade.effect.resource || '', language)}/s`
    : getUpgradePreview(upgrade).replace(/^\[|\]$/g, '');

  return (
    <div ref={cardRef} className={`relative ${styles.accent}`}>
      {buyPops.map(pop => (
        <span key={pop.id} className="df-buy-pop df-num pointer-events-none absolute right-5 top-2 z-10 text-lg font-bold" style={{ color: 'var(--ac)' }}>
          +{pop.n}
        </span>
      ))}
      <button type="button" className="df-card" data-ready={canAfford} disabled={!canAfford} onClick={handleBuy} data-testid={`upgrade-card-${upgrade.id}`}>
        <div className="flex items-center gap-2">
          {art && <img src={art} alt="" className="df-card-art" draggable={false} />}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <span className="font-display text-[16.5px] font-semibold leading-tight text-white">
                {upgrade.name}
                {isNew && (
                  <span className="ml-1.5 inline-block rounded px-1.5 align-middle text-[10.5px] font-bold uppercase tracking-wide text-black" style={{ background: 'color-mix(in srgb, var(--ac) 75%, #fff)' }} data-testid={`upgrade-new-${upgrade.id}`}>
                    {NEW_LABEL[language] ?? NEW_LABEL.en}
                  </span>
                )}
              </span>
              {!isOneTimeUnlock && (
                <span className="df-num shrink-0 text-right text-[12px] leading-none" style={{ color: 'color-mix(in srgb, var(--ac) 60%, #fff)' }}>
                  {translate(language, 'common.levelShort')} <b className="text-[20px] text-white">{upgrade.count}</b>
                </span>
              )}
            </div>
            {isOnline || isOneTimeUnlock ? (
              <p
                className="mt-1 text-[14px] font-semibold leading-snug"
                style={{ color: 'color-mix(in srgb, var(--ac) 62%, #fff)' }}
                title={bonusMultiplier >= 1.01 ? progressionText(language, 'bonusIncluded', { mult: formatNumber(Number(bonusMultiplier.toFixed(2))) }) : undefined}
              >
                {isOneTimeUnlock ? currentEffect : <>{currentEffect} <span className="df-dim font-normal">→</span> <span className="text-white">{afterBuyEffect}</span></>}
              </p>
            ) : null}
            {!isOnline && !isOneTimeUnlock && <p className="mt-0.5 text-[14px] font-semibold text-emerald-300">{gain}</p>}
            {(!isOnline || isOneTimeUnlock) && <p className="df-dim mt-0.5 text-[13.5px] leading-snug">{upgrade.description}</p>}
            <div className="mt-1.5 flex items-center justify-between gap-2">
          {upgrade.effect.type !== 'unlock' ? (
            <div className="min-w-0 flex-1" title={translate(language, 'upgradePanel.nextMultiplier', { level: checkpointProgress.nextCheckpoint, mult: getCheckpointMultiplier(checkpointProgress.nextCheckpoint, category) })}>
              <div className="df-dim mb-1 flex justify-between text-[12.5px] leading-none">
                <span>{checkpointProgress.current}/{checkpointProgress.max}</span>
                <span className="font-semibold" style={{ color: 'color-mix(in srgb, var(--ac) 70%, #fff)' }}>x{getCheckpointMultiplier(checkpointProgress.nextCheckpoint, category)}</span>
              </div>
              <div className="df-bar"><i style={{ width: `${levels}%` }} /></div>
            </div>
          ) : <span className="flex-1" />}
          <span className="df-price">
            {buyMode !== '1x' && !isOneTimeUnlock && <span className="text-[12px] text-white/70">x{quantity}</span>}
            {Object.entries(totalCost).map(([res, cost]) => (
              <span key={res} data-short={resources[res as ResourceType].amount < cost} title={toResourceLabel(res, language)}>
                <img src={getResourceIcon(res)} alt={toResourceLabel(res, language)} draggable={false} />{formatNumber(cost)}
              </span>
            ))}
          </span>
            </div>
          </div>
        </div>

        {(autoSell || (isOnline && buyMode !== '1x')) && (
          <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[13px] leading-snug">
            <span className="font-semibold text-emerald-300">{isOneTimeUnlock || !isOnline ? '' : gain}</span>
            {autoSell && <span className="text-amber-300/90">{progressionText(language, 'autoSell', { amount: formatNumber(autoSell.dataToSell) })}</span>}
          </div>
        )}
        {!canAfford && missingCostLine && <div className="mt-1.5 text-[13px] leading-snug text-rose-300/90">{missingCostLine}</div>}
      </button>
    </div>
  );
});

UpgradeCard.displayName = 'UpgradeCard';

const UpgradeList = memo(({ category, upgrades, resources, onBuy, getUpgradePreview, buyMode, getBulkProductionGain, language, productionMultipliers, autoSellRate, ascensionLevel = 0 }: { 
  ascensionLevel?: number;
  productionMultipliers?: ProductionMultipliers;
  autoSellRate?: NodeSaleRate | null;
  category: string;
  upgrades: Upgrade[];
  resources: Record<ResourceType, Resource>;
  onBuy: (id: string, quantity?: number) => void;
  getUpgradePreview: (u: Upgrade) => string;
  buyMode: BuyMode;
  getBulkProductionGain: (upgrade: Upgrade, quantity: number) => number;
  language: Language;
}) => {
  const filteredUpgrades = useMemo(() => 
    upgrades.filter(u => u.category === category && !(u.effect.type === 'unlock' && u.count > 0)),
    [upgrades, category]
  );

  return (
    <div className="space-y-2 px-3 pb-4 pt-3">
      {filteredUpgrades.map((upgrade) => (
        <UpgradeCard
          key={upgrade.id}
          upgrade={upgrade}
          category={category}
          resources={resources}
          onBuy={onBuy}
          getUpgradePreview={getUpgradePreview}
          buyMode={buyMode}
          getBulkProductionGain={getBulkProductionGain}
          language={language}
          productionMultipliers={productionMultipliers}
          autoSellRate={autoSellRate}
          isNew={(upgrade.requiredAscensions ?? 0) > 0 && upgrade.requiredAscensions === ascensionLevel && upgrade.count === 0}
        />
      ))}
    </div>
  );
});

UpgradeList.displayName = 'UpgradeList';

export const UpgradePanel = memo(function UpgradePanel({ upgrades: allUpgrades, resources, onBuy, playSound, getUpgradePreview, getBulkProductionGain, productionMultipliers, autoSellRate, selectedBulkOption, onBulkOptionChange, contracts, onClaimContractReward, onRefreshContracts, totalCritChance = 0, ascensionLevel = 0, tutorialHighlight, activeUpgradeTab = 'fabrication', onSetActiveUpgradeTab, storyFlow = false }: UpgradePanelProps) {
  // v1.05 new flow: the Click and Mining tabs open by themselves (lib/firstHour.ts), so their unlock cards are not sold.
  const upgrades = useMemo(
    () => (storyFlow ? allUpgrades.filter(u => !(u.effect.type === 'unlock' && u.count === 0)) : allUpgrades),
    [allUpgrades, storyFlow],
  );
  const { t, language } = useI18n();
  const buyMode: BuyMode = selectedBulkOption === 1 ? '1x' : selectedBulkOption === 10 ? '10x' : selectedBulkOption === 100 ? '100x' : 'MAX';
  const clickUnlocked = (upgrades.find(u => u.id === 'unlock_click_upgrades')?.count ?? 0) > 0;
  const cryptoMiningUnlocked = (upgrades.find(u => u.id === 'unlock_crypto_mining')?.count ?? 0) > 0;
  const totalUpgrades = upgrades.reduce((sum, u) => sum + u.count, 0);
  const jobsUnlocked = clickUnlocked && totalUpgrades >= 10;
  const completedContracts = contracts.activeContracts.filter(c => c.status === 'completed').length;
  const zeroDay = upgrades.find(u => u.id === 'zero_day');
  const exploitFinder = upgrades.find(u => u.id === 'exploit_finder');
  const hasZeroDay = zeroDay && zeroDay.count > 0;
  const hasExploitFinder = exploitFinder && exploitFinder.count > 0;
  const showCritChance = ascensionLevel > 0 || hasZeroDay || hasExploitFinder;
  // Overclock-tier upgrades stay hidden until their ascension requirement is met.
  const unlockedUpgrades = useMemo(
    () => upgrades.filter(u => (u.requiredAscensions ?? 0) <= ascensionLevel),
    [upgrades, ascensionLevel]
  );
  const visibleUpgrades = useMemo(
    () => upgrades.filter(u => u.category === activeUpgradeTab && !(u.effect.type === 'unlock' && u.count > 0) && (u.requiredAscensions ?? 0) <= ascensionLevel),
    [upgrades, activeUpgradeTab, ascensionLevel]
  );
  const affordableInTab = useMemo(
    () => visibleUpgrades.filter((upgrade) => {
      const quantity = getQuantityForMode(upgrade, resources, buyMode, upgrade.effect.type === 'unlock');
      const totalCost = calculateUpgradeCost(upgrade, quantity);
      return Object.entries(totalCost).every(([key, cost]) => resources[key as ResourceType].amount >= cost);
    }).length,
    [visibleUpgrades, resources, buyMode]
  );

  const handleTabChange = (newTab: string) => {
    playSound('click');
    onSetActiveUpgradeTab?.(newTab);
  };

  const tabs: { id: string; label: string; accent: string; locked: boolean; hidden?: boolean; badge: number; highlighted: boolean }[] = [
    { id: 'fabrication', label: t('upgradePanel.factory'), accent: 'df-c-cyan', locked: false, badge: 0, highlighted: false },
    { id: 'click_upgrades', label: t('upgradePanel.click'), accent: 'df-c-amber', locked: !clickUnlocked, hidden: storyFlow && !clickUnlocked, badge: 0, highlighted: tutorialHighlight === 'click_tab' },
    { id: 'crypto_mining', label: t('upgradePanel.mining'), accent: 'df-c-red', locked: !cryptoMiningUnlocked, hidden: storyFlow && !cryptoMiningUnlocked, badge: 0, highlighted: tutorialHighlight === 'crypto_tab' },
    { id: 'contracts', label: t('upgradePanel.jobs'), accent: 'df-c-green', locked: !jobsUnlocked, hidden: storyFlow, badge: completedContracts, highlighted: tutorialHighlight === 'contracts' },
  ];

  return (
    <div className="df-side df-side--right df-c-pink flex h-full w-full min-w-0 flex-col">
      <div className="space-y-2.5 p-3 pb-2.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="df-title !text-[19px]">{t('upgradePanel.market')}</h2>
          {activeUpgradeTab !== 'contracts' && affordableInTab > 0 && (
            <span className="text-[13.5px] font-semibold text-emerald-300">{t('common.affordable')}: {affordableInTab}</span>
          )}
          {showCritChance && (
            <span className="df-c-red df-num ml-auto whitespace-nowrap text-[13px]" style={{ color: 'color-mix(in srgb, var(--ac) 65%, #fff)' }}>
              {t('upgradePanel.critChance')} <b className="text-[16px] text-white">{(totalCritChance * 100).toFixed(1)}%</b>
            </span>
          )}
        </div>
        <div className="df-seg df-c-cyan">
          {([[1, '1x', '1x'], [10, '10x', '10x'], [100, '100x', '100x'], ['max', language === 'ru' ? 'МАКС' : 'MAX', 'max']] as const).map(([option, label, id]) => (
            <button key={id} type="button" data-on={selectedBulkOption === option} onClick={() => onBulkOptionChange(option)} data-testid={`button-buy-${id}`}>{label}</button>
          ))}
        </div>
      </div>

      <Tabs value={activeUpgradeTab} onValueChange={handleTabChange} className="flex-1 flex flex-col overflow-hidden">
        <TabsPrimitive.List data-tight={tabs.reduce((n, tab) => n + (tab.hidden ? 0 : tab.label.length), 0) > 27 || undefined} className={`df-tabs shrink-0 px-3 ${tutorialHighlight === 'upgrades' ? 'tutorial-highlight' : ''}`}>
          {tabs.filter(tab => !tab.hidden).map(({ id, label, accent, locked, badge, highlighted }) => (
            <TabsPrimitive.Trigger key={id} value={id} disabled={locked} className={`${accent} ${highlighted ? 'tutorial-highlight' : ''}`} data-testid={`upgrade-tab-${id}`}>
              {locked && <Lock className="h-3 w-3 shrink-0" />}
              <span className="truncate">{label}</span>
              {badge > 0 && !locked && <i className="df-badge df-c-green not-italic">{badge}</i>}
            </TabsPrimitive.Trigger>
          ))}
        </TabsPrimitive.List>

        <div className="flex-1 overflow-hidden relative">
          <TabsContent value="fabrication" className="h-full mt-0 absolute inset-0">
            <ScrollArea className="h-full">
              <UpgradeList category="fabrication" upgrades={unlockedUpgrades} resources={resources} onBuy={onBuy} getUpgradePreview={getUpgradePreview} buyMode={buyMode} getBulkProductionGain={getBulkProductionGain} language={language} productionMultipliers={productionMultipliers} autoSellRate={autoSellRate} ascensionLevel={ascensionLevel} />
            </ScrollArea>
          </TabsContent>

          <TabsContent value="click_upgrades" className="h-full mt-0 absolute inset-0">
            <ScrollArea className="h-full">
              <UpgradeList category="click_upgrades" upgrades={unlockedUpgrades} resources={resources} onBuy={onBuy} getUpgradePreview={getUpgradePreview} buyMode={buyMode} getBulkProductionGain={getBulkProductionGain} language={language} productionMultipliers={productionMultipliers} autoSellRate={autoSellRate} ascensionLevel={ascensionLevel} />
            </ScrollArea>
          </TabsContent>
          
          <TabsContent value="crypto_mining" className="h-full mt-0 absolute inset-0">
             <ScrollArea className="h-full">
              <UpgradeList category="crypto_mining" upgrades={unlockedUpgrades} resources={resources} onBuy={onBuy} getUpgradePreview={getUpgradePreview} buyMode={buyMode} getBulkProductionGain={getBulkProductionGain} language={language} productionMultipliers={productionMultipliers} autoSellRate={autoSellRate} ascensionLevel={ascensionLevel} />
            </ScrollArea>
          </TabsContent>

          <TabsContent value="contracts" className="h-full mt-0 absolute inset-0 p-4">
            <ContractsTerminal 
              contracts={contracts}
              onClaimReward={onClaimContractReward}
              onRefresh={onRefreshContracts}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
});
