import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';
import {
  FLOOR_GRID_SIZE, MACHINE_GLOBAL_X_OFFSET, MACHINE_VISUAL_ANCHOR, TIER_COLORS, TILE_HEIGHT, TILE_WIDTH, VARIANT_COLORS,
  getEvolutionTier, getSkinnedMachineColors, getTowerSize, gridToScreen, parseColor, resolveRoomMachines, toTileKey,
  type MachineColorSkin, type MachinePosition, type MachineVariant, type RoomMachine,
} from './roomLayout';
import {
  buildAmbientPlanets, buildAmbientStars, buildAscensionSpaceField, buildBackgroundStars, createSpaceship, getDeepSpaceGrading,
  type SpaceSpriteConfig, type SpaceshipState,
} from './roomSky';
import { MachineHalo, MachineLights, getMiningFanSlots, getMiningGpuRows } from './MachineLights';
import { Loop, Wearable } from './wearables';
import { getPetArt } from '@/lib/uiArt';
import { useI18n } from '@/lib/i18n';
import { emitRoomFx } from '@/lib/roomFx';
import type { RoomGridState } from '@/lib/roomGrid';
import { ROOM_GRID_TEXT } from '@/lib/roomGridText';
import { pick6 } from '@/lib/bossVariants';
export type CharacterReaction = 'idle' | 'checkpoint' | 'crit' | 'achievement' | 'pickup';

// The machine bodies are static on purpose: everything that blinks lives in MachineLights.tsx.
const IsoMachine = React.memo(function IsoMachine({ variant, size, tier, colorOverride, disableGlow = false }: { variant: MachineVariant; size: number; tier: number; colorOverride?: { primary: string; secondary: string; glow: string }; disableGlow?: boolean }) {
  const colors = colorOverride || VARIANT_COLORS[variant];
  const tierGlow = TIER_COLORS[tier as keyof typeof TIER_COLORS].glow;
  
  const sizeBonus = (tier - 1) * 0.08;
  const adjustedSize = size * (1 + sizeBonus);
  const w = adjustedSize * 2;
  const h = adjustedSize * 1.5;
  
  const glowIntensity = size/3 + (tier - 1) * 4;
  const strokeWidth = 1.4 + tier * 0.25;
  const topGradientId = `iso-top-${variant}`;
  const leftGradientId = `iso-left-${variant}`;
  const rightGradientId = `iso-right-${variant}`;
  const coreGradientId = `iso-core-${variant}`;
  
  return (
    <div
      className="relative"
      style={{ width: w, height: h, filter: disableGlow ? 'none' : `drop-shadow(0 0 ${glowIntensity}px ${colors.glow})` }}
    >
      <svg width={w} height={h} viewBox="0 0 100 75">
        <defs>
          <linearGradient id={topGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(15, 23, 42, 0.98)" />
            <stop offset="50%" stopColor={colors.secondary} stopOpacity="0.2" />
            <stop offset="100%" stopColor="rgba(2, 6, 23, 0.96)" />
          </linearGradient>
          <linearGradient id={leftGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(2, 6, 23, 0.98)" />
            <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id={rightGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors.primary} stopOpacity="0.2" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0.95)" />
          </linearGradient>
          <linearGradient id={coreGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors.primary} stopOpacity="0.34" />
            <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.16" />
          </linearGradient>
        </defs>
        
        <ellipse
          cx="50"
          cy="64"
          rx="27"
          ry="6"
          fill="rgba(15, 23, 42, 0.7)"
        />

        <polygon
          points="50,8 88,26 50,44 12,26"
          fill={`url(#${topGradientId})`}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
        />
        <polygon
          points="12,26 50,44 50,68 12,50"
          fill={`url(#${leftGradientId})`}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
        />
        <polygon
          points="50,44 88,26 88,50 50,68"
          fill={`url(#${rightGradientId})`}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
        />

        <polygon
          points="50,14 74,26 50,38 26,26"
          fill="rgba(15, 23, 42, 0.85)"
          stroke={colors.secondary}
          strokeWidth="0.9"
        />
        <line x1="50" y1="14" x2="50" y2="38" stroke={colors.primary} strokeWidth="0.7" opacity="0.75" />
        <line x1="26" y1="26" x2="50" y2="14" stroke={colors.primary} strokeWidth="0.55" opacity="0.65" />
        <line x1="50" y1="14" x2="74" y2="26" stroke={colors.primary} strokeWidth="0.55" opacity="0.65" />

        <polygon
          points="50,19 62,25 50,31 38,25"
          fill={`url(#${coreGradientId})`}
          stroke={colors.primary}
          strokeWidth="0.7"
        />
        <polygon
          points="38,25 50,31 50,41 38,35"
          fill="rgba(2, 6, 23, 0.78)"
          stroke={colors.secondary}
          strokeWidth="0.6"
        />
        <polygon
          points="50,31 62,25 62,35 50,41"
          fill="rgba(15, 23, 42, 0.84)"
          stroke={colors.secondary}
          strokeWidth="0.6"
        />

        {tier >= 3 && <line x1="50" y1="8" x2="50" y2="1" stroke={colors.primary} strokeWidth="1" />}

        <polygon
          points="50,8 88,26 50,44 12,26"
          fill="none"
          stroke={tierGlow}
          strokeWidth="0.65"
          opacity={0.42}
        />
      </svg>
    </div>
  );
});

const MiningRig = React.memo(function MiningRig({ size, variant, tier, colorOverride, disableGlow = false }: { size: number; variant: MachineVariant; tier: number; colorOverride?: { primary: string; secondary: string; glow: string }; disableGlow?: boolean }) {
  const tierGlow = TIER_COLORS[tier as keyof typeof TIER_COLORS].glow;
  
  const sizeBonus = (tier - 1) * 0.08;
  const adjustedSize = size * (1 + sizeBonus);
  const w = adjustedSize * 2;
  const h = adjustedSize * 1.6;
  const colors = colorOverride || VARIANT_COLORS[variant];
  
  const glowMin = size/2 + (tier - 1) * 5;
  const strokeWidth = 1.45 + tier * 0.25;
  const topGradientId = `mining-top-${variant}`;
  const leftGradientId = `mining-left-${variant}`;
  const rightGradientId = `mining-right-${variant}`;
  const fanSlots = getMiningFanSlots(tier);
  
  return (
    <div
      className="relative"
      style={{ width: w, height: h, filter: disableGlow ? 'none' : `drop-shadow(0 0 ${glowMin}px ${colors.glow})` }}
    >
      <svg width={w} height={h} viewBox="0 0 100 80">
        <defs>
          <linearGradient id={topGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(2, 6, 23, 0.98)" />
            <stop offset="45%" stopColor={colors.primary} stopOpacity="0.2" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0.94)" />
          </linearGradient>
          <linearGradient id={leftGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(2, 6, 23, 0.98)" />
            <stop offset="100%" stopColor={colors.secondary} stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id={rightGradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={colors.primary} stopOpacity="0.18" />
            <stop offset="100%" stopColor="rgba(15, 23, 42, 0.95)" />
          </linearGradient>
        </defs>
        
        <ellipse cx="50" cy="67" rx="30" ry="6.4" fill="rgba(15, 23, 42, 0.7)" />

        <polygon
          points="50,6 90,24 50,42 10,24"
          fill={`url(#${topGradientId})`}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
        />
        <polygon
          points="10,24 50,42 50,72 10,54"
          fill={`url(#${leftGradientId})`}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
        />
        <polygon
          points="50,42 90,24 90,54 50,72"
          fill={`url(#${rightGradientId})`}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
        />

        <polygon
          points="50,12 74,24 50,36 26,24"
          fill="rgba(15, 23, 42, 0.82)"
          stroke={colors.secondary}
          strokeWidth="0.95"
        />
        <line x1="26" y1="24" x2="50" y2="12" stroke={colors.primary} strokeWidth="0.55" opacity="0.7" />
        <line x1="50" y1="12" x2="74" y2="24" stroke={colors.primary} strokeWidth="0.55" opacity="0.7" />
        <line x1="50" y1="12" x2="50" y2="36" stroke={colors.primary} strokeWidth="0.7" opacity="0.8" />

        {[...Array(getMiningGpuRows(tier))].map((_, idx) => {
          const y = 33 + idx * 8;
          return (
            <g key={`left-gpu-${idx}`}>
              <polygon
                points={`18,${y} 41,${y + 11} 41,${y + 15} 18,${y + 4}`}
                fill="rgba(15, 23, 42, 0.86)"
                stroke={colors.secondary}
                strokeWidth="0.65"
              />
              <line x1="21" y1={y + 4} x2="37" y2={y + 12} stroke={colors.primary} strokeWidth="0.55" opacity="0.72" />
            </g>
          );
        })}

        {fanSlots.map((slot, i) => (
          <g key={`right-fan-${i}`}>
            <ellipse
              cx={slot.cx}
              cy={slot.cy}
              rx={4.2 + tier * 0.25}
              ry={3.2 + tier * 0.18}
              fill="rgba(2, 6, 23, 0.86)"
              stroke={colors.secondary}
              strokeWidth="0.6"
            />
          </g>
        ))}

        {tier >= 3 && <line x1="50" y1="6" x2="50" y2="-1" stroke={colors.primary} strokeWidth="0.95" />}

        <polygon
          points="50,6 90,24 50,42 10,24"
          fill="none"
          stroke={tierGlow}
          strokeWidth="0.65"
          opacity={0.42}
        />
      </svg>
    </div>
  );
});

/** 3D companion with a small shadow. It only moves with transforms, so it costs no redraws. */
const RoomPet = React.memo(function RoomPet({ petId, facingRight, hovers = false }: { petId: string; facingRight: boolean; hovers?: boolean }) {
  const art = getPetArt(petId);
  if (!art) return null;
  const size = hovers ? 28 : 36;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="absolute left-1/2 -translate-x-1/2 rounded-full" style={{ width: size * 0.62, height: size * 0.2, bottom: hovers ? -9 : 0, background: 'radial-gradient(closest-side, rgba(2, 4, 12, 0.75), transparent)' }} />
      <Loop motion="float">
        <img src={art} alt="" draggable={false} style={{ width: size, height: size, maxWidth: 'none', transform: facingRight ? undefined : 'scaleX(-1)' }} />
      </Loop>
    </div>
  );
});

export const CSSCharacter = React.memo(function CSSCharacter({ 
  reaction = 'idle', 
  facingRight = true,
  skinPalette,
  accessoryId = 'none',
  capeId = 'none',
  wingId = 'none',
  headStyleId = 'default',
}: { 
  reaction?: CharacterReaction; 
  facingRight?: boolean;
  skinPalette?: SkinPalette;
  accessoryId?: string;
  capeId?: string;
  wingId?: string;
  headStyleId?: string;
}) {
  const isCheckpoint = reaction === 'checkpoint';
  const isCrit = reaction === 'crit';
  const isAchievement = reaction === 'achievement';
  const isPickup = reaction === 'pickup';
  const isReacting = reaction !== 'idle';
  
  const baseSkin = skinPalette || { primary: '#8b5cf6', secondary: '#6d28d9', glow: 'rgba(139, 92, 246, 0.6)', accent: '#a78bfa' };
  
  const isGradientSkin = baseSkin.paletteMode === 'gradient' || baseSkin.paletteMode === 'animated';
  const gradientStyle = isGradientSkin && baseSkin.gradientColors 
    ? `linear-gradient(135deg, ${baseSkin.gradientColors.join(', ')})` 
    : undefined;
  const animationDuration = baseSkin.animationSpeed || 3;

  

  const isHeadReplacement = headStyleId !== 'default';

  const getColor = () => {
    if (isCheckpoint) return { primary: '#fbbf24', secondary: '#f59e0b', glow: 'rgba(251, 191, 36, 0.8)', gradient: undefined, isAnimated: false };
    if (isCrit) return { primary: '#ef4444', secondary: '#dc2626', glow: 'rgba(239, 68, 68, 0.8)', gradient: undefined, isAnimated: false };
    if (isAchievement) return { primary: '#a855f7', secondary: '#9333ea', glow: 'rgba(168, 85, 247, 0.8)', gradient: undefined, isAnimated: false };
    if (isPickup) return { primary: '#22c55e', secondary: '#16a34a', glow: 'rgba(34, 197, 94, 0.8)', gradient: undefined, isAnimated: false };
    return { 
      primary: baseSkin.primary, 
      secondary: baseSkin.secondary, 
      glow: baseSkin.glow,
      gradient: gradientStyle,
      isAnimated: baseSkin.paletteMode === 'animated'
    };
  };
  
  const color = getColor();
  
  const gradientKeyframes = color.isAnimated ? `
    @keyframes gradientShift-${Math.random().toString(36).substr(2, 9)} {
      0% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }
  ` : '';
  
  const animatedGradientStyle = color.gradient ? {
    background: color.gradient,
    backgroundSize: color.isAnimated ? '200% 200%' : '100% 100%',
    animation: color.isAnimated ? `gradientShift ${animationDuration}s ease infinite` : 'none',
  } : undefined;
  
  return (
    <motion.div 
      className="relative" 
      style={{ width: 40, height: 55, zIndex: 0 }}
      animate={
        isCheckpoint ? { y: [0, -15, 0, -10, 0] } :
        isCrit ? { rotate: [0, -10, 10, -5, 5, 0] } :
        isAchievement ? { scale: [1, 1.2, 1, 1.1, 1], y: [0, -8, 0] } :
        isPickup ? { y: [0, -5, 0], scale: [1, 1.1, 1] } :
        {}
      }
      transition={
        isCheckpoint ? { duration: 0.6, ease: "easeOut" } :
        isCrit ? { duration: 0.4, ease: "easeInOut" } :
        isAchievement ? { duration: 0.8, ease: "easeOut" } :
        isPickup ? { duration: 0.4, ease: "easeOut" } :
        {}
      }
    >
      <Wearable id={wingId} />
      <Wearable id={capeId} />
      {isHeadReplacement ? <Wearable id={headStyleId} /> : (
        <motion.div
          className="absolute"
          style={{
            width: 18,
            height: 18,
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 3,
            background: isReacting 
              ? `linear-gradient(180deg, ${color.primary} 0%, ${color.secondary} 100%)`
              : 'linear-gradient(180deg, #1e1b4b 0%, #0f172a 100%)',
            border: `2px solid ${color.primary}`,
            borderRadius: '4px 4px 2px 2px',
            boxShadow: isReacting ? `0 0 20px ${color.glow}` : '0 0 10px rgba(6, 182, 212, 0.5)',
          }}
        >
          <motion.div 
            className="absolute"
            style={{
              top: '35%',
              left: '15%',
              right: '15%',
              height: '30%',
              background: `linear-gradient(90deg, ${color.primary} 0%, ${isReacting ? color.primary : '#22d3ee'} 50%, ${color.primary} 100%)`,
              borderRadius: '1px',
              boxShadow: `0 0 6px ${color.primary}`,
            }}
            animate={isCrit ? { opacity: [1, 0.5, 1] } : {}}
            transition={isCrit ? { duration: 0.2, repeat: 3 } : {}}
          />
        </motion.div>
      )}
      <Wearable id={accessoryId} />
      
      <motion.div
        className="absolute"
        style={{
          width: 6,
          height: 14,
          top: 18,
          left: -2,
          zIndex: 3,
          background: isReacting 
            ? `linear-gradient(180deg, ${color.primary} 0%, ${color.secondary} 100%)`
            : 'linear-gradient(180deg, #312e81 0%, #1e1b4b 100%)',
          border: `1px solid ${color.primary}`,
          borderRadius: '2px',
          transformOrigin: 'top center',
        }}
        animate={
          isCheckpoint || isAchievement ? { rotate: [-20, -70, -20] } :
          isCrit ? { rotate: [0, 15, 0] } :
          isPickup ? { rotate: [-10, -30, -10] } :
          {}
        }
        transition={{ duration: isCheckpoint || isAchievement ? 0.5 : 0.3, repeat: isCheckpoint || isAchievement ? 2 : 1 }}
      />
      
      <motion.div
        className="absolute"
        style={{
          width: 6,
          height: 14,
          top: 18,
          right: -2,
          zIndex: 3,
          background: isReacting 
            ? `linear-gradient(180deg, ${color.primary} 0%, ${color.secondary} 100%)`
            : 'linear-gradient(180deg, #312e81 0%, #1e1b4b 100%)',
          border: `1px solid ${color.primary}`,
          borderRadius: '2px',
          transformOrigin: 'top center',
        }}
        animate={
          isCheckpoint || isAchievement ? { rotate: [20, 70, 20] } :
          isCrit ? { rotate: [0, -15, 0] } :
          isPickup ? { rotate: [10, 30, 10] } :
          {}
        }
        transition={{ duration: isCheckpoint || isAchievement ? 0.5 : 0.3, repeat: isCheckpoint || isAchievement ? 2 : 1 }}
      />
      
      <motion.div
        className="absolute"
        style={{
          width: 24,
          height: 28,
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 3,
          ...(animatedGradientStyle && !isReacting ? animatedGradientStyle : {
            background: isReacting 
              ? `linear-gradient(180deg, ${color.primary} 0%, ${color.secondary} 100%)`
              : (color.gradient || 'linear-gradient(180deg, #312e81 0%, #1e1b4b 100%)'),
          }),
          border: `2px solid ${color.primary}`,
          borderRadius: '3px',
          boxShadow: isReacting ? `0 0 15px ${color.glow}` : (color.gradient ? `0 0 12px ${color.glow}` : '0 0 8px rgba(139, 92, 246, 0.4)'),
        }}
      >
        <div 
          className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-3 rounded-b-full"
          style={{ background: color.primary, opacity: 0.8 }}
        />
      </motion.div>
      
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 flex gap-1" style={{ zIndex: 3 }}>
        <motion.div 
          style={{ 
            width: 8, 
            height: 12, 
            background: isReacting ? color.secondary : '#1e1b4b', 
            border: `1px solid ${color.primary}`, 
            borderRadius: '1px' 
          }}
          animate={isCheckpoint || isAchievement ? { y: [0, -3, 0] } : {}}
          transition={{ duration: 0.3, repeat: isCheckpoint || isAchievement ? 2 : 0, delay: 0 }}
        />
        <motion.div 
          style={{ 
            width: 8, 
            height: 12, 
            background: isReacting ? color.secondary : '#1e1b4b', 
            border: `1px solid ${color.primary}`, 
            borderRadius: '1px' 
          }}
          animate={isCheckpoint || isAchievement ? { y: [0, -3, 0] } : {}}
          transition={{ duration: 0.3, repeat: isCheckpoint || isAchievement ? 2 : 0, delay: 0.15 }}
        />
      </div>
    </motion.div>
  );
});

const CharacterReactionText = React.memo(function CharacterReactionText({ reaction }: { reaction: CharacterReaction }) {
  const { language } = useI18n();
  if (reaction === 'idle') return null;
  
  const getText = () => {
    switch (reaction) {
      case 'checkpoint':
        if (language === 'ru') return 'КОНТРОЛЬНАЯ ТОЧКА!';
        if (language === 'zh-CN') return '检查点！';
        return 'CHECKPOINT!';
      case 'crit': return 'CRIT!';
      case 'achievement':
        if (language === 'tr') return 'BASARI!';
        if (language === 'pt-BR') return 'CONQUISTA!';
        if (language === 'es') return 'LOGRO!';
        if (language === 'ru') return 'ДОСТИЖЕНИЕ!';
        if (language === 'zh-CN') return '成就！';
        return 'ACHIEVEMENT!';
      case 'pickup': return 'BONUS!';
      default: return '';
    }
  };
  
  const getColor = () => {
    switch (reaction) {
      case 'checkpoint': return 'text-amber-400';
      case 'crit': return 'text-red-400';
      case 'achievement': return 'text-purple-400';
      case 'pickup': return 'text-green-400';
      default: return 'text-cyan-400';
    }
  };
  
  return (
    <motion.div
      className={`absolute -top-6 left-1/2 -translate-x-1/2 font-bold text-xs whitespace-nowrap ${getColor()}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: [0, 1, 1, 0], y: [10, 0, 0, -10] }}
      transition={{ duration: 1.2 }}
    >
      {getText()}
    </motion.div>
  );
});

const IsometricFloor = React.memo(function IsometricFloor({ themeColors, offsetX = 0, showCenters = false }: { themeColors: ThemeColors; offsetX?: number; showCenters?: boolean }) {
  const tiles: React.ReactElement[] = [];
  
  for (let row = 0; row < FLOOR_GRID_SIZE; row++) {
    for (let col = 0; col < FLOOR_GRID_SIZE; col++) {
      const { x, y } = gridToScreen(row, col);
      const isDark = (row + col) % 2 === 0;
      tiles.push(
        <div
          key={`tile-${row}-${col}`}
          className="absolute"
          style={{
            width: TILE_WIDTH,
            height: TILE_HEIGHT,
            left: x + offsetX,
            top: y,
            background: isDark 
              ? themeColors.floorLight
              : themeColors.floorDark,
            clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
            border: 'none',
          }}
        />
      );
      tiles.push(
        <svg
          key={`tile-border-${row}-${col}`}
          className="absolute pointer-events-none"
          style={{
            width: TILE_WIDTH,
            height: TILE_HEIGHT,
            left: x + offsetX,
            top: y,
          }}
          viewBox={`0 0 ${TILE_WIDTH} ${TILE_HEIGHT}`}
        >
          <polygon
            points={`${TILE_WIDTH/2},0 ${TILE_WIDTH},${TILE_HEIGHT/2} ${TILE_WIDTH/2},${TILE_HEIGHT} 0,${TILE_HEIGHT/2}`}
            fill="none"
            stroke={themeColors.gridBorder}
            strokeWidth="1"
          />
        </svg>
      );
      if (showCenters) {
        tiles.push(
          <div
            key={`tile-center-${row}-${col}`}
            className="absolute pointer-events-none"
            style={{
              left: x + offsetX + TILE_WIDTH / 2,
              top: y + TILE_HEIGHT / 2,
              transform: 'translate(-50%, -50%)',
              width: 6,
              height: 6,
              borderRadius: '9999px',
              background: 'rgba(34, 211, 238, 0.95)',
              boxShadow: '0 0 8px rgba(34, 211, 238, 0.95)',
              zIndex: 120,
            }}
          />
        );
      }
    }
  }
  
  return <>{tiles}</>;
});

export interface OrbitalPlanetConfig {
  type: 'crystal' | 'lava' | 'gas_giant' | 'nebula' | 'black_hole' | 'binary_star' | 'lightsaber_duel' | 'death_star';
  primaryColor: string;
  secondaryColor: string;
  accentColor?: string;
  ringColor?: string;
  hasRings?: boolean;
  hasAtmosphere?: boolean;
  hasMoons?: boolean;
  position?: { left: string; top: string };
  scale?: number;
}

export interface ThemeColors {
  background: string;
  nebula1: string;
  nebula2: string;
  floorLight: string;
  floorDark: string;
  gridBorder: string;
  orbitalPlanet?: OrbitalPlanetConfig;
}

export interface SkinPalette {
  primary: string;
  secondary: string;
  glow: string;
  accent: string;
  paletteMode?: 'solid' | 'gradient' | 'animated';
  gradientColors?: string[];
  animationSpeed?: number;
}

function SpaceSpriteGlyph({ sprite }: { sprite: SpaceSpriteConfig }) {
  switch (sprite.kind) {
    case 'satellite':
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <rect x="36" y="36" width="28" height="28" rx="6" fill="rgba(15, 23, 42, 0.82)" stroke={sprite.accent} strokeWidth="3" />
          <rect x="8" y="40" width="24" height="20" rx="3" fill="rgba(15, 23, 42, 0.75)" stroke={sprite.accent} strokeWidth="2" />
          <rect x="68" y="40" width="24" height="20" rx="3" fill="rgba(15, 23, 42, 0.75)" stroke={sprite.accent} strokeWidth="2" />
          <line x1="32" y1="50" x2="36" y2="50" stroke={sprite.accent} strokeWidth="2" />
          <line x1="64" y1="50" x2="68" y2="50" stroke={sprite.accent} strokeWidth="2" />
          <circle cx="50" cy="50" r="5" fill={sprite.secondary} opacity="0.65" />
        </svg>
      );
    case 'crystal':
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <polygon points="50,8 80,38 50,92 20,38" fill="rgba(15, 23, 42, 0.78)" stroke={sprite.accent} strokeWidth="3" />
          <polygon points="50,22 66,40 50,72 34,40" fill={sprite.secondary} opacity="0.45" />
          <line x1="50" y1="8" x2="50" y2="92" stroke={sprite.accent} strokeWidth="1.8" opacity="0.7" />
        </svg>
      );
    case 'relic':
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <circle cx="50" cy="50" r="32" stroke={sprite.accent} strokeWidth="3" opacity="0.8" />
          <circle cx="50" cy="50" r="18" stroke={sprite.secondary} strokeWidth="2" opacity="0.72" />
          <circle cx="50" cy="50" r="8" fill={sprite.secondary} opacity="0.5" />
          <path d="M18 50 H82 M50 18 V82" stroke={sprite.accent} strokeWidth="1.6" opacity="0.55" />
        </svg>
      );
    case 'drone':
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <polygon points="50,22 68,34 68,56 50,68 32,56 32,34" fill="rgba(15, 23, 42, 0.78)" stroke={sprite.accent} strokeWidth="3" />
          <circle cx="26" cy="30" r="7" fill="rgba(15, 23, 42, 0.82)" stroke={sprite.accent} strokeWidth="2" />
          <circle cx="74" cy="30" r="7" fill="rgba(15, 23, 42, 0.82)" stroke={sprite.accent} strokeWidth="2" />
          <circle cx="26" cy="70" r="7" fill="rgba(15, 23, 42, 0.82)" stroke={sprite.accent} strokeWidth="2" />
          <circle cx="74" cy="70" r="7" fill="rgba(15, 23, 42, 0.82)" stroke={sprite.accent} strokeWidth="2" />
          <circle cx="50" cy="45" r="5" fill={sprite.secondary} opacity="0.7" />
        </svg>
      );
    case 'comet':
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <path d="M8 50 C26 38, 38 30, 60 32 C50 39, 46 47, 48 55 C36 58, 22 60, 8 50 Z" fill={sprite.secondary} opacity="0.36" />
          <path d="M12 50 C28 46, 42 44, 58 47" stroke={sprite.accent} strokeWidth="2" opacity="0.5" />
          <circle cx="72" cy="50" r="15" fill="rgba(15, 23, 42, 0.8)" stroke={sprite.accent} strokeWidth="3" />
          <circle cx="72" cy="50" r="6" fill={sprite.secondary} opacity="0.62" />
        </svg>
      );
    case 'rift':
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <ellipse cx="50" cy="50" rx="32" ry="17" fill="rgba(15, 23, 42, 0.42)" stroke={sprite.accent} strokeWidth="3" strokeDasharray="6 4" />
          <ellipse cx="50" cy="50" rx="17" ry="8" fill="rgba(2, 6, 23, 0.72)" stroke={sprite.secondary} strokeWidth="2" />
          <path d="M30 50 C40 42, 60 58, 70 50" stroke={sprite.accent} strokeWidth="1.6" opacity="0.65" />
        </svg>
      );
    case 'whale':
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <path d="M10 56 C24 31, 62 24, 88 44 C76 43, 74 59, 86 66 C61 84, 24 79, 10 56 Z" fill="rgba(15, 23, 42, 0.78)" stroke={sprite.accent} strokeWidth="3" />
          <path d="M64 48 L78 38 L74 54 Z" fill={sprite.secondary} opacity="0.55" />
          <circle cx="32" cy="50" r="3.5" fill={sprite.secondary} opacity="0.72" />
        </svg>
      );
    case 'asteroid':
    default:
      return (
        <svg width="100%" height="100%" viewBox="0 0 100 100" fill="none">
          <polygon points="18,48 36,20 66,16 84,42 72,78 30,84" fill="rgba(15, 23, 42, 0.75)" stroke={sprite.accent} strokeWidth="3" />
          <line x1="36" y1="28" x2="58" y2="34" stroke={sprite.secondary} strokeWidth="1.8" opacity="0.65" />
          <circle cx="58" cy="56" r="5" fill={sprite.secondary} opacity="0.42" />
        </svg>
      );
  }
}

function AscensionSpacePhenomena({ ascensionLevel = 0, reducedEffects = false }: { ascensionLevel?: number; reducedEffects?: boolean }) {
  const spaceField = useMemo(() => buildAscensionSpaceField(ascensionLevel), [ascensionLevel]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 1 }}>
      <div className="absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-cyan-400/5 via-violet-400/5 to-transparent" />

      {spaceField.staticSprites.map((sprite) => {
        const baseStyle: React.CSSProperties = {
          left: `${sprite.x}%`,
          top: `${sprite.y}%`,
          width: sprite.size,
          height: sprite.size,
          opacity: sprite.opacity,
          transform: `rotate(${sprite.rotate}deg)`,
        };

        if (sprite.motion === 'idle') {
          return (
            <div key={sprite.id} className="absolute" style={baseStyle}>
              <SpaceSpriteGlyph sprite={sprite} />
            </div>
          );
        }

        return (
          <motion.div
            key={sprite.id}
            className="absolute"
            style={baseStyle}
            animate={{
              x: [0, sprite.driftX, 0],
              y: [0, -sprite.driftY, 0],
              opacity: [sprite.opacity * 0.72, sprite.opacity, sprite.opacity * 0.72],
            }}
            transition={{
              duration: sprite.duration + 2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: sprite.delay,
            }}
          >
            <SpaceSpriteGlyph sprite={sprite} />
          </motion.div>
        );
      })}

      {spaceField.animatedSprites.map((sprite) => (
        reducedEffects ? (
          <div
            key={sprite.id}
            className="absolute"
            style={{
              left: `${sprite.x}%`,
              top: `${sprite.y}%`,
              width: sprite.size,
              height: sprite.size,
              opacity: sprite.opacity * 0.8,
            }}
          >
            <SpaceSpriteGlyph sprite={sprite} />
          </div>
        ) : (
          <motion.div
            key={sprite.id}
            className="absolute"
            style={{
              left: `${sprite.x}%`,
              top: `${sprite.y}%`,
              width: sprite.size,
              height: sprite.size,
              opacity: sprite.opacity,
            }}
            animate={{
              x: sprite.motion === 'sweep'
                ? [0, sprite.driftX]
                : [0, sprite.driftX, 0, -sprite.driftX * 0.4, 0],
              y: sprite.motion === 'sweep'
                ? [0, sprite.driftY]
                : [0, -sprite.driftY, sprite.driftY * 0.35, 0],
              rotate: [sprite.rotate, sprite.rotate + (sprite.motion === 'sweep' ? 18 : 10), sprite.rotate],
              scale: sprite.kind === 'rift' || sprite.kind === 'relic'
                ? [1, 1.13, 0.98, 1]
                : [1, 1.05, 1],
              opacity: [sprite.opacity * 0.58, sprite.opacity, sprite.opacity * 0.7],
            }}
            transition={{
              duration: sprite.duration,
              repeat: Infinity,
              ease: sprite.motion === 'sweep' ? 'linear' : 'easeInOut',
              delay: sprite.delay,
            }}
          >
            <SpaceSpriteGlyph sprite={sprite} />
          </motion.div>
        )
      ))}
    </div>
  );
}

function AmbientPlanets({ ascensionLevel = 0, reducedEffects = false }: { ascensionLevel?: number; reducedEffects?: boolean }) {
  const planets = useMemo(() => buildAmbientPlanets(ascensionLevel), [ascensionLevel]);
  const stars = useMemo(() => buildAmbientStars(ascensionLevel), [ascensionLevel]);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 1 }}>
      {planets.map((planet) => {
        const planetVisual = (
          <svg width={planet.size} height={planet.size} viewBox="0 0 24 24">
            <defs>
              <radialGradient id={`planet-grad-${ascensionLevel}-${planet.id}`} cx="35%" cy="35%">
                <stop offset="0%" stopColor={planet.color1} />
                <stop offset="100%" stopColor={planet.color2} />
              </radialGradient>
            </defs>
            <circle cx="12" cy="12" r="10" fill={`url(#planet-grad-${ascensionLevel}-${planet.id})`} />
            {planet.type === 'gas' && (
              <>
                <ellipse cx="12" cy="9" rx="7" ry="1.5" fill="rgba(255,255,255,0.1)" />
                <ellipse cx="12" cy="12" rx="8" ry="1" fill="rgba(255,255,255,0.08)" />
                <ellipse cx="12" cy="15" rx="6" ry="1" fill="rgba(0,0,0,0.15)" />
              </>
            )}
            {planet.type === 'rocky' && (
              <>
                <circle cx="8" cy="10" r="2" fill="rgba(0,0,0,0.2)" />
                <circle cx="14" cy="14" r="1.5" fill="rgba(0,0,0,0.15)" />
                <circle cx="10" cy="15" r="1" fill="rgba(0,0,0,0.1)" />
              </>
            )}
            {planet.type === 'ice' && (
              <>
                <ellipse cx="12" cy="6" rx="4" ry="2" fill="rgba(255,255,255,0.3)" />
                <ellipse cx="12" cy="18" rx="4" ry="2" fill="rgba(255,255,255,0.2)" />
              </>
            )}
            {planet.type === 'ringed' && planet.ringColor && (
              <ellipse
                cx="12"
                cy="12"
                rx="14"
                ry="4"
                fill="none"
                stroke={planet.ringColor}
                strokeWidth="1.5"
                transform="rotate(-20 12 12)"
              />
            )}
            <ellipse cx="8" cy="8" rx="3" ry="2" fill="rgba(255,255,255,0.15)" />
          </svg>
        );

        if (reducedEffects) {
          return (
            <div
              key={`ambient-planet-${planet.id}`}
              className="absolute"
              style={{
                left: `${planet.x}%`,
                top: `${planet.y}%`,
                width: planet.size,
                height: planet.size,
                opacity: 0.74,
              }}
            >
              {planetVisual}
            </div>
          );
        }

        return (
          <motion.div
            key={`ambient-planet-${planet.id}`}
            className="absolute"
            style={{
              left: `${planet.x}%`,
              top: `${planet.y}%`,
              width: planet.size,
              height: planet.size,
            }}
            animate={{
              y: [0, -3, 0, 3, 0],
              opacity: [0.64, 0.84, 0.64],
            }}
            transition={{
              duration: planet.orbitDuration / 10,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            {planetVisual}
          </motion.div>
        );
      })}

      {stars.map((star) => (
        <motion.div
          key={star.id}
          className="absolute rounded-full"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: star.size,
            height: star.size,
            background: star.color,
          }}
          animate={{
            opacity: [star.opacity * 0.45, star.opacity, star.opacity * 0.45],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: star.duration,
            repeat: Infinity,
            delay: star.delay,
          }}
        />
      ))}
    </div>
  );
}

function OrbitalPlanetView({ planet, reducedEffects = false }: { planet: OrbitalPlanetConfig; reducedEffects?: boolean }) {
  const renderPlanet = () => {
    switch (planet.type) {
      case 'crystal':
        return (
          <motion.svg 
            width="200" 
            height="200" 
            viewBox="0 0 200 200"
            style={{ filter: reducedEffects ? 'none' : `drop-shadow(0 0 30px ${planet.primaryColor})` }}
            animate={reducedEffects ? undefined : { rotate: 360 }}
            transition={reducedEffects ? undefined : { duration: 300, repeat: Infinity, ease: "linear" }}
          >
            <defs>
              <radialGradient id="ice-planet-grad" cx="30%" cy="30%">
                <stop offset="0%" stopColor={planet.accentColor || '#dbeafe'} />
                <stop offset="50%" stopColor={planet.primaryColor} />
                <stop offset="100%" stopColor={planet.secondaryColor} />
              </radialGradient>
            </defs>
            <circle cx="100" cy="100" r="90" fill="url(#ice-planet-grad)" />
            <ellipse cx="100" cy="40" rx="60" ry="15" fill="rgba(255,255,255,0.3)" />
            <ellipse cx="100" cy="160" rx="60" ry="15" fill="rgba(255,255,255,0.2)" />
            {[...Array(8)].map((_, i) => (
              <motion.ellipse
                key={`crystal-band-${i}`}
                cx="100"
                cy={30 + i * 20}
                rx={70 - i * 5}
                ry={3 + Math.random() * 2}
                fill="rgba(255,255,255,0.15)"
                animate={{ opacity: [0.1, 0.3, 0.1] }}
                transition={{ duration: 3 + i * 0.5, repeat: Infinity }}
              />
            ))}
            {planet.hasMoons && (
              <>
                <motion.circle cx="170" cy="50" r="12" fill={planet.secondaryColor}
                  animate={{ x: [0, 10, 0], y: [0, 5, 0] }}
                  transition={{ duration: 8, repeat: Infinity }}
                />
                <motion.circle cx="40" cy="150" r="8" fill={planet.accentColor}
                  animate={{ x: [0, -8, 0], y: [0, 8, 0] }}
                  transition={{ duration: 6, repeat: Infinity }}
                />
              </>
            )}
          </motion.svg>
        );
      case 'lava':
        return (
          <motion.svg 
            width="220" 
            height="220" 
            viewBox="0 0 220 220"
            style={{ filter: reducedEffects ? 'none' : `drop-shadow(0 0 40px ${planet.primaryColor})` }}
          >
            <defs>
              <radialGradient id="lava-planet-grad" cx="40%" cy="40%">
                <stop offset="0%" stopColor={planet.accentColor || '#fbbf24'} />
                <stop offset="40%" stopColor={planet.primaryColor} />
                <stop offset="100%" stopColor={planet.secondaryColor} />
              </radialGradient>
            </defs>
            <circle cx="110" cy="110" r="100" fill="url(#lava-planet-grad)" />
            {[...Array(12)].map((_, i) => (
              <motion.ellipse
                key={`lava-flow-${i}`}
                cx={50 + (i % 4) * 40}
                cy={40 + Math.floor(i / 4) * 50}
                rx={8 + Math.random() * 12}
                ry={4 + Math.random() * 8}
                fill={planet.accentColor}
                animate={{ 
                  opacity: [0.3, 0.8, 0.3],
                  scale: [1, 1.2, 1]
                }}
                transition={{ duration: 1.5 + i * 0.2, repeat: Infinity }}
              />
            ))}
            {planet.hasAtmosphere && (
              <ellipse cx="110" cy="30" rx="80" ry="20" fill="rgba(251, 191, 36, 0.2)" />
            )}
          </motion.svg>
        );
      case 'gas_giant':
        return (
          <motion.svg 
            width="260" 
            height="200" 
            viewBox="0 0 260 200"
            style={{ filter: reducedEffects ? 'none' : `drop-shadow(0 0 35px ${planet.primaryColor})` }}
            animate={{ rotate: [0, 1, 0, -1, 0] }}
            transition={{ duration: 20, repeat: Infinity }}
          >
            <defs>
              <radialGradient id="gas-giant-grad" cx="35%" cy="35%">
                <stop offset="0%" stopColor={planet.accentColor || '#e879f9'} />
                <stop offset="50%" stopColor={planet.primaryColor} />
                <stop offset="100%" stopColor={planet.secondaryColor} />
              </radialGradient>
            </defs>
            <ellipse cx="130" cy="100" rx="110" ry="85" fill="url(#gas-giant-grad)" />
            {[...Array(10)].map((_, i) => (
              <motion.ellipse
                key={`storm-band-${i}`}
                cx="130"
                cy={25 + i * 17}
                rx={100 - Math.abs(i - 5) * 8}
                ry={4 + Math.random() * 3}
                fill={i % 2 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.15)'}
                animate={{ opacity: [0.1, 0.25, 0.1] }}
                transition={{ duration: 4 + i * 0.5, repeat: Infinity }}
              />
            ))}
            <motion.ellipse cx="100" cy="90" rx="25" ry="18" fill={planet.accentColor} opacity="0.6"
              animate={{ scale: [1, 1.1, 1], rotate: [0, 5, 0] }}
              transition={{ duration: 5, repeat: Infinity }}
            />
            {planet.hasRings && (
              <ellipse cx="130" cy="100" rx="130" ry="25" fill="none" 
                stroke={planet.ringColor} strokeWidth="8" opacity="0.6"
                transform="rotate(-15 130 100)" />
            )}
          </motion.svg>
        );
      case 'black_hole':
        return (
          <motion.div className="relative" style={{ width: 200, height: 200 }}>
            <motion.svg 
              width="200" 
              height="200" 
              viewBox="0 0 200 200"
              animate={{ rotate: 360 }}
              transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            >
              <defs>
                <radialGradient id="black-hole-grad" cx="50%" cy="50%">
                  <stop offset="0%" stopColor="#000" />
                  <stop offset="40%" stopColor={planet.primaryColor} />
                  <stop offset="80%" stopColor={planet.secondaryColor} />
                  <stop offset="100%" stopColor="transparent" />
                </radialGradient>
              </defs>
              <circle cx="100" cy="100" r="40" fill="#000" />
              <circle cx="100" cy="100" r="50" fill="url(#black-hole-grad)" />
              {planet.hasRings && (
                <motion.ellipse cx="100" cy="100" rx="95" ry="25" fill="none" 
                  stroke={planet.accentColor} strokeWidth="6"
                  style={{ filter: reducedEffects ? 'none' : `drop-shadow(0 0 15px ${planet.accentColor})` }}
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                />
              )}
            </motion.svg>
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{ 
                background: `radial-gradient(circle at 50% 50%, transparent 20%, ${planet.accentColor} 40%, transparent 60%)`,
                filter: reducedEffects ? 'none' : `blur(10px)`
              }}
              animate={{ rotate: -360, scale: [1, 1.1, 1] }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            />
          </motion.div>
        );
      case 'binary_star':
        return (
          <motion.svg 
            width="240" 
            height="180" 
            viewBox="0 0 240 180"
          >
            <defs>
              <radialGradient id="star1-grad" cx="30%" cy="30%">
                <stop offset="0%" stopColor="#fff" />
                <stop offset="50%" stopColor={planet.primaryColor} />
                <stop offset="100%" stopColor={planet.primaryColor} />
              </radialGradient>
              <radialGradient id="star2-grad" cx="30%" cy="30%">
                <stop offset="0%" stopColor="#fff" />
                <stop offset="50%" stopColor={planet.secondaryColor} />
                <stop offset="100%" stopColor={planet.secondaryColor} />
              </radialGradient>
            </defs>
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: '120px 90px' }}
            >
              <motion.circle cx="70" cy="90" r="45" fill="url(#star1-grad)"
                style={{ filter: reducedEffects ? 'none' : `drop-shadow(0 0 30px ${planet.primaryColor})` }}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <motion.circle cx="170" cy="90" r="35" fill="url(#star2-grad)"
                style={{ filter: reducedEffects ? 'none' : `drop-shadow(0 0 25px ${planet.secondaryColor})` }}
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              />
            </motion.g>
            <motion.path 
              d="M85 90 Q120 70 155 90" 
              stroke={planet.accentColor} 
              strokeWidth="3" 
              fill="none"
              opacity="0.5"
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          </motion.svg>
        );
      case 'nebula':
        return (
          <motion.div className="relative" style={{ width: 280, height: 200 }}>
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={`nebula-cloud-${i}`}
                className="absolute rounded-full"
                style={{
                  width: 80 + i * 30,
                  height: 60 + i * 20,
                  left: 40 + i * 15,
                  top: 30 + i * 10,
                  background: `radial-gradient(ellipse, ${i % 2 === 0 ? planet.primaryColor : planet.secondaryColor} 0%, transparent 70%)`,
                  filter: reducedEffects ? 'none' : 'blur(15px)',
                }}
                animate={{ 
                  scale: [1, 1.1, 1],
                  opacity: [0.4, 0.7, 0.4],
                  x: [0, 10, 0],
                }}
                transition={{ duration: 5 + i * 2, repeat: Infinity }}
              />
            ))}
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={`nebula-star-${i}`}
                className="absolute rounded-full bg-white"
                style={{
                  width: 2 + (i % 3),
                  height: 2 + (i % 3),
                  left: `${10 + (i * 17) % 80}%`,
                  top: `${15 + (i * 23) % 70}%`,
                }}
                animate={{ opacity: [0.3, 1, 0.3], scale: [1, 1.5, 1] }}
                transition={{ duration: 2 + i * 0.3, repeat: Infinity }}
              />
            ))}
          </motion.div>
        );
      case 'death_star':
        return (
          <motion.div className="relative" style={{ width: 180, height: 170 }}>
            {/* Death Star - sized to not interfere with tiles */}
            <motion.div 
              className="absolute"
              style={{ left: 10, top: 5 }}
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 400, repeat: Infinity, ease: "linear" }}
            >
              <svg width="160" height="160" viewBox="0 0 260 260" style={{ filter: reducedEffects ? 'none' : 'drop-shadow(0 0 20px rgba(100, 100, 100, 0.5))' }}>
                <defs>
                  <radialGradient id="deathStarGrad" cx="35%" cy="35%">
                    <stop offset="0%" stopColor="#9ca3af" />
                    <stop offset="40%" stopColor="#6b7280" />
                    <stop offset="70%" stopColor="#4b5563" />
                    <stop offset="100%" stopColor="#1f2937" />
                  </radialGradient>
                  <radialGradient id="superlaserGrad" cx="50%" cy="50%">
                    <stop offset="0%" stopColor="#22c55e" />
                    <stop offset="50%" stopColor="#16a34a" />
                    <stop offset="100%" stopColor="#14532d" />
                  </radialGradient>
                  <filter id="deathStarGlow">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                
                {/* Main sphere */}
                <circle cx="130" cy="130" r="120" fill="url(#deathStarGrad)" stroke="#374151" strokeWidth="2" />
                
                {/* Superlaser dish - the iconic concave dish */}
                <ellipse cx="80" cy="90" rx="45" ry="45" fill="#1f2937" stroke="#374151" strokeWidth="1.5" />
                <ellipse cx="80" cy="90" rx="35" ry="35" fill="#111827" />
                <ellipse cx="80" cy="90" rx="22" ry="22" fill="url(#superlaserGrad)" filter="url(#deathStarGlow)" />
                <motion.ellipse 
                  cx="80" cy="90" rx="12" ry="12" 
                  fill="#4ade80"
                  animate={{ opacity: [0.6, 1, 0.6], scale: [0.9, 1.1, 0.9] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  style={{ filter: reducedEffects ? 'none' : 'drop-shadow(0 0 10px #22c55e)' }}
                />
                
                {/* Equatorial trench */}
                <path d="M10 130 Q130 145 250 130" stroke="#1f2937" strokeWidth="8" fill="none" />
                <path d="M10 130 Q130 145 250 130" stroke="#374151" strokeWidth="1" fill="none" />
                
                {/* Surface detail lines - horizontal */}
                <path d="M25 80 Q130 70 235 80" stroke="#4b5563" strokeWidth="0.8" fill="none" opacity="0.6" />
                <path d="M15 100 Q130 92 245 100" stroke="#4b5563" strokeWidth="0.8" fill="none" opacity="0.6" />
                <path d="M15 160 Q130 168 245 160" stroke="#4b5563" strokeWidth="0.8" fill="none" opacity="0.6" />
                <path d="M20 180 Q130 190 240 180" stroke="#4b5563" strokeWidth="0.8" fill="none" opacity="0.6" />
                <path d="M35 200 Q130 215 225 200" stroke="#4b5563" strokeWidth="0.8" fill="none" opacity="0.6" />
                
                {/* Surface panels and structures */}
                <rect x="150" y="60" width="30" height="20" fill="#374151" stroke="#4b5563" strokeWidth="0.5" rx="1" />
                <rect x="190" y="80" width="25" height="15" fill="#374151" stroke="#4b5563" strokeWidth="0.5" rx="1" />
                <rect x="170" y="100" width="20" height="12" fill="#374151" stroke="#4b5563" strokeWidth="0.5" rx="1" />
                <rect x="140" y="160" width="35" height="25" fill="#374151" stroke="#4b5563" strokeWidth="0.5" rx="1" />
                <rect x="185" y="150" width="28" height="18" fill="#374151" stroke="#4b5563" strokeWidth="0.5" rx="1" />
                <rect x="100" y="180" width="40" height="22" fill="#374151" stroke="#4b5563" strokeWidth="0.5" rx="1" />
                <rect x="150" y="195" width="30" height="16" fill="#374151" stroke="#4b5563" strokeWidth="0.5" rx="1" />
                
                {/* Small window lights */}
                {[...Array(12)].map((_, i) => (
                  <motion.rect
                    key={`window-${i}`}
                    x={100 + (i % 4) * 35 + Math.random() * 10}
                    y={70 + Math.floor(i / 4) * 50 + Math.random() * 10}
                    width="3"
                    height="2"
                    fill="#fbbf24"
                    animate={{ opacity: [0.3, 0.8, 0.3] }}
                    transition={{ duration: 1 + Math.random(), repeat: Infinity, delay: Math.random() }}
                  />
                ))}
                
                {/* Docking bays */}
                <rect x="200" y="115" width="15" height="8" fill="#111827" stroke="#374151" strokeWidth="0.5" />
                <rect x="175" y="130" width="12" height="6" fill="#111827" stroke="#374151" strokeWidth="0.5" />
              </svg>
            </motion.div>
            
            {/* Superlaser beam charging effect */}
            <motion.div
              className="absolute"
              style={{ left: 55, top: 55 }}
              animate={{ 
                scale: [1, 1.3, 1],
                opacity: [0.4, 0.8, 0.4]
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <div 
                className="rounded-full"
                style={{ 
                  width: 14, 
                  height: 14, 
                  background: 'radial-gradient(circle, #4ade80 0%, #22c55e 50%, transparent 70%)',
                  filter: reducedEffects ? 'none' : 'drop-shadow(0 0 15px #22c55e)'
                }}
              />
            </motion.div>
          </motion.div>
        );
      default:
        return null;
    }
  };

  const position = planet.position || { left: '5%', top: '5%' };
  const scale = planet.scale || 1;
  
  return (
    <div 
      className="absolute pointer-events-none" 
      style={{ 
        zIndex: 2,
        left: position.left,
        top: position.top,
        opacity: 0.85,
        transform: `scale(${scale})`,
        transformOrigin: 'top left',
      }}
    >
      {renderPlanet()}
    </div>
  );
}

function TravelingSpaceship({ ascensionLevel = 0, reducedEffects = false }: { ascensionLevel?: number; reducedEffects?: boolean }) {
  const safeAscension = Math.max(0, Math.floor(ascensionLevel));
  const [spaceships, setSpaceships] = useState<SpaceshipState[]>([]);
  
  useEffect(() => {
    let isActive = true;
    let nextTimeout: NodeJS.Timeout | null = null;
    
    const spawnSpaceship = () => {
      if (!isActive) return;
      
      const spawnedShip = createSpaceship(safeAscension);
      setSpaceships((prev) => {
        const next = [...prev, spawnedShip];
        if (next.length > 4) return next.slice(next.length - 4);
        return next;
      });

      scheduleNext();
    };
    
    const scheduleNext = () => {
      if (!isActive) return;
      const minDelay = Math.max(5500, 22000 - safeAscension * 420);
      const rangeDelay = Math.max(8000, 28000 - safeAscension * 300);
      const delay = minDelay + Math.random() * rangeDelay;
      nextTimeout = setTimeout(spawnSpaceship, delay);
    };
    
    const initialDelay = Math.max(2500, 7000 - safeAscension * 120) + Math.random() * 6000;
    nextTimeout = setTimeout(spawnSpaceship, initialDelay);
    
    return () => {
      isActive = false;
      if (nextTimeout) clearTimeout(nextTimeout);
    };
  }, [safeAscension]);

  const renderSpaceship = (spaceship: SpaceshipState) => {
    const { type, size } = spaceship;
    
    if (type === 'ufo') {
      return (
        <svg width={size * 2} height={size} viewBox="0 0 24 12" fill="none">
          <ellipse cx="12" cy="8" rx="10" ry="3" fill="rgba(100, 116, 139, 0.6)" />
          <ellipse cx="12" cy="8" rx="10" ry="3" stroke="rgba(6, 182, 212, 0.5)" strokeWidth="0.5" />
          <ellipse cx="12" cy="6" rx="5" ry="4" fill="rgba(71, 85, 105, 0.7)" />
          <ellipse cx="12" cy="5" rx="3" ry="2" fill="rgba(6, 182, 212, 0.3)" />
          <circle cx="5" cy="9" r="0.8" fill="rgba(6, 182, 212, 0.8)" className="animate-pulse" />
          <circle cx="12" cy="10" r="0.8" fill="rgba(139, 92, 246, 0.8)" className="animate-pulse" />
          <circle cx="19" cy="9" r="0.8" fill="rgba(6, 182, 212, 0.8)" className="animate-pulse" />
        </svg>
      );
    }
    
    if (type === 'rocket') {
      const isGoingRight = spaceship.endX > spaceship.startX;
      return (
        <svg 
          width={size * 1.5} 
          height={size} 
          viewBox="0 0 20 12" 
          fill="none"
          style={{ transform: isGoingRight ? 'scaleX(1)' : 'scaleX(-1)' }}
        >
          <path d="M2 6 L8 3 L16 3 L18 6 L16 9 L8 9 Z" fill="rgba(100, 116, 139, 0.6)" />
          <path d="M16 3 L20 6 L16 9" fill="rgba(226, 232, 240, 0.5)" />
          <ellipse cx="12" cy="6" rx="2" ry="1.5" fill="rgba(6, 182, 212, 0.4)" />
          <path d="M2 6 L0 4 L1 6 L0 8 Z" fill="rgba(251, 146, 60, 0.7)" className="animate-pulse" />
          <circle cx="6" cy="6" r="0.5" fill="rgba(6, 182, 212, 0.8)" />
        </svg>
      );
    }

    if (type === 'frigate') {
      const isGoingRight = spaceship.endX > spaceship.startX;
      return (
        <svg
          width={size * 2.2}
          height={size * 1.1}
          viewBox="0 0 40 16"
          fill="none"
          style={{ transform: isGoingRight ? 'scaleX(1)' : 'scaleX(-1)' }}
        >
          <path d="M2 8 L10 3 L30 3 L38 8 L30 13 L10 13 Z" fill="rgba(71, 85, 105, 0.6)" />
          <path d="M30 3 L40 8 L30 13" fill="rgba(167, 139, 250, 0.45)" />
          <rect x="13" y="5" width="12" height="6" rx="1.6" fill="rgba(34, 211, 238, 0.36)" />
          <circle cx="18" cy="8" r="1.2" fill="rgba(167, 139, 250, 0.9)" />
          <circle cx="23" cy="8" r="1" fill="rgba(34, 211, 238, 0.9)" />
          <path d="M2 8 L-2 6 L0 8 L-2 10 Z" fill="rgba(251, 191, 36, 0.7)" className="animate-pulse" />
          <path d="M2 8 L-4 7 L-2 8 L-4 9 Z" fill="rgba(244, 114, 182, 0.55)" className="animate-pulse" />
        </svg>
      );
    }

    if (type === 'asteroid') {
      return (
        <svg width={size * 1.4} height={size * 1.1} viewBox="0 0 34 24" fill="none">
          <path d="M2 14 L6 6 L15 3 L25 4 L31 10 L30 18 L22 22 L12 21 L5 19 Z" fill="rgba(71, 85, 105, 0.68)" />
          <path d="M10 8 L16 6 L22 8 L18 12 L11 12 Z" fill="rgba(148, 163, 184, 0.45)" />
          <circle cx="11" cy="16" r="1.4" fill="rgba(15, 23, 42, 0.6)" />
          <circle cx="20" cy="14" r="1.2" fill="rgba(15, 23, 42, 0.6)" />
          <path d="M0 13 L-8 11 L-14 10" stroke="rgba(244, 114, 182, 0.5)" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M0 15 L-10 15 L-17 16" stroke="rgba(34, 211, 238, 0.45)" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );
    }

    if (type === 'voyager1') {
      const isGoingRight = spaceship.endX > spaceship.startX;
      return (
        <svg
          width={size * 1.9}
          height={size}
          viewBox="0 0 42 20"
          fill="none"
          style={{ transform: isGoingRight ? 'scaleX(1)' : 'scaleX(-1)' }}
        >
          <path d="M8 10 L16 5 L30 5 L36 10 L30 15 L16 15 Z" fill="rgba(99, 102, 241, 0.24)" stroke="rgba(34, 211, 238, 0.62)" strokeWidth="1.2" />
          <rect x="18" y="7" width="8" height="6" rx="1.4" fill="rgba(34, 211, 238, 0.38)" />
          <circle cx="22" cy="10" r="1.2" fill="rgba(125, 211, 252, 0.9)" />
          <path d="M36 10 L41 10" stroke="rgba(203, 213, 225, 0.72)" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="6.5" cy="10" r="3.2" fill="rgba(59, 130, 246, 0.22)" stroke="rgba(125, 211, 252, 0.65)" strokeWidth="0.9" />
          <path d="M4.5 8.3 L3.8 6.2 M4.5 11.7 L3.8 13.8" stroke="rgba(125, 211, 252, 0.6)" strokeWidth="0.75" strokeLinecap="round" />
          <path d="M8 10 L2.8 10" stroke="rgba(125, 211, 252, 0.55)" strokeWidth="0.75" strokeLinecap="round" />
          <path d="M8 10 L0 8 L-4 7" stroke="rgba(217, 70, 239, 0.45)" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      );
    }
    
    const isGoingRight = spaceship.endX > spaceship.startX;
    return (
      <svg 
        width={size * 2} 
        height={size} 
        viewBox="0 0 28 12" 
        fill="none"
        style={{ transform: isGoingRight ? 'scaleX(1)' : 'scaleX(-1)' }}
      >
        <path d="M4 6 L10 2 L24 2 L28 6 L24 10 L10 10 Z" fill="rgba(100, 116, 139, 0.5)" />
        <path d="M24 2 L28 6 L24 10" fill="rgba(203, 213, 225, 0.4)" />
        <rect x="12" y="4" width="8" height="4" rx="1" fill="rgba(6, 182, 212, 0.3)" />
        <path d="M8 10 L6 12 L10 10" fill="rgba(71, 85, 105, 0.6)" />
        <path d="M16 10 L14 12 L18 10" fill="rgba(71, 85, 105, 0.6)" />
        <path d="M4 6 L1 4 L2 6 L1 8 Z" fill="rgba(251, 146, 60, 0.6)" className="animate-pulse" />
        <path d="M4 6 L0 5 L1 6 L0 7 Z" fill="rgba(250, 204, 21, 0.5)" className="animate-pulse" />
      </svg>
    );
  };
  

  if (spaceships.length === 0) return null;

  return (
    <>
      {spaceships.map((spaceship) => {
        const shipTilt =
          spaceship.type === 'asteroid'
            ? {
                rotate: [0, 360],
              }
            : spaceship.type === 'voyager1'
              ? {
                  rotate: [-6, 6, -6],
                  y: [0, -1.2, 0],
                }
              : undefined;

        return (
          <motion.div
            key={spaceship.id}
            className="absolute pointer-events-none z-5"
            onAnimationComplete={() => {
              setSpaceships((current) => current.filter((ship) => ship.id !== spaceship.id));
            }}
            initial={{ 
              left: `${spaceship.startX}%`, 
              top: `${spaceship.startY}%`,
              opacity: 0 
            }}
            animate={{ 
              left: `${spaceship.endX}%`, 
              top: `${spaceship.endY}%`,
              opacity: [0, 0.85, 0.85, 0.85, 0]
            }}
            transition={{ 
              duration: spaceship.duration,
              ease: "linear",
              opacity: { 
                times: [0, 0.05, 0.5, 0.95, 1],
                duration: spaceship.duration 
              }
            }}
            style={{
              filter: reducedEffects
                ? 'none'
                : spaceship.type === 'frigate'
                  ? 'drop-shadow(0 0 8px rgba(167, 139, 250, 0.75))'
                  : spaceship.type === 'asteroid'
                    ? 'drop-shadow(0 0 8px rgba(244, 114, 182, 0.55))'
                    : spaceship.type === 'voyager1'
                      ? 'drop-shadow(0 0 10px rgba(125, 211, 252, 0.68))'
                      : 'drop-shadow(0 0 6px rgba(6, 182, 212, 0.6))',
            }}
          >
            <motion.div
              animate={shipTilt}
              transition={
                spaceship.type === 'asteroid'
                  ? { duration: 5.8, repeat: Infinity, ease: 'linear' }
                  : spaceship.type === 'voyager1'
                    ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
                    : undefined
              }
            >
              {renderSpaceship(spaceship)}
            </motion.div>
          </motion.div>
        );
      })}
    </>
  );
}

interface CyberpunkRoomProps {
  upgrades: any[];
  characterReaction?: CharacterReaction;
  themeColors?: ThemeColors;
  skinPalette?: SkinPalette;
  activeAccessoryId?: string;
  activeCapeId?: string;
  activeWingId?: string;
  activeHeadStyleId?: string;
  activePetId?: string;
  activeAscensionPetId?: string;
  machineColorSkin?: MachineColorSkin;
  ascensionLevel?: number;
  machinePositions?: MachinePosition[];
  debugTileCenters?: boolean;
  editMode?: boolean;
  showEmptyHint?: boolean;
  cameraFollowCharacter?: boolean;
  cameraZoom?: number;
  onUpdateMachinePosition?: (upgradeId: string, gridX: number, gridY: number) => void;
  /** v1.05 Room Grid: links, heat and Core taps (cables and taps are drawn here only in the classic room). */
  roomGrid?: RoomGridState;
  reduceSceneGlow?: boolean;
  /**
   * 'all' is the classic room. 'actors' is the part on top of the WebGL room: character, pets and drag handles.
   */
  layer?: 'all' | 'actors';
}

// ---- v1.05 Room Grid in the HTML room ----

const tileCentre = (row: number, col: number, offsetX: number) => {
  const { x, y } = gridToScreen(row, col);
  return { x: x + offsetX + TILE_WIDTH / 2, y: y + TILE_HEIGHT / 2 };
};

/** Classic room only (the WebGL room draws these in its floor shader): Core taps and link cables. */
const RoomGridFloor = React.memo(function RoomGridFloor({ grid, offsetX, width, height, bright }: {
  grid: RoomGridState; offsetX: number; width: number; height: number; bright: boolean;
}) {
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;
  return (
    <svg className="absolute left-0 top-0 pointer-events-none" width={width} height={height} style={{ zIndex: 5, overflow: 'visible', opacity: bright ? 1 : 0.8 }}>
      {grid.taps.map(tap => {
        const c = tileCentre(tap.row, tap.col, offsetX);
        return (
          <g key={`tap-${tap.row}-${tap.col}`} className="animate-pulse">
            <polygon points={`${c.x},${c.y - hh} ${c.x + hw},${c.y} ${c.x},${c.y + hh} ${c.x - hw},${c.y}`} fill="rgba(251,191,36,0.18)" stroke="rgba(251,191,36,0.9)" strokeWidth={1.5} />
            <path d={`M${c.x - 14},${c.y - 2} L${c.x - 4},${c.y + 3} L${c.x + 3},${c.y - 4} L${c.x + 14},${c.y + 2}`} stroke="rgba(254,215,170,0.95)" strokeWidth={1.6} fill="none" />
          </g>
        );
      })}
      {grid.links.map(link => {
        const a = tileCentre(link.a.row, link.a.col, offsetX);
        const b = tileCentre(link.b.row, link.b.col, offsetX);
        const color = link.family === 'crypto' ? '255,77,56' : '34,211,238';
        return (
          <line key={`link-${link.a.row}-${link.a.col}-${link.b.row}-${link.b.col}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={`rgba(${color},${link.live ? 0.95 : 0.3})`} strokeWidth={link.live ? 3 : 2} strokeLinecap="round"
            style={{ filter: link.live ? `drop-shadow(0 0 4px rgba(${color},0.9))` : undefined }} />
        );
      })}
    </svg>
  );
});

/**
 * While arranging: one chip on each machine's floor tile with its Room Grid bonus. The chips sit above every tower,
 * so a machine hidden behind a taller one can still be grabbed by its chip.
 */
const RoomGridChips = React.memo(function RoomGridChips({ grid, offsetX, hotLabel, draggingId, onGrab }: {
  grid: RoomGridState; offsetX: number; hotLabel: string; draggingId: string | null;
  onGrab: (event: React.PointerEvent<HTMLDivElement>, upgradeId: string) => void;
}) {
  return (
    <>
      {grid.machines.map(m => {
        const c = tileCentre(m.row, m.col, offsetX);
        const color = m.family === 'crypto' ? 'border-red-400/80 text-red-100' : 'border-cyan-300/80 text-cyan-50';
        const label = !grid.enabled ? '' : m.overheated ? hotLabel : `${m.onTap ? '⚡' : ''}+${Math.round(m.bonus * 100)}%`;
        return (
          <div
            key={m.upgradeId}
            data-testid={`grid-chip-${m.upgradeId}`}
            data-row={m.row}
            data-col={m.col}
            onPointerDown={event => onGrab(event, m.upgradeId)}
            className={`absolute flex h-[18px] min-w-[26px] items-center justify-center rounded-full border px-1.5 font-display text-[10px] font-bold leading-none shadow-lg ${
              m.overheated ? 'border-red-500 bg-red-950/90 text-red-200 animate-pulse' : `${color} bg-slate-950/85`
            } ${m.bonus <= 0 && !m.overheated ? 'opacity-70' : ''}`}
            style={{
              left: c.x,
              top: c.y,
              transform: 'translate(-50%, -50%)',
              zIndex: 5000,
              cursor: draggingId === m.upgradeId ? 'grabbing' : 'grab',
              opacity: draggingId === m.upgradeId ? 0.6 : undefined,
            }}
          >
            {label || '•'}
          </div>
        );
      })}
    </>
  );
});

// The idle bob is 1.5 px. In quarter pixel steps it looks the same and the character is drawn far less often.
const IDLE_BOB_EASE = (t: number) => Math.round((0.5 - Math.cos(Math.PI * t) / 2) * 6) / 6;
const WALK_STEP_INTERVAL_MS = 1400;
const WALK_BOB_DURATION_MS = 520;
const WALK_MOVE_DURATION_MS = 520;
const WALK_TURN_DURATION_MS = 360;

// Character walks on interior checkerboard line intersections (not tile centers),
// and stays away from the outermost border lines.
const WALK_INTERSECTION_PATH: Array<{ row: number; col: number }> = [
  { row: 3.5, col: 3.5 }, // center-ish anchor
  { row: 3.5, col: 4.5 }, { row: 3.5, col: 5.5 },
  { row: 4.5, col: 5.5 }, { row: 5.5, col: 5.5 },
  { row: 5.5, col: 4.5 }, { row: 5.5, col: 3.5 }, { row: 5.5, col: 2.5 }, { row: 5.5, col: 1.5 },
  { row: 4.5, col: 1.5 }, { row: 3.5, col: 1.5 }, { row: 2.5, col: 1.5 }, { row: 1.5, col: 1.5 },
  { row: 1.5, col: 2.5 }, { row: 1.5, col: 3.5 }, { row: 1.5, col: 4.5 }, { row: 1.5, col: 5.5 },
  { row: 2.5, col: 5.5 }, { row: 3.5, col: 5.5 },
  { row: 4.5, col: 4.5 }, { row: 4.5, col: 3.5 }, { row: 4.5, col: 2.5 },
  { row: 3.5, col: 2.5 }, { row: 2.5, col: 2.5 }, { row: 2.5, col: 3.5 }, { row: 2.5, col: 4.5 },
  { row: 3.5, col: 4.5 }, { row: 3.5, col: 3.5 },
];

const WALK_PATH = WALK_INTERSECTION_PATH;

export const DEFAULT_THEME: ThemeColors = {
  background: '#0f172a',
  nebula1: 'rgba(139, 92, 246, 0.4)',
  nebula2: 'rgba(6, 182, 212, 0.3)',
  floorLight: 'rgba(6, 182, 212, 0.15)',
  floorDark: 'rgba(139, 92, 246, 0.1)',
  gridBorder: 'rgba(6, 182, 212, 0.25)'
};

export const DEFAULT_SKIN: SkinPalette = {
  primary: '#8b5cf6',
  secondary: '#6d28d9',
  glow: 'rgba(139, 92, 246, 0.6)',
  accent: '#a78bfa'
};

// The part of the room around the character that is masked: wings, pets and one step fit in it.
const ACTOR_BOX = { x: 160, top: 200, bottom: 100 };

/** WebGL room: the character mirrors in the glossy floor and catches the light of the nearest tower. */
function getActorLighting(machines: RoomMachine[], colors: Record<string, { primary: string }>, row: number, col: number, reduced: boolean): React.CSSProperties {
  const style: React.CSSProperties = {
    WebkitBoxReflect: 'below -3px linear-gradient(transparent 35%, rgba(0, 0, 0, 0.34))',
  };
  if (reduced) return style;
  let nearest: RoomMachine | null = null;
  let nearestDistance = 3.2;
  for (const machine of machines) {
    const distance = Math.hypot(machine.gridRow - row, machine.gridCol - col);
    if (distance < nearestDistance) {
      nearest = machine;
      nearestDistance = distance;
    }
  }
  if (nearest) {
    const { r, g, b } = parseColor(colors[nearest.variant].primary);
    const strength = 1 - nearestDistance / 3.6;
    // On screen, x grows with the column and shrinks with the row.
    const side = Math.sign((nearest.gridCol - nearest.gridRow) - (col - row));
    style.filter = `drop-shadow(${side * 1.5}px -0.5px 0.5px rgba(${r}, ${g}, ${b}, ${(0.9 * strength).toFixed(2)})) drop-shadow(${side * 3}px 0 6px rgba(${r}, ${g}, ${b}, ${(0.55 * strength).toFixed(2)}))`;
    style.transition = 'filter 0.5s linear';
  }
  return style;
}

// With the WebGL room the towers are on the canvas behind the HTML character. When the character walks behind a
// tower, cut the tower's outline out of the character layer (a faint trace stays visible).
function ActorOcclusion({ enabled, machines, depth, x, y, children }: {
  enabled: boolean;
  machines: RoomMachine[];
  /** Row + column of the character's tile. */
  depth: number;
  x: number;
  y: number;
  children: React.ReactNode;
}) {
  if (!enabled) return <>{children}</>;

  const left = x - ACTOR_BOX.x;
  const boxTop = y - ACTOR_BOX.top;
  const width = ACTOR_BOX.x * 2;
  const height = ACTOR_BOX.top + ACTOR_BOX.bottom;
  const outlines = machines.flatMap(machine => {
    // Same rule as the classic room's z-index: a tower on the same depth line is in front.
    if (machine.gridRow + machine.gridCol < depth) return [];
    const { halfWidth, layerPx } = getTowerSize(machine);
    const w = halfWidth * TILE_WIDTH;
    const cx = machine.screenX + (FLOOR_GRID_SIZE - 1) * (TILE_WIDTH / 2) + TILE_WIDTH / 2;
    const cy = machine.screenY + TILE_HEIGHT / 2;
    const top = cy - machine.stackCount * layerPx;
    // Wide enough for the pets and for the step the character is taking right now.
    if (Math.abs(cx - x) > w + 90 || top - w / 2 > y + 20) return [];
    return [`${cx},${cy + w / 2} ${cx + w},${cy} ${cx + w},${top} ${cx},${top - w / 2} ${cx - w},${top} ${cx - w},${cy}`];
  });
  const mask = outlines.length > 0
    ? `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${boxTop} ${width} ${height}">` +
        `<mask id="m" maskUnits="userSpaceOnUse" x="${left}" y="${boxTop}" width="${width}" height="${height}">` +
        `<rect x="${left}" y="${boxTop}" width="${width}" height="${height}" fill="#fff"/>` +
        outlines.map(points => `<polygon points="${points}" fill="#222"/>`).join('') +
        `</mask><rect x="${left}" y="${boxTop}" width="${width}" height="${height}" mask="url(#m)"/></svg>`
      )}")`
    : undefined;

  return (
    <div
      className="absolute pointer-events-none"
      style={{ left, top: boxTop, width, height, maskImage: mask, WebkitMaskImage: mask, maskSize: '100% 100%' }}
    >
      <div className="absolute" style={{ left: -left, top: -boxTop }}>{children}</div>
    </div>
  );
}

export const CyberpunkRoom = React.memo(function CyberpunkRoom({ 
  upgrades, 
  characterReaction = 'idle',
  themeColors = DEFAULT_THEME,
  skinPalette = DEFAULT_SKIN,
  activeAccessoryId = 'none',
  activeCapeId = 'none',
  activeWingId = 'none',
  activeHeadStyleId = 'default',
  activePetId = 'none',
  activeAscensionPetId = 'none',
  machineColorSkin,
  ascensionLevel = 0,
  machinePositions = [],
  debugTileCenters = false,
  editMode = false,
  showEmptyHint = true,
  cameraFollowCharacter = false,
  cameraZoom = 1,
  onUpdateMachinePosition,
  roomGrid,
  reduceSceneGlow = false,
  layer = 'all',
}: CyberpunkRoomProps) {
  const { language } = useI18n();
  const [pathIndex, setPathIndex] = useState(0);
  const [isWalking, setIsWalking] = useState(false);
  
  useEffect(() => {
    let walkTimeout: ReturnType<typeof setTimeout> | null = null;

    const walkInterval = setInterval(() => {
      setIsWalking(true);
      setPathIndex(prev => (prev + 1) % WALK_PATH.length);
      if (walkTimeout) clearTimeout(walkTimeout);
      walkTimeout = setTimeout(() => setIsWalking(false), WALK_BOB_DURATION_MS);
    }, WALK_STEP_INTERVAL_MS);
    
    return () => {
      clearInterval(walkInterval);
      if (walkTimeout) clearTimeout(walkTimeout);
    };
  }, []);

  const floorWidth = FLOOR_GRID_SIZE * TILE_WIDTH;
  const floorHeight = FLOOR_GRID_SIZE * TILE_HEIGHT;
  const floorOffsetX = (FLOOR_GRID_SIZE - 1) * (TILE_WIDTH / 2);
  
  const currentTile = WALK_PATH[pathIndex];
  const characterPos = gridToScreen(currentTile.row, currentTile.col);
  const nextTile = WALK_PATH[(pathIndex + 1) % WALK_PATH.length];
  const nextCharacterPos = gridToScreen(nextTile.row, nextTile.col);
  const facingRight = nextCharacterPos.x >= characterPos.x;
  const followCharacterCamera = cameraFollowCharacter && !editMode;
  const previewZoom = Math.max(1, Math.min(3, cameraZoom));
  const characterAnchorX = characterPos.x + floorOffsetX + TILE_WIDTH / 2;
  const characterAnchorY = characterPos.y + TILE_HEIGHT / 2;
  const followTargetX = floorWidth * 0.5;
  const followTargetY = floorHeight * 0.62;
  const followOffsetX = followCharacterCamera ? followTargetX - characterAnchorX : 0;
  const followOffsetY = followCharacterCamera ? followTargetY - characterAnchorY : 0;
  const safeAscensionLevel = Math.max(0, Math.floor(ascensionLevel));
  const { starLayerCount, deepSpaceProgress, nebulaFade, deepSpaceTintAlpha, deepSpaceMultiplyAlpha, deepSpaceEdgeShadeAlpha, deepSpaceHazeAlpha } = getDeepSpaceGrading(safeAscensionLevel);

  const backgroundStars = useMemo(() => buildBackgroundStars(starLayerCount, deepSpaceProgress), [starLayerCount, deepSpaceProgress]);

  const unlockedMachines = useMemo(() => resolveRoomMachines(upgrades, machinePositions), [upgrades, machinePositions]);

  // Stable objects, so the memoized machines do not re-render on every room update.
  const machineColorsByVariant = useMemo(
    () => Object.fromEntries(
      (Object.keys(VARIANT_COLORS) as MachineVariant[]).map(variant => [variant, getSkinnedMachineColors(variant, machineColorSkin)])
    ) as Record<MachineVariant, { primary: string; secondary: string; glow: string }>,
    [machineColorSkin]
  );


  const floorRef = useRef<HTMLDivElement>(null);
  const [draggingMachineId, setDraggingMachineId] = useState<string | null>(null);
  const [dropPreviewTile, setDropPreviewTile] = useState<{ row: number; col: number; blocked: boolean } | null>(null);

  const getGridTileFromClient = useCallback((clientX: number, clientY: number): { row: number; col: number } | null => {
    const floorEl = floorRef.current;
    if (!floorEl) return null;

    const rect = floorEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const localX = ((clientX - rect.left) / rect.width) * floorWidth;
    const localY = ((clientY - rect.top) / rect.height) * floorHeight;
    if (localX < 0 || localX > floorWidth || localY < 0 || localY > floorHeight) return null;

    const normalizedX = (localX - floorOffsetX - TILE_WIDTH / 2) / (TILE_WIDTH / 2);
    const normalizedY = (localY - TILE_HEIGHT / 2) / (TILE_HEIGHT / 2);

    const col = Math.round((normalizedX + normalizedY) / 2);
    const row = Math.round((normalizedY - normalizedX) / 2);
    if (row < 0 || row >= FLOOR_GRID_SIZE || col < 0 || col >= FLOOR_GRID_SIZE) return null;

    return { row, col };
  }, [floorHeight, floorOffsetX, floorWidth]);

  // v1.05: dropping on another machine swaps the two (useGame arrangeMachine), so no tile is blocked.
  const isTileBlocked = useCallback((_row: number, _col: number, _upgradeId: string): boolean => false, []);

  const beginMachineDrag = useCallback((event: React.PointerEvent<HTMLDivElement>, upgradeId: string) => {
    if (!editMode || !onUpdateMachinePosition) return;
    event.preventDefault();
    event.stopPropagation();
    setDraggingMachineId(upgradeId);

    const tile = getGridTileFromClient(event.clientX, event.clientY);
    if (!tile) {
      setDropPreviewTile(null);
      return;
    }
    setDropPreviewTile({ ...tile, blocked: isTileBlocked(tile.row, tile.col, upgradeId) });
  }, [editMode, getGridTileFromClient, isTileBlocked, onUpdateMachinePosition]);

  useEffect(() => {
    if (!draggingMachineId) return;

    const handlePointerMove = (event: PointerEvent) => {
      const tile = getGridTileFromClient(event.clientX, event.clientY);
      if (!tile) {
        setDropPreviewTile(null);
        return;
      }
      setDropPreviewTile({ ...tile, blocked: isTileBlocked(tile.row, tile.col, draggingMachineId) });
    };

    const handlePointerUp = (event: PointerEvent) => {
      const tile = getGridTileFromClient(event.clientX, event.clientY);
      if (tile && !isTileBlocked(tile.row, tile.col, draggingMachineId) && onUpdateMachinePosition) {
        // gridX is column and gridY is row in room layout.
        onUpdateMachinePosition(draggingMachineId, tile.col, tile.row);
      }
      setDraggingMachineId(null);
      setDropPreviewTile(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [draggingMachineId, getGridTileFromClient, isTileBlocked, onUpdateMachinePosition]);

  useEffect(() => {
    if (!editMode) {
      setDraggingMachineId(null);
      setDropPreviewTile(null);
    }
  }, [editMode]);

  // The WebGL room lights the floor around the character and shows the drop tile itself.
  useEffect(() => {
    if (layer !== 'actors') return;
    emitRoomFx({ kind: 'character', x: currentTile.col + 0.5, z: currentTile.row + 0.5, seconds: WALK_MOVE_DURATION_MS / 1000 });
  }, [layer, currentTile]);
  useEffect(() => {
    if (layer === 'actors') emitRoomFx({ kind: 'drop', tile: editMode ? dropPreviewTile : null });
  }, [layer, editMode, dropPreviewTile]);

  const actorLighting = layer === 'actors'
    ? getActorLighting(unlockedMachines, machineColorsByVariant, currentTile.row, currentTile.col, reduceSceneGlow)
    : undefined;

  return (
    <div className="absolute inset-0 overflow-hidden select-none">
      {layer === 'all' && (
      <div className="absolute inset-0" style={{ backgroundColor: themeColors.background }}>
        {backgroundStars.map((star) => (
          <div
            key={star.id}
            className="absolute rounded-full"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: star.size,
              height: star.size,
              opacity: star.opacity,
              backgroundColor: star.color,
              boxShadow: reduceSceneGlow ? 'none' : `0 0 ${star.size * 2.2}px ${star.color}`,
            }}
          />
        ))}
        <div
          className="absolute top-10 left-1/4 w-1/3 h-1/3 rounded-full blur-2xl"
          style={{
            background: `radial-gradient(circle, ${themeColors.nebula1} 0%, transparent 70%)`,
            opacity: 0.08 * nebulaFade + 0.015,
          }}
        />
        <div
          className="absolute bottom-20 right-1/4 w-1/4 h-1/4 rounded-full blur-2xl"
          style={{
            background: `radial-gradient(circle, ${themeColors.nebula2} 0%, transparent 70%)`,
            opacity: 0.07 * nebulaFade + 0.015,
          }}
        />
        {themeColors.orbitalPlanet ? (
          <OrbitalPlanetView planet={themeColors.orbitalPlanet} reducedEffects={reduceSceneGlow} />
        ) : (
          <AmbientPlanets ascensionLevel={ascensionLevel} reducedEffects={reduceSceneGlow} />
        )}
        <AscensionSpacePhenomena ascensionLevel={ascensionLevel} reducedEffects={reduceSceneGlow} />
        <TravelingSpaceship ascensionLevel={ascensionLevel} reducedEffects={reduceSceneGlow} />
        {/* Deep-space grading: keep it screen-stable and zoom-independent to avoid delayed dark/light shifts. */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ backgroundColor: `rgba(2, 6, 23, ${deepSpaceTintAlpha})` }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(180deg, rgba(2, 6, 23, ${deepSpaceMultiplyAlpha * 0.35}) 0%, rgba(0, 0, 0, ${deepSpaceMultiplyAlpha}) 100%)`,
            mixBlendMode: 'multiply',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, ${deepSpaceEdgeShadeAlpha * 0.45}) 74%, rgba(0, 0, 0, ${deepSpaceEdgeShadeAlpha}) 100%)`,
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at 50% 26%, rgba(56, 189, 248, ${deepSpaceHazeAlpha}) 0%, rgba(56, 189, 248, 0) 58%)`,
            mixBlendMode: 'screen',
          }}
        />
      </div>
      )}

      <div className="absolute inset-0 flex items-center justify-center">
        <div>
          <div
            className="relative"
            style={{
              width: floorWidth,
              height: floorHeight,
              transform: followCharacterCamera
                ? `translate(${followOffsetX}px, ${followOffsetY}px)`
                : undefined,
              transformOrigin: followCharacterCamera ? '0 0' : undefined,
              transition: followCharacterCamera ? 'transform 220ms linear' : undefined,
            }}
          >
            <div
              className="relative w-full h-full"
              ref={floorRef}
              style={{
                transform: followCharacterCamera ? `scale(${previewZoom})` : undefined,
                transformOrigin: followCharacterCamera ? '0 0' : undefined,
              }}
            >
              {layer === 'all' && <IsometricFloor themeColors={themeColors} offsetX={floorOffsetX} showCenters={debugTileCenters} />}
            {layer === 'all' && editMode && dropPreviewTile && (() => {
              const { x, y } = gridToScreen(dropPreviewTile.row, dropPreviewTile.col);
              const isBlocked = dropPreviewTile.blocked;
              return (
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: x + floorOffsetX,
                    top: y,
                    width: TILE_WIDTH,
                    height: TILE_HEIGHT,
                    clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
                    background: isBlocked ? 'rgba(239, 68, 68, 0.28)' : 'rgba(34, 211, 238, 0.22)',
                    border: `1px solid ${isBlocked ? 'rgba(248, 113, 113, 0.9)' : 'rgba(34, 211, 238, 0.9)'}`,
                    boxShadow: isBlocked ? '0 0 14px rgba(239, 68, 68, 0.45)' : '0 0 14px rgba(34, 211, 238, 0.45)',
                    zIndex: 250,
                  }}
                />
              );
            })()}

            {layer === 'all' && roomGrid?.enabled && (
              <RoomGridFloor grid={roomGrid} offsetX={floorOffsetX} width={floorWidth} height={floorHeight} bright={editMode} />
            )}
            {editMode && roomGrid && (
              <RoomGridChips
                grid={roomGrid}
                offsetX={floorOffsetX}
                hotLabel={pick6(language, ROOM_GRID_TEXT.chipHot)}
                draggingId={draggingMachineId}
                onGrab={beginMachineDrag}
              />
            )}

            {unlockedMachines.map((machine, machineIndex) => {
              const isMining = machine.variant.startsWith('mining');
              const anchor = MACHINE_VISUAL_ANCHOR[machine.variant];
              const machineColors = machineColorsByVariant[machine.variant];
              const renderSize = machine.size * anchor.scale;
              const stackOffset = isMining ? renderSize * 0.76 : renderSize * 0.7;
              const tier = getEvolutionTier(machine.count);
              const sizeBonus = (tier - 1) * 0.08;
              const adjustedSize = renderSize * (1 + sizeBonus);
              const machineWidth = adjustedSize * 2;
              const machineHeight = adjustedSize * (isMining ? 1.6 : 1.5);
              const baseAnchorX = machine.screenX + floorOffsetX + TILE_WIDTH / 2 + MACHINE_GLOBAL_X_OFFSET + anchor.x;
              const baseAnchorY = machine.screenY + TILE_HEIGHT / 2 + anchor.y;
              const stackIndices = Array.from({ length: machine.stackCount }, (_, index) => index);
              // Anchor by visual center instead of the lower corner so machines sit on tile centers.
              const visualAnchorX = 0.5;
              const visualAnchorY = isMining ? 0.69 : 0.68;
              const stackTopAnchorY = baseAnchorY - (machine.stackCount - 1) * stackOffset;
              const dragHandlePadding = 8;
              const dragHandleLeft = baseAnchorX - machineWidth * visualAnchorX - dragHandlePadding;
              const dragHandleTop = stackTopAnchorY - machineHeight * visualAnchorY - dragHandlePadding;
              const dragHandleBottom = baseAnchorY + machineHeight * (1 - visualAnchorY) + dragHandlePadding;
              const dragHandleWidth = machineWidth + dragHandlePadding * 2;
              const dragHandleHeight = Math.max(machineHeight, dragHandleBottom - dragHandleTop);
              const towerProps = {
                isMining,
                stackCount: machine.stackCount,
                left: baseAnchorX - machineWidth * visualAnchorX,
                top: stackTopAnchorY - machineHeight * visualAnchorY,
                width: machineWidth,
                layerHeight: machineHeight,
                stackOffset,
                opacity: draggingMachineId === machine.upgradeId ? 0.8 : 1,
                // Neighbouring towers blink out of phase.
                phase: machineIndex * 5,
              };

              return (
                <React.Fragment key={machine.upgradeId}>
                  {editMode && (
                    <div
                      className="absolute"
                      onPointerDown={(event) => beginMachineDrag(event, machine.upgradeId)}
                      style={{
                        left: dragHandleLeft,
                        top: dragHandleTop,
                        width: dragHandleWidth,
                        height: dragHandleHeight,
                        zIndex: machine.zIndex + 120,
                        cursor: draggingMachineId === machine.upgradeId ? 'grabbing' : 'grab',
                        background: 'transparent',
                      }}
                    />
                  )}
                  {/* The WebGL room draws the tower; this empty box tells the skill effects where it stands. */}
                  {layer === 'actors' && (
                    <div
                      data-machine-id={machine.upgradeId}
                      className="absolute pointer-events-none"
                      style={{ left: towerProps.left, top: towerProps.top, width: machineWidth, height: machineHeight }}
                    />
                  )}
                  {layer === 'all' && !reduceSceneGlow && (
                    <MachineHalo
                      {...towerProps}
                      zIndex={machine.zIndex + 9}
                      glow={machineColors.glow}
                      blur={(isMining ? renderSize + (tier - 1) * 8 : renderSize / 1.5 + (tier - 1) * 6) / 2}
                      seconds={isMining ? 1.5 - tier * 0.15 : 2 - tier * 0.2}
                    />
                  )}
                  {layer === 'all' && stackIndices.map((stackIndex) => {
                    const isTopLayer = stackIndex === machine.stackCount - 1;
                    const anchorX = baseAnchorX;
                    const anchorY = baseAnchorY - (stackIndex * stackOffset);
                    const layerStyle: React.CSSProperties = {
                      left: anchorX - machineWidth * visualAnchorX,
                      top: anchorY - machineHeight * visualAnchorY,
                      width: machineWidth,
                      height: machineHeight,
                      zIndex: machine.zIndex + 10 + stackIndex,
                    };

                    return (
                      <motion.div
                        key={`${machine.upgradeId}-${stackIndex}`}
                        data-machine-id={machine.upgradeId}
                        className="absolute"
                        onPointerDown={
                          editMode && isTopLayer ? (event) => beginMachineDrag(event, machine.upgradeId) : undefined
                        }
                        style={{
                          ...layerStyle,
                          cursor: editMode && isTopLayer
                            ? (draggingMachineId === machine.upgradeId ? 'grabbing' : 'grab')
                            : 'default',
                        }}
                        initial={{ opacity: 0, scale: 0, y: 20 }}
                        animate={{ opacity: draggingMachineId === machine.upgradeId ? 0.8 : 1, scale: 1, y: 0 }}
                        transition={{
                          duration: 0.32,
                          type: 'spring',
                          stiffness: 250,
                          damping: 20,
                          delay: stackIndex * 0.06,
                        }}
                      >
                        {isMining ? (
                          <MiningRig size={renderSize} variant={machine.variant} tier={tier} colorOverride={machineColors} disableGlow={reduceSceneGlow} />
                        ) : (
                          <IsoMachine variant={machine.variant} size={renderSize} tier={tier} colorOverride={machineColors} disableGlow={reduceSceneGlow} />
                        )}
                      </motion.div>
                    );
                  })}
                  {layer === 'all' && <MachineLights
                    {...towerProps}
                    tier={tier}
                    zIndex={machine.zIndex + 10 + machine.stackCount}
                    primary={machineColors.primary}
                    secondary={machineColors.secondary}
                  />}
                  {layer === 'all' && debugTileCenters && (
                    <div
                      className="absolute pointer-events-none"
                      style={{
                        left: baseAnchorX,
                        top: baseAnchorY,
                        transform: 'translate(-50%, -50%)',
                        zIndex: machine.zIndex + 200,
                        width: 8,
                        height: 8,
                        borderRadius: '9999px',
                        background: 'rgba(239, 68, 68, 0.95)',
                        boxShadow: '0 0 8px rgba(239, 68, 68, 0.95)',
                      }}
                    />
                  )}
                </React.Fragment>
              );
            })}

            <ActorOcclusion enabled={layer === 'actors'} machines={unlockedMachines} depth={currentTile.row + currentTile.col} x={characterPos.x + floorOffsetX + TILE_WIDTH / 2} y={characterPos.y + TILE_HEIGHT / 2}>
            <motion.div
              className="absolute"
              initial={false}
              animate={{
                left: characterPos.x + floorOffsetX + TILE_WIDTH / 2,
                top: characterPos.y + TILE_HEIGHT / 2,
              }}
              transition={{ duration: WALK_MOVE_DURATION_MS / 1000, ease: "linear" }}
              style={{
                transform: 'translate(-50%, -100%)',
                // Keep character behind machines on same depth line while staying in front of farther ones.
                zIndex: Math.floor((currentTile.row + currentTile.col + 1) * 10) + 4,
              }}
            >
              <CharacterReactionText reaction={characterReaction} />
              <div className="relative" style={actorLighting}>
                <motion.div
                  initial={false}
                  animate={{ 
                    // Walking adds a small crouch and recovery cycle for readability.
                    y: isWalking && characterReaction === 'idle' ? [0, -3, 0, -2, 0] : characterReaction === 'idle' ? [0, -1.5, 0] : 0,
                    scaleY: isWalking && characterReaction === 'idle' ? [1, 0.9, 1.03, 1] : 1,
                    rotate: 0,
                    scaleX: facingRight ? 1 : -1,
                  }}
                  transition={{ 
                    y: { duration: isWalking ? WALK_BOB_DURATION_MS / 1000 : 2.2, repeat: characterReaction === 'idle' ? (isWalking ? 1 : Infinity) : 0, ease: isWalking ? "easeInOut" : IDLE_BOB_EASE },
                    scaleY: { duration: isWalking ? WALK_BOB_DURATION_MS / 1000 : 0.5, ease: "easeInOut" },
                    rotate: { duration: isWalking ? WALK_BOB_DURATION_MS / 1000 : 0.5, ease: "easeInOut" },
                    // Slow down facing flips so character doesn't look like it spins too fast.
                    scaleX: { duration: WALK_TURN_DURATION_MS / 1000, ease: "easeInOut" }
                  }}
                >
                  <CSSCharacter
                    reaction={characterReaction}
                    facingRight={facingRight}
                    skinPalette={skinPalette}
                    accessoryId={activeAccessoryId}
                    capeId={activeCapeId}
                    wingId={activeWingId}
                    headStyleId={activeHeadStyleId}
                  />
                </motion.div>
                {activePetId !== 'none' && (
                  <div className="absolute" style={{ bottom: -4, left: facingRight ? -34 : 38 }}>
                    <RoomPet petId={activePetId} facingRight={facingRight} />
                  </div>
                )}
                {activeAscensionPetId !== 'none' && (
                  <div className="absolute" style={{ bottom: 14, left: facingRight ? 42 : -30 }}>
                    <RoomPet petId={activeAscensionPetId} facingRight={facingRight} hovers />
                  </div>
                )}
              </div>
            </motion.div>
            </ActorOcclusion>
            </div>
          </div>
        </div>
      </div>

      {showEmptyHint && unlockedMachines.length === 0 && (
        <motion.div
          className="absolute top-[30%] left-1/2 -translate-x-1/2 text-center z-30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <p className="text-cyan-400/50 text-sm font-mono tracking-wide">
            {language === 'tr' ? '[ LAB BOŞ ]' : language === 'pt-BR' ? '[ LAB VAZIO ]' : language === 'es' ? '[ LAB VACIO ]' : language === 'ru' ? '[ ЛАБ ПУСТА ]' : language === 'zh-CN' ? '[ 实验室为空 ]' : '[ LAB EMPTY ]'}
          </p>
          <p className="text-muted-foreground/50 text-xs mt-1">
            {language === 'tr' ? 'Makinelerin ortaya çıkması için yükseltme satın al' : language === 'pt-BR' ? 'Compre upgrades para fazer as maquinas surgirem' : language === 'es' ? 'Compra mejoras para hacer aparecer las maquinas' : language === 'ru' ? 'Купите улучшения, чтобы появились машины' : language === 'zh-CN' ? '购买升级以生成机器' : 'Purchase upgrades to spawn machines'}
          </p>
        </motion.div>
      )}

      <div className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center, transparent 50%, rgba(15, 23, 42, 0.5) 100%)' }} />
    </div>
  );
});
