import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Lock, Sparkles, Palette, Home, Crown, User, Cat, Star, Zap } from 'lucide-react';
import type { CharacterSkin, RoomTheme, CharacterAccessory, CharacterHeadStyle, CharacterPet, ClickEffect, LootBoxSkin } from '@/lib/useGame';
import { localizeInlineText, useI18n } from '@/lib/i18n';
import { getBoostLines, getRarityLabel } from '@/lib/gameLocale';
import { TintedProp } from '@/components/game/TintedProp';
import { CurrencyIcon } from '@/components/game/CurrencyIcon';
import { CSSCharacter } from '@/components/game/CyberpunkRoom';
import { EmptySlot, WearablePreview } from '@/components/game/wearables';
import { getPetArt } from '@/lib/uiArt';
import { SlotStatBadge, CosmeticsGuide, EquipBestButton, AscensionSetMeter, type BestPickSlot } from '@/components/game/cosmeticsHelp';
import { ASCENSION_SET_BONUS_PER_ITEM, ASCENSION_SET_BONUS_MAX } from '@/lib/useGame';

const CryptoIcon = () => <CurrencyIcon kind="crypto" className="w-4 h-4" />;

interface CosmeticsPanelProps {
  data: number;
  credits: number;
  crypto: number;
  ascension: number;
  totalAscensions: number;
  skins: CharacterSkin[];
  themes: RoomTheme[];
  accessories: CharacterAccessory[];
  headStyles: CharacterHeadStyle[];
  pets: CharacterPet[];
  clickEffects: ClickEffect[];
  boxSkins: LootBoxSkin[];
  ascensionPets: CharacterPet[];
  ascensionSkins: CharacterSkin[];
  ascensionHeadStyles: CharacterHeadStyle[];
  ascensionAccessories: CharacterAccessory[];
  ascensionThemes: RoomTheme[];
  ownedSkins: Set<string>;
  ownedThemes: Set<string>;
  ownedAccessories: Set<string>;
  ownedHeadStyles: Set<string>;
  ownedPets: Set<string>;
  ownedClickEffects: Set<string>;
  ownedBoxSkins: Set<string>;
  ownedAscensionPets: Set<string>;
  activeSkin: string;
  activeTheme: string;
  activeAccessory: string;
  activeHeadStyle: string;
  activePet: string;
  activeClickEffect: string;
  activeBoxSkin: string;
  activeAscensionPet: string;
  onBuySkin: (skinId: string) => void;
  onBuyTheme: (themeId: string) => void;
  onBuyAccessory: (accessoryId: string) => void;
  onBuyHeadStyle: (headStyleId: string) => void;
  onBuyPet: (petId: string) => void;
  onEquipSkin: (skinId: string) => void;
  onEquipTheme: (themeId: string) => void;
  onEquipAccessory: (accessoryId: string) => void;
  onEquipHeadStyle: (headStyleId: string) => void;
  onEquipPet: (petId: string) => void;
  onEquipClickEffect: (effectId: string) => void;
  onEquipBoxSkin: (boxSkinId: string) => void;
  onEquipAscensionPet: (petId: string) => void;
  activeBoosts?: BoostStats;
}

function formatNumber(num: number): string {
  if (num >= 1e15) return (num / 1e15).toFixed(2) + 'Q';
  if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
  if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
  if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
  if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
  return Math.floor(num).toString();
}

function SkinPreview({ skin }: { skin: CharacterSkin }) {
  return <div><CSSCharacter skinPalette={{ ...skin.palette, paletteMode: skin.paletteMode, gradientColors: skin.gradientColors, animationSpeed: skin.animationSpeed }} /></div>;
}

function ThemePreview({ colors, themeId }: { colors: { background: string; nebula1: string; nebula2: string; floorLight: string; floorDark: string; gridBorder: string }; themeId?: string }) {
  const { language } = useI18n();
  if (themeId === 'paragon_singularity_vault') {
    return (
      <div className="relative h-full w-full overflow-hidden border border-cyan-400/30 bg-[#040617]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_22%_28%,rgba(34,211,238,0.28),transparent_40%),radial-gradient(circle_at_74%_26%,rgba(167,139,250,0.22),transparent_42%),linear-gradient(180deg,#050816_0%,#111827_100%)]" />
        <div className="absolute right-1.5 top-1.5 h-3.5 w-3.5 rounded-full border border-cyan-100/70 bg-slate-950 shadow-[0_0_10px_rgba(167,139,250,0.45)]" />
        <div className="absolute inset-x-1 bottom-1 h-5 [transform:perspective(120px)_rotateX(62deg)] rounded-sm border border-cyan-400/25 bg-[linear-gradient(180deg,rgba(34,211,238,0.12),rgba(76,29,149,0.28))]" />
        <div className="absolute inset-x-2 bottom-2 h-[1px] bg-cyan-200/70" />
        <div className="absolute left-2 bottom-1.5 text-[6px] font-mono uppercase tracking-[0.18em] text-cyan-100/90">{language === 'tr' ? 'KASA' : language === 'pt-BR' ? 'COFRE' : language === 'es' ? 'BÓVEDA' : language === 'ru' ? 'ХРАНИЛИЩЕ' : language === 'zh-CN' ? '金库' : 'VAULT'}</div>
      </div>
    );
  }

  return (
    <div 
      className="relative h-full w-full overflow-hidden"
      style={{ background: colors.background }}
    >
      <div 
        className="absolute top-0 left-0 h-2/3 w-1/2 rounded-full blur-xl opacity-60"
        style={{ background: colors.nebula1 }}
      />
      <div 
        className="absolute top-1/4 right-0 h-1/2 w-1/3 rounded-full blur-lg opacity-50"
        style={{ background: colors.nebula2 }}
      />
      <div className="absolute bottom-0 left-0 right-0 h-1/3 flex">
        <div className="flex-1" style={{ background: colors.floorLight }} />
        <div className="flex-1" style={{ background: colors.floorDark }} />
        <div className="flex-1" style={{ background: colors.floorLight }} />
        <div className="flex-1" style={{ background: colors.floorDark }} />
      </div>
      <div 
        className="absolute bottom-0 left-0 right-0 h-1/3 border-t"
        style={{ borderColor: colors.gridBorder }}
      />
    </div>
  );
}

function PetPreview({ petId }: { petId: string }) {
  const art = getPetArt(petId);
  return art ? <img src={art} alt="" draggable={false} className="h-[46px] w-[46px]" /> : <EmptySlot />;
}

function ClickEffectPreview({ effectId }: { effectId: string }) {
  if (effectId === 'ember_surge') {
    return (
      <div className="relative mx-auto h-8 w-10">
        <div className="absolute left-2 top-3 h-3 w-3 rounded-full bg-orange-400/80 blur-[1px]" />
        <div className="absolute left-4 top-1 h-5 w-2 rounded-full bg-amber-300/80" />
        <div className="absolute left-5 top-2 h-4 w-2 rounded-full bg-red-400/80" />
      </div>
    );
  }

  if (effectId === 'ion_arc') {
    return (
      <svg width="40" height="28" viewBox="0 0 40 28" className="mx-auto">
        <path d="M4 18 L13 10 L17 15 L26 6 L22 14 L34 8" stroke="#22d3ee" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M6 22 L15 14 L19 19 L28 10" stroke="#67e8f9" strokeWidth="1.5" fill="none" opacity="0.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (effectId === 'phase_shatter') {
    return (
      <svg width="40" height="28" viewBox="0 0 40 28" className="mx-auto">
        <polygon points="7,18 12,9 16,17" fill="#a855f7" />
        <polygon points="17,20 22,8 27,17" fill="#c084fc" />
        <polygon points="25,21 30,11 35,20" fill="#7c3aed" />
      </svg>
    );
  }

  if (effectId === 'plasma_wave') {
    return (
      <div className="relative mx-auto h-8 w-10">
        <div className="absolute left-1 top-2 h-6 w-6 rounded-full border border-fuchsia-400/90" />
        <div className="absolute left-4 top-1 h-6 w-6 rounded-full border border-cyan-300/90" />
        <div className="absolute left-5 top-4 h-2 w-2 rounded-full bg-fuchsia-300" />
      </div>
    );
  }

  if (effectId === 'solar_flare') {
    return (
      <svg width="40" height="28" viewBox="0 0 40 28" className="mx-auto">
        <circle cx="20" cy="14" r="6" fill="#fbbf24" />
        <path d="M20 2 L20 7 M20 21 L20 26 M8 14 L13 14 M27 14 L32 14 M12 6 L15 9 M28 6 L25 9 M12 22 L15 19 M28 22 L25 19" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return <div className="mx-auto h-8 w-8 rounded-full bg-slate-700" />;
}

function BoxSkinPreview({ skin }: { skin: LootBoxSkin }) {
  return <TintedProp name="crate" color={skin.colors.accent} light={skin.colors.core} size={56} />;
}

interface BoostStats {
  productionBoost?: number;
  clickBoost?: number;
  critBoost?: number;
  cryptoBoost?: number;
}

const sumHasValues = (b?: BoostStats) => Object.values(b || {}).some(v => typeof v === 'number' && v !== 0);

function CosmeticCard({ 
  name, 
  price, 
  currency,
  owned, 
  equipped, 
  canAfford,
  onBuy,
  onEquip,
  rarity,
  children,
  boost,
  ascensionRequirement,
  totalAscensions,
  equippedBoost,
  wide = false
}: { 
  name: string;
  price: number;
  currency: 'credits' | 'crypto' | 'ascension' | 'data';
  owned: boolean;
  equipped: boolean;
  canAfford: boolean;
  onBuy: () => void;
  onEquip: () => void;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  children: React.ReactNode;
  boost?: BoostStats;
  ascensionRequirement?: number;
  totalAscensions?: number;
  // Boost of the item currently equipped in this slot, for the comparison line.
  equippedBoost?: BoostStats;
  /** The preview fills the whole stage (room themes). */
  wide?: boolean;
}) {
  const { language } = useI18n();
  const l = (en: string, tr: string, pt: string, es?: string, ru?: string) => localizeInlineText(language, en, tr, pt, es, ru);
  const boostLines = getBoostLines(boost, language, 'compact');
  const defaultLabel = l('Default', 'Varsayılan', 'Padrao', 'Por Defecto');
  const equippedLabel = l('Equipped', 'Takılı', 'Equipado', 'Equipado');
  const equipLabel = l('Equip', 'Tak', 'Equipar', 'Equipar');
  const ascendLabel = l(`Ascend ${ascensionRequirement}x`, `Yükseliş ${ascensionRequirement}x`, `Ascensão ${ascensionRequirement}x`, `Ascensión ${ascensionRequirement}x`);
  


  const slug = name.toLowerCase().replace(/\s+/g, '-');
  const locked = !owned && ascensionRequirement !== undefined && totalAscensions !== undefined && totalAscensions < ascensionRequirement;
  const sum = (b?: BoostStats) => Object.values(b || {}).reduce((total: number, v) => total + (typeof v === 'number' ? v : 0), 0);
  const delta = sum(boost) - sum(equippedBoost);

  return (
    <div className="df-item" style={rarityAccent(rarity)} data-equipped={equipped} data-locked={locked} data-testid={`cosmetic-card-${slug}`}>
      {equipped && <span className="df-check"><Check className="h-4 w-4" /></span>}
      <div className={`df-stage ${wide ? 'df-stage--fill' : ''}`}>{children}</div>
      <h4 className="mt-2 text-center text-sm font-semibold leading-tight text-slate-50">{name}</h4>
      <p className="text-center text-[10px] font-semibold" style={{ color: 'var(--ac)' }}>{getRarityLabel(rarity, language)}</p>
      {boostLines.length > 0 && (
        <div className="mt-1 text-center text-xs font-semibold text-slate-200">
          {boostLines.map((line) => <div key={line}>{line}</div>)}
        </div>
      )}
      {!equipped && sumHasValues(boost) && (
        <p className={`text-center text-[10px] ${delta > 0 ? 'text-emerald-300' : delta < 0 ? 'text-red-300' : 'text-slate-400'}`} data-testid="cosmetic-compare">
          {delta > 0 ? `▲ +${delta}%` : delta < 0 ? `▼ ${delta}%` : '='} {l('vs equipped', 'takılıya göre', 'vs equipado', 'vs equipado', 'к надетому')}
        </p>
      )}
      <div className="df-item-foot">
        {equipped ? (
          <span className="df-state" data-kind="equipped">{price === 0 ? defaultLabel : equippedLabel}</span>
        ) : owned ? (
          <button type="button" onClick={onEquip} className="df-btn-main df-c-cyan df-buy" data-testid={`button-equip-${slug}`}>{equipLabel}</button>
        ) : locked ? (
          <button type="button" disabled className="df-btn-main df-buy" data-testid={`button-locked-${slug}`}><Lock className="h-3.5 w-3.5" />{ascendLabel}</button>
        ) : (
          <button type="button" onClick={onBuy} disabled={!canAfford} className="df-btn-main df-c-green df-buy" data-testid={`button-buy-${slug}`}>
            <CurrencyIcon kind={currency} className="h-4 w-4" />{formatNumber(price)}
          </button>
        )}
      </div>
    </div>
  );
}

const RARITY_COLOR = { common: '#94a3b8', uncommon: '#34d399', rare: '#38bdf8', epic: '#c084fc', legendary: '#fbbf24' } as const;
const rarityAccent = (rarity: keyof typeof RARITY_COLOR) => ({ '--ac': RARITY_COLOR[rarity] }) as React.CSSProperties;

export const CosmeticsPanel = React.memo(function CosmeticsPanel({
  data,
  credits,
  crypto,
  ascension,
  totalAscensions,
  skins,
  themes,
  accessories,
  headStyles,
  pets,
  clickEffects,
  boxSkins,
  ascensionPets,
  ascensionSkins,
  ascensionHeadStyles,
  ascensionAccessories,
  ascensionThemes,
  ownedSkins,
  ownedThemes,
  ownedAccessories,
  ownedHeadStyles,
  ownedPets,
  ownedClickEffects,
  ownedBoxSkins,
  ownedAscensionPets,
  activeSkin,
  activeTheme,
  activeAccessory,
  activeHeadStyle,
  activePet,
  activeClickEffect,
  activeBoxSkin,
  activeAscensionPet,
  onBuySkin,
  onBuyTheme,
  onBuyAccessory,
  onBuyHeadStyle,
  onBuyPet,
  onEquipSkin,
  onEquipTheme,
  onEquipAccessory,
  onEquipHeadStyle,
  onEquipPet,
  onEquipClickEffect,
  onEquipBoxSkin,
  onEquipAscensionPet,
  activeBoosts,
}: CosmeticsPanelProps) {
  const { language } = useI18n();
  const l = (en: string, tr: string, pt: string, es?: string, ru?: string) => localizeInlineText(language, en, tr, pt, es, ru);
  const findEquippedBoost = (id: string, ...lists: Array<Array<{ id: string; boost?: BoostStats }>>) =>
    lists.flat().find(item => item.id === id)?.boost;
  const equippedSkinBoost = findEquippedBoost(activeSkin, skins, ascensionSkins);
  const equippedHeadBoost = findEquippedBoost(activeHeadStyle, headStyles, ascensionHeadStyles);
  const equippedAccessoryBoost = findEquippedBoost(activeAccessory, accessories, ascensionAccessories);
  const equippedThemeBoost = findEquippedBoost(activeTheme, themes, ascensionThemes);
  const equippedPetBoost = findEquippedBoost(activePet, pets);
  const [activeTab, setActiveTab] = useState<'character' | 'rooms' | 'pets' | 'ascension'>('character');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [equipBestMsg, setEquipBestMsg] = useState('');
  useEffect(() => {
    if (!equipBestMsg) return;
    const t = window.setTimeout(() => setEquipBestMsg(''), 4000);
    return () => window.clearTimeout(t);
  }, [equipBestMsg]);
  // v1.04: same rule as the game's set bonus (ascension skin, head, accessory, room theme).
  const ascSet = (list: Array<{ id: string }>) => new Set(list.map(i => i.id));
  const ascSkinIds = ascSet(ascensionSkins), ascHeadIds = ascSet(ascensionHeadStyles), ascAccIds = ascSet(ascensionAccessories), ascThemeIds = ascSet(ascensionThemes);
  const equippedAscensionSetItems = [ascSkinIds.has(activeSkin), ascHeadIds.has(activeHeadStyle), ascAccIds.has(activeAccessory), ascThemeIds.has(activeTheme)].filter(Boolean).length;
  const bestSlots: BestPickSlot[] = [
    { current: activeSkin, items: [...skins, ...ascensionSkins], owned: ownedSkins, setItems: ascSkinIds, equip: onEquipSkin },
    { current: activeHeadStyle, items: [...headStyles, ...ascensionHeadStyles], owned: ownedHeadStyles, setItems: ascHeadIds, equip: onEquipHeadStyle },
    { current: activeAccessory, items: [...accessories, ...ascensionAccessories], owned: ownedAccessories, setItems: ascAccIds, equip: onEquipAccessory },
    { current: activeTheme, items: [...themes, ...ascensionThemes], owned: ownedThemes, setItems: ascThemeIds, equip: onEquipTheme },
    { current: activePet, items: pets, owned: ownedPets, equip: onEquipPet },
    { current: activeClickEffect, items: clickEffects, owned: ownedClickEffects, equip: onEquipClickEffect },
    { current: activeAscensionPet, items: ascensionPets, owned: ownedAscensionPets, equip: onEquipAscensionPet },
  ];

  useEffect(() => {
    if (!scrollContainerRef.current) return;
    scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  const canAfford = (price: number, currency: 'credits' | 'crypto' | 'ascension' | 'data') => {
    if (currency === 'credits') return credits >= price;
    if (currency === 'crypto') return crypto >= price;
    return ascension >= price;
  };

  const tabs = [
    { id: 'character' as const, label: language === 'zh-CN' ? '角色' : l('Character', 'Karakter', 'Personagem', 'Personaje'), icon: User },
    { id: 'rooms' as const, label: language === 'zh-CN' ? '房间' : l('Rooms', 'Odalar', 'Salas', 'Salas'), icon: Home },
    { id: 'pets' as const, label: language === 'zh-CN' ? '宠物' : l('Pets', 'Evciller', 'Pets', 'Mascotas'), icon: Cat },
    { id: 'ascension' as const, label: language === 'zh-CN' ? '飞升' : l('Ascension', 'Yükseliş', 'Ascensão', 'Ascensión'), icon: Star },
  ];

  const creditsLabel = l('Nodes', 'Dizin', 'Nodes', 'Nodos');
  const lootBoxExclusiveLabel = l('(Loot Box Exclusive)', '(Kutuya Özel)', '(Exclusivo de Loot Box)', '(Exclusivo de Loot Box)');
  const ascensionCurrencyLabel = l('(Ascension)', '(Yükseliş)', '(Ascensão)', '(Ascensión)');
  const ascensionIntro = l(
    'Exclusive cosmetics purchasable with Ascension Points. These items are only available after ascending!',
    'Yükseliş Puanları ile alınabilen özel kozmetikler. Bu eşyalar sadece yükseldikten sonra açılır!',
    'Cosméticos exclusivos comprados com Pontos de Ascensão. Esses itens so ficam disponíveis depois de ascender!',
    'Cosméticos exclusivos que se compran con Puntos de Ascensión. Estos objetos solo están disponibles después de ascender.',
  );
  const ascensionPetsSubtitle = l(
    'Unlocked by reaching ascension milestones. Can be equipped alongside a companion pet!',
    'Yükseliş kilometre taşlarına ulaşınca açılır. Bir yoldaş evcille birlikte kuşanılabilir!',
    'Desbloqueados ao atingir marcos de ascensão. Podem ser equipados junto com um pet companheiro!',
    'Se desbloquean al alcanzar hitos de ascensión. Pueden equiparse junto a una mascota compañera.',
  );
  const openLootBoxesLabel = l('Open Loot Boxes', 'Kutuları Aç', 'Abrir Loot Boxes', 'Abrir Loot Boxes');
  const unequipAscensionPetLabel = l('Unequip Ascension Pet', 'Yükseliş Evcilini Çıkar', 'Desequipar Pet de Ascensão', 'Desequipar Mascota de Ascensión');
  const characterSkinsLabel = l('Character Skins', 'Karakter Kaplamaları', 'Skins de Personagem', 'Skins de Personaje');
  const headStylesLabel = l('Head Styles', 'Baş Stilleri', 'Estilos de Cabeça', 'Estilos de Cabeza');
  const accessoriesLabel = l('Accessories', 'Aksesuarlar', 'Acessórios', 'Accesorios');
  const roomThemesLabel = l('Room Themes', 'Oda Temaları', 'Temas de Sala', 'Temas de Sala');
  const companionPetsLabel = l('Companion Pets', 'Yoldaş Evciller', 'Pets Companheiros', 'Mascotas Compañeras');
  const clickEffectsLabel = l('Click Effects', 'Tıklama Efektleri', 'Efeitos de Clique', 'Efectos de Clic');
  const clickEffectsSubtitle = l(
    'These effects can only be claimed by opening Ascension Loot Boxes after boss fights.',
    'Bu efektler sadece boss savaşlarından sonra açılan Yükseliş Kutularından kazanılır.',
    'Esses efeitos só podem ser obtidos ao abrir Loot Boxes de Ascensão depois das lutas contra chefes.',
    'Estos efectos solo pueden obtenerse al abrir Loot Boxes de Ascensión después de las peleas contra jefes.',
  );
  const lootBoxSkinsLabel = l('Loot Box Skins', 'Kutu Kaplamaları', 'Skins de Loot Box', 'Skins de Loot Box');
  const lootBoxSkinsSubtitle = l(
    'Box skins can only drop from Ascension Loot Boxes and cannot be purchased.',
    'Kutu kaplamaları sadece Yükseliş Kutularından düşer ve satın alınamaz.',
    'As skins de caixa só podem vir de Loot Boxes de Ascensão e não podem ser compradas.',
    'Las skins de caja solo pueden salir de Loot Boxes de Ascensión y no se pueden comprar.',
  );
  const ascensionSkinsLabel = l('Ascension Skins', 'Yükseliş Kaplamaları', 'Skins de Ascensão', 'Skins de Ascensión');
  const ascensionHeadStylesLabel = l('Ascension Head Styles', 'Yükseliş Baş Stilleri', 'Estilos de Cabeça de Ascensão', 'Estilos de Cabeza de Ascensión');
  const ascensionAccessoriesLabel = l('Ascension Accessories', 'Yükseliş Aksesuarları', 'Acessórios de Ascensão', 'Accesorios de Ascensión');
  const ascensionRoomThemesLabel = l('Ascension Room Themes', 'Yükseliş Oda Temaları', 'Temas de Sala de Ascensão', 'Temas de Sala de Ascensión');
  const ascensionPetsLabel = l('Ascension Pets', 'Yükseliş Evcilleri', 'Pets de Ascensão', 'Mascotas de Ascensión');
  const milestoneUnlocksLabel = l('(Milestone Unlocks - Stackable)', '(Kilometre Taşı Kilitleri - Birikir)', '(Desbloqueios por Marco - Acumuláveis)', '(Desbloqueos por Hito - Acumulables)');
  const luckLabel = l('Loot Luck', 'Ganimet Şansı', 'Sorte de Saque', 'Suerte de Loot');
  const equippedLabel = l('Equipped', 'Takılı', 'Equipado', 'Equipado');
  const defaultStateLabel = l('Default', 'Varsayılan', 'Padrao', 'Por Defecto');
  const equipStateLabel = l('Equip', 'Tak', 'Equipar', 'Equipar');

  return (
    <div className="h-full min-h-0 flex flex-col" data-testid="cosmetics-panel">
      <div className="df-tabs df-c-violet mb-3">
        {tabs.map((tab) => (
          <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} data-state={activeTab === tab.id ? 'active' : 'inactive'} data-testid={`tab-${tab.id}`}>
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div ref={scrollContainerRef} className="flex-1 min-h-0 overflow-y-auto space-y-6 pr-2">
        <div>
      <CosmeticsGuide language={language} credits={credits} prestige={ascension} formatNumber={formatNumber} />

      {(() => {
        const activeLines = getBoostLines(activeBoosts, language);
        return (
          <div className="mb-4 rounded-lg border border-cyan-500/30 bg-slate-900/60 p-2 text-[11px]" data-testid="cosmetics-active-bonuses">
            <p className="mb-1 font-mono uppercase tracking-wider text-cyan-400">{l('Your active bonuses', 'Aktif bonusların', 'Seus bônus ativos', 'Tus bonos activos', 'Ваши активные бонусы')}</p>
            {activeLines.length > 0 ? (
              <div className="grid grid-cols-1 gap-0.5 text-slate-200 sm:grid-cols-2">
                {activeLines.map((line) => <div key={line}>{line}</div>)}
              </div>
            ) : (
              <p className="text-slate-400">{l('None yet. Equip items with bonuses to get them.', 'Henüz yok. Bonus almak için bonuslu eşyaları kuşan.', 'Nenhum ainda. Equipe itens com bônus para obtê-los.', 'Ninguno aún. Equipa objetos con bonos para obtenerlos.', 'Пока нет. Экипируйте предметы с бонусами.')}</p>
            )}
            <p className="mt-1 text-[10px] text-slate-500">{l('Only equipped items count, one per slot. Owning an item without equipping it gives no bonus.', 'Sadece kuşanılan eşyalar sayılır, her slotta bir tane. Kuşanılmayan eşya bonus vermez.', 'Só itens equipados contam, um por espaço. Ter um item sem equipá-lo não dá bônus.', 'Solo cuentan los objetos equipados, uno por ranura. Tener un objeto sin equiparlo no da bono.', 'Считаются только экипированные предметы, по одному на слот.')}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <EquipBestButton language={language} slots={bestSlots} onDone={setEquipBestMsg} />
              {equipBestMsg && <span className="text-[10px] text-emerald-300" data-testid="equip-best-result">{equipBestMsg}</span>}
            </div>
          </div>
        );
      })()}
        </div>
        {activeTab === 'character' && (
          <>
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Palette className="w-4 h-4 text-cyan-400" />
                <h3 className="df-dialog-title !text-base">{characterSkinsLabel}</h3>
                <span className="text-xs text-slate-500">({creditsLabel})</span>
                <SlotStatBadge stat="production" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {skins.map((skin) => (
                    <CosmeticCard
                      equippedBoost={equippedSkinBoost}
                      key={skin.id}
                      name={skin.name}
                      price={skin.price}
                      currency={skin.currency}
                      owned={ownedSkins.has(skin.id)}
                      equipped={activeSkin === skin.id}
                      canAfford={canAfford(skin.price, skin.currency)}
                      onBuy={() => onBuySkin(skin.id)}
                      onEquip={() => onEquipSkin(skin.id)}
                      rarity={skin.rarity}
                      boost={skin.boost}
                    >
                      <SkinPreview skin={skin} />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <User className="w-4 h-4 text-rose-400" />
                <h3 className="df-dialog-title !text-base">{headStylesLabel}</h3>
                <span className="text-xs text-slate-500">({creditsLabel})</span>
                <SlotStatBadge stat="production" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {headStyles.map((head) => (
                    <CosmeticCard
                      equippedBoost={equippedHeadBoost}
                      key={head.id}
                      name={head.name}
                      price={head.price}
                      currency={head.currency}
                      owned={ownedHeadStyles.has(head.id)}
                      equipped={activeHeadStyle === head.id}
                      canAfford={canAfford(head.price, head.currency)}
                      onBuy={() => onBuyHeadStyle(head.id)}
                      onEquip={() => onEquipHeadStyle(head.id)}
                      rarity={head.rarity}
                      boost={head.boost}
                    >
                      <WearablePreview id={head.id} onHead={false} />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Crown className="w-4 h-4 text-fuchsia-400" />
                <h3 className="df-dialog-title !text-base">{accessoriesLabel}</h3>
                <span className="text-xs text-slate-500">({creditsLabel})</span>
                <SlotStatBadge stat="production" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {accessories.map((acc) => (
                    <CosmeticCard
                      equippedBoost={equippedAccessoryBoost}
                      key={acc.id}
                      name={acc.name}
                      price={acc.price}
                      currency={acc.currency}
                      owned={ownedAccessories.has(acc.id)}
                      equipped={activeAccessory === acc.id}
                      canAfford={canAfford(acc.price, acc.currency)}
                      onBuy={() => onBuyAccessory(acc.id)}
                      onEquip={() => onEquipAccessory(acc.id)}
                      rarity={acc.rarity}
                      boost={acc.boost}
                    >
                      <WearablePreview id={acc.id} onHead />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="df-dialog-title !text-base">{clickEffectsLabel}</h3>
                <span className="text-xs text-slate-500">{lootBoxExclusiveLabel}</span>
                <SlotStatBadge stat="crit" language={language} />
              </div>
              <p className="mb-3 text-xs text-slate-400">
                {clickEffectsSubtitle}
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <AnimatePresence>
                  {clickEffects.map((effect) => {
                    const owned = ownedClickEffects.has(effect.id);
                    const equipped = activeClickEffect === effect.id;
                    
                    return (
                      <div
                        key={effect.id}
                        className="df-item"
                        style={rarityAccent(effect.rarity)}
                        data-equipped={equipped}
                        data-locked={!owned}
                      >
                        {equipped && (
                          <span className="df-check"><Check className="h-4 w-4" /></span>
                        )}
                        <div className="df-stage mb-2">
                          <ClickEffectPreview effectId={effect.id} />
                        </div>
                        <h4 className="mb-1 text-center text-sm font-semibold text-cyan-300">{effect.name}</h4>
                        <p className="mb-2 text-center text-[10px] text-slate-400">{effect.description}</p>
                        <div className="mb-2 space-y-0.5 text-center text-[10px] text-slate-300">
                          {getBoostLines(effect.boost, language).map((line) => <div key={`${effect.id}-${line}`}>{line}</div>)}
                        </div>
                        {!owned ? (
                          <div className="flex items-center justify-center gap-1 text-xs text-amber-300">
                            <Lock className="h-3 w-3" />
                            <span>{openLootBoxesLabel}</span>
                          </div>
                        ) : equipped ? (
                          <p className="text-center text-xs text-green-400">{equippedLabel}</p>
                        ) : (
                          <button
                            onClick={() => onEquipClickEffect(effect.id)}
                            className="df-btn-main df-c-cyan df-buy"
                          >
                            {equipStateLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-cyan-300" />
                <h3 className="df-dialog-title !text-base">{lootBoxSkinsLabel}</h3>
                <span className="text-xs text-slate-500">{lootBoxExclusiveLabel}</span>
                <SlotStatBadge stat="style" language={language} />
              </div>
              <p className="mb-3 text-xs text-slate-400">
                {lootBoxSkinsSubtitle}
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <AnimatePresence>
                  {boxSkins.map((skin) => {
                    const owned = ownedBoxSkins.has(skin.id);
                    const equipped = activeBoxSkin === skin.id;
                    

                    return (
                      <div
                        key={skin.id}
                        className="df-item"
                        style={rarityAccent(skin.rarity)}
                        data-equipped={equipped}
                        data-locked={!owned}
                      >
                        {equipped && (
                          <span className="df-check"><Check className="h-4 w-4" /></span>
                        )}
                        <div className="df-stage mb-2">
                          <BoxSkinPreview skin={skin} />
                        </div>
                        <h4 className="mb-1 text-center text-sm font-semibold text-cyan-300">{skin.name}</h4>
                        <p className="mb-2 text-center text-[10px] text-slate-400">{skin.description}</p>
                        <p className="mb-2 text-center text-[10px] text-emerald-300">+{skin.luckBonus}% {luckLabel}</p>
                        {!owned ? (
                          <div className="flex items-center justify-center gap-1 text-xs text-amber-300">
                            <Lock className="h-3 w-3" />
                            <span>{openLootBoxesLabel}</span>
                          </div>
                        ) : equipped ? (
                          <p className="text-center text-xs text-green-400">{skin.id === 'default' ? defaultStateLabel : equippedLabel}</p>
                        ) : (
                          <button
                            onClick={() => onEquipBoxSkin(skin.id)}
                            className="df-btn-main df-c-cyan df-buy"
                          >
                            {equipStateLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </section>
          </>
        )}

        {activeTab === 'rooms' && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Home className="w-4 h-4 text-amber-400" />
                <h3 className="df-dialog-title !text-base">{roomThemesLabel}</h3>
              <span className="text-xs text-slate-500">({creditsLabel})</span>
              <SlotStatBadge stat="crypto" language={language} />
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <AnimatePresence>
                {themes.map((theme) => (
                  <CosmeticCard
                    equippedBoost={equippedThemeBoost}
                    key={theme.id}
                    name={theme.name}
                    price={theme.price}
                    currency={theme.currency}
                    owned={ownedThemes.has(theme.id)}
                    equipped={activeTheme === theme.id}
                    canAfford={canAfford(theme.price, theme.currency)}
                    onBuy={() => onBuyTheme(theme.id)}
                    onEquip={() => onEquipTheme(theme.id)}
                    rarity={theme.rarity}
                    boost={theme.boost}
                    wide
                  >
                    <ThemePreview colors={theme.colors} themeId={theme.id} />
                  </CosmeticCard>
                ))}
              </AnimatePresence>
            </div>
          </section>
        )}

        {activeTab === 'pets' && (
          <>
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Cat className="w-4 h-4 text-emerald-400" />
                <h3 className="df-dialog-title !text-base">{companionPetsLabel}</h3>
                <span className="text-xs text-slate-500">({creditsLabel})</span>
                <SlotStatBadge stat="click" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {pets.map((pet) => (
                    <CosmeticCard
                      equippedBoost={equippedPetBoost}
                      key={pet.id}
                      name={pet.name}
                      price={pet.price}
                      currency={pet.currency}
                      owned={ownedPets.has(pet.id)}
                      equipped={activePet === pet.id}
                      canAfford={canAfford(pet.price, pet.currency)}
                      onBuy={() => onBuyPet(pet.id)}
                      onEquip={() => onEquipPet(pet.id)}
                      rarity={pet.rarity}
                      boost={pet.boost}
                    >
                      <PetPreview petId={pet.id} />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

          </>
        )}

        {activeTab === 'ascension' && (
          <>
            <div className="mb-4 p-3 bg-fuchsia-500/10 border border-fuchsia-500/30 rounded-lg">
              <p className="text-xs text-fuchsia-300">{ascensionIntro}</p>
            </div>
            <AscensionSetMeter language={language} equipped={equippedAscensionSetItems} perItem={ASCENSION_SET_BONUS_PER_ITEM} max={ASCENSION_SET_BONUS_MAX} />

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Palette className="w-4 h-4 text-fuchsia-400" />
                <h3 className="df-dialog-title !text-base">{ascensionSkinsLabel}</h3>
                <span className="text-xs text-slate-500">{ascensionCurrencyLabel}</span>
                <SlotStatBadge stat="production" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {ascensionSkins.map((skin) => (
                    <CosmeticCard
                      equippedBoost={equippedSkinBoost}
                      key={skin.id}
                      name={skin.name}
                      price={skin.price}
                      currency={skin.currency}
                      owned={ownedSkins.has(skin.id)}
                      equipped={activeSkin === skin.id}
                      canAfford={canAfford(skin.price, skin.currency)}
                      onBuy={() => onBuySkin(skin.id)}
                      onEquip={() => onEquipSkin(skin.id)}
                      rarity={skin.rarity}
                      boost={skin.boost}
                      totalAscensions={totalAscensions}
                      ascensionRequirement={skin.ascensionRequirement || 0}
                    >
                      <SkinPreview skin={skin} />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <User className="w-4 h-4 text-fuchsia-400" />
                <h3 className="df-dialog-title !text-base">{ascensionHeadStylesLabel}</h3>
                <span className="text-xs text-slate-500">{ascensionCurrencyLabel}</span>
                <SlotStatBadge stat="production" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {ascensionHeadStyles.map((head) => (
                    <CosmeticCard
                      equippedBoost={equippedHeadBoost}
                      key={head.id}
                      name={head.name}
                      price={head.price}
                      currency={head.currency}
                      owned={ownedHeadStyles.has(head.id)}
                      equipped={activeHeadStyle === head.id}
                      canAfford={canAfford(head.price, head.currency)}
                      onBuy={() => onBuyHeadStyle(head.id)}
                      onEquip={() => onEquipHeadStyle(head.id)}
                      rarity={head.rarity}
                      boost={head.boost}
                      totalAscensions={totalAscensions}
                      ascensionRequirement={head.ascensionRequirement || 0}
                    >
                      <WearablePreview id={head.id} onHead={false} />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Crown className="w-4 h-4 text-fuchsia-400" />
                <h3 className="df-dialog-title !text-base">{ascensionAccessoriesLabel}</h3>
                <span className="text-xs text-slate-500">{ascensionCurrencyLabel}</span>
                <SlotStatBadge stat="production" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {ascensionAccessories.map((acc) => (
                    <CosmeticCard
                      equippedBoost={equippedAccessoryBoost}
                      key={acc.id}
                      name={acc.name}
                      price={acc.price}
                      currency={acc.currency}
                      owned={ownedAccessories.has(acc.id)}
                      equipped={activeAccessory === acc.id}
                      canAfford={canAfford(acc.price, acc.currency)}
                      onBuy={() => onBuyAccessory(acc.id)}
                      onEquip={() => onEquipAccessory(acc.id)}
                      rarity={acc.rarity}
                      boost={acc.boost}
                      totalAscensions={totalAscensions}
                      ascensionRequirement={acc.ascensionRequirement || 0}
                    >
                      <WearablePreview id={acc.id} onHead />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Home className="w-4 h-4 text-fuchsia-400" />
                <h3 className="df-dialog-title !text-base">{ascensionRoomThemesLabel}</h3>
                <span className="text-xs text-slate-500">{ascensionCurrencyLabel}</span>
                <SlotStatBadge stat="crypto" language={language} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <AnimatePresence>
                  {ascensionThemes.map((theme) => (
                    <CosmeticCard
                      equippedBoost={equippedThemeBoost}
                      key={theme.id}
                      name={theme.name}
                      price={theme.price}
                      currency={theme.currency}
                      owned={ownedThemes.has(theme.id)}
                      equipped={activeTheme === theme.id}
                      canAfford={canAfford(theme.price, theme.currency)}
                      onBuy={() => onBuyTheme(theme.id)}
                      onEquip={() => onEquipTheme(theme.id)}
                      rarity={theme.rarity}
                      boost={theme.boost}
                    wide
                      totalAscensions={totalAscensions}
                      ascensionRequirement={theme.ascensionRequirement || 0}
                    >
                      <ThemePreview colors={theme.colors} themeId={theme.id} />
                    </CosmeticCard>
                  ))}
                </AnimatePresence>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Star className="w-4 h-4 text-fuchsia-400" />
                <h3 className="df-dialog-title !text-base">{ascensionPetsLabel}</h3>
                <span className="text-xs text-slate-500">{milestoneUnlocksLabel}</span>
                <SlotStatBadge stat="click" language={language} />
              </div>
              <p className="text-xs text-slate-400 mb-3">{ascensionPetsSubtitle}</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <AnimatePresence>
                  {ascensionPets.map((pet) => {
                    const isUnlocked = ownedAscensionPets.has(pet.id);
                    const requirement = pet.ascensionRequirement || 0;
                    return (
                      <div
                        key={pet.id}
                        className="df-item df-c-pink"
                        data-equipped={activeAscensionPet === pet.id}
                        data-locked={!isUnlocked}
                      >
                        {activeAscensionPet === pet.id && (
                          <span className="df-check"><Check className="h-4 w-4" /></span>
                        )}
                        <div className="df-stage mb-2">
                          <PetPreview petId={pet.id} />
                        </div>
                        <h4 className={`text-sm font-semibold text-center mb-1 ${isUnlocked ? 'text-fuchsia-400' : 'text-slate-500'}`}>
                          {pet.name}
                        </h4>
                        <p className="text-[10px] text-center text-slate-400 mb-2">{pet.description}</p>
                        {isUnlocked && pet.boost && (pet.boost.productionBoost || pet.boost.clickBoost || pet.boost.critBoost || pet.boost.cryptoBoost || pet.boost.critDamageBoost) && (
                          <div className="text-[9px] text-center text-slate-300 mb-2 space-y-0.5">
                            {getBoostLines(pet.boost, language, 'compact').map((line) => <div key={`${pet.id}-${line}`}>{line}</div>)}
                          </div>
                        )}
                        {isUnlocked ? (
                          activeAscensionPet === pet.id ? (
                            <p className="text-xs text-center text-fuchsia-400">{equippedLabel}</p>
                          ) : (
                            <button
                              onClick={() => onEquipAscensionPet(pet.id)}
                              className="df-btn-main df-c-cyan df-buy"
                            >
                              {equipStateLabel}
                            </button>
                          )
                        ) : (
                          <div className="flex items-center justify-center gap-1 text-xs text-slate-500">
                            <Lock className="w-3 h-3" />
                            <span>{l(`Ascension ${requirement}x`, `Yükseliş ${requirement}x`, `Ascensão ${requirement}x`, `Ascensión ${requirement}x`)}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </AnimatePresence>
              </div>
              {activeAscensionPet !== 'none' && (
                <button
                  onClick={() => onEquipAscensionPet('none')}
                  className="df-btn mt-3 w-full border border-slate-600 px-3 py-2 text-xs text-slate-200"
                >
                  {unequipAscensionPetLabel}
                </button>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
});

