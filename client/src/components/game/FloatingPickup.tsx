import { motion } from 'framer-motion';
import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { getFloaterArt } from '@/lib/uiArt';

export interface FloatingPickupItem {
  id: string;
  x: number;
  y: number;
  type: 'data' | 'credits' | 'crit' | 'autoclick' | 'combo';
  value: number;
  speedMultiplier?: number;
  expiresAt?: number;
  lifetimeMs?: number;
  comboChain?: boolean;
}

interface FloatingPickupProps {
  pickup: FloatingPickupItem;
  onCollect: (pickup: FloatingPickupItem) => void;
  onCritCollect: (pickup: FloatingPickupItem) => void;
  onMiss: (id: string) => void;
}

const FLOATER_MIN_TRAVEL_DURATION_SEC = 7.2;
const FLOATER_MAX_TRAVEL_DURATION_SEC = 10.4;
const FLOATER_MIN_VISIBLE_DURATION_SEC = 3.8;

const LABEL_COLOR: Record<FloatingPickupItem['type'], string> = { data: 'df-c-cyan', credits: 'df-c-amber', crit: 'df-c-amber', autoclick: 'df-c-pink', combo: 'df-c-violet' };

type Direction = 'left-to-right' | 'right-to-left' | 'top-to-bottom' | 'bottom-to-top';

export const FloatingPickup = memo(function FloatingPickup({ pickup, onCollect, onCritCollect, onMiss }: FloatingPickupProps) {
  const wasHandledRef = useRef(false);

  const trajectory = useMemo(() => {
    const directions: Direction[] = ['left-to-right', 'right-to-left', 'top-to-bottom', 'bottom-to-top'];
    const direction = directions[Math.floor(Math.random() * directions.length)];
    
    const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 1920;
    const screenHeight = typeof window !== 'undefined' ? window.innerHeight : 1080;
    
    // Define main view bounds (between left panel w-80=320px and right panel w-96=384px)
    const leftPanelWidth = 320;
    const rightPanelWidth = 384;
    const mainViewLeft = leftPanelWidth + 20;
    const mainViewRight = screenWidth - rightPanelWidth - 20;
    const mainViewWidth = mainViewRight - mainViewLeft;
    
    let startX: number, startY: number;
    let endX: number, endY: number;
    
    switch (direction) {
      case 'left-to-right':
        // Start from left edge of main view
        startX = mainViewLeft;
        startY = 100 + Math.random() * (screenHeight - 250);
        endX = screenWidth + 120;
        endY = startY;
        break;
      case 'right-to-left':
        // Start from right edge of main view
        startX = mainViewRight;
        startY = 100 + Math.random() * (screenHeight - 250);
        endX = -120;
        endY = startY;
        break;
      case 'top-to-bottom':
        // Start within main view horizontal bounds
        startX = mainViewLeft + Math.random() * mainViewWidth;
        startY = 50;
        endX = startX;
        endY = screenHeight + 140;
        break;
      case 'bottom-to-top':
        // Start within main view horizontal bounds
        startX = mainViewLeft + Math.random() * mainViewWidth;
        startY = screenHeight - 100;
        endX = startX;
        endY = -140;
        break;
    }

    const baseDurationSec =
      FLOATER_MIN_TRAVEL_DURATION_SEC +
      Math.random() * (FLOATER_MAX_TRAVEL_DURATION_SEC - FLOATER_MIN_TRAVEL_DURATION_SEC);
    const speedMultiplier = Math.max(1, pickup.speedMultiplier ?? 1);
    const durationSec = Math.max(
      FLOATER_MIN_VISIBLE_DURATION_SEC,
      baseDurationSec / speedMultiplier
    );

    return {
      startX,
      startY,
      endX,
      endY,
      durationSec,
      bobDurationSec: 1.35 + Math.random() * 0.45,
      direction,
    };
  }, [pickup.id, pickup.speedMultiplier]);

  const label = pickup.type === 'data' ? `+${pickup.value} DATA`
    : pickup.type === 'credits' ? `+${pickup.value} NODES`
      : pickup.type === 'crit' ? 'CRIT BOOST!'
        : pickup.type === 'autoclick' ? `AUTO ${pickup.value}s` : 'COMBO CHAIN';

  const collectPickup = useCallback(() => {
    if (wasHandledRef.current) return;
    wasHandledRef.current = true;

    if (pickup.type === 'crit') {
      onCritCollect(pickup);
    } else {
      onCollect(pickup);
    }
  }, [onCollect, onCritCollect, pickup]);

  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    // Prevent modal/dialog outside-click handlers from closing open windows
    // when the player is trying to claim a floating pickup above them.
    event.preventDefault();
    event.stopPropagation();
    collectPickup();
  }, [collectPickup]);

  const handleTravelComplete = useCallback(() => {
    if (wasHandledRef.current) return;
    wasHandledRef.current = true;
    onMiss(pickup.id);
  }, [onMiss, pickup.id]);

  useEffect(() => {
    const travelDurationMs = Math.ceil(trajectory.durationSec * 1000);
    const remainingLifetimeMs =
      typeof pickup.expiresAt === 'number'
        ? Math.max(0, pickup.expiresAt - Date.now())
        : typeof pickup.lifetimeMs === 'number'
          ? Math.max(0, pickup.lifetimeMs)
          : 0;
    const removalDelayMs = Math.max(travelDurationMs, remainingLifetimeMs);
    const timeout = window.setTimeout(() => {
      handleTravelComplete();
    }, removalDelayMs);

    return () => window.clearTimeout(timeout);
  }, [handleTravelComplete, pickup.expiresAt, pickup.lifetimeMs, trajectory.durationSec]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: pickup.comboChain ? 0.15 : 0.8, x: 0, y: 0 }}
      animate={{
        opacity: 1,
        scale: 1,
        x: trajectory.endX - trajectory.startX,
        y: trajectory.endY - trajectory.startY,
      }}
      transition={{
        opacity: { duration: 0.18 },
        scale: { duration: 0.18 },
        x: { duration: trajectory.durationSec, ease: 'linear' },
        y: { duration: trajectory.durationSec, ease: 'linear' },
      }}
      onPointerDown={handlePointerDown}
      whileHover={{ scale: 1.2 }}
      whileTap={{ scale: 0.9 }}
      className="pointer-events-auto absolute cursor-pointer"
      style={{
        left: trajectory.startX,
        top: trajectory.startY,
      }}
      data-floating-pickup="true"
      data-testid={`pickup-${pickup.type}-${pickup.id}`}
    >
      <div
        aria-hidden="true"
        className="absolute -inset-6 bg-transparent"
      />
      <motion.div
        className="relative"
        animate={pickup.comboChain ? {
          y: [0, -3, 0, 3, 0],
          opacity: [1, 1, 0.18],
        } : {
          y: [0, -3, 0, 3, 0],
        }}
        transition={pickup.comboChain ? {
          y: {
            duration: trajectory.bobDurationSec,
            repeat: Infinity,
            ease: 'easeInOut',
          },
          opacity: {
            duration: Math.max(0.35, (pickup.lifetimeMs || 0) / 1000),
            times: [0, 0.72, 1],
            ease: 'linear',
          },
        } : {
          duration: trajectory.bobDurationSec,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <img src={getFloaterArt(pickup.type)} alt="" draggable={false} className="h-20 w-20 max-w-none" />
        <span className={`df-float-label ${LABEL_COLOR[pickup.type]}`}>{label}</span>
      </motion.div>
    </motion.div>
  );
});
