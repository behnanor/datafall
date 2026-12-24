import React, { useEffect, useMemo, useRef } from 'react';
import { getFpsCap } from '@/lib/fpsLimiter';
import { onRoomFx } from '@/lib/roomFx';
import { IS_TEST_BUILD } from '@/lib/useGame';
import {
  VARIANT_COLORS, getSkinnedMachineColors, resolveRoomMachines,
  type MachineColorSkin, type MachinePosition, type MachineVariant,
} from '../roomLayout';
import { RoomScene, type RoomGridView, type RoomTheme } from './RoomScene';
import type { RoomGridState } from '@/lib/roomGrid';

interface RoomCanvasProps {
  upgrades: any[];
  machinePositions: MachinePosition[];
  /** v1.05 Room Grid: cables, Core taps and overheated towers. */
  roomGrid?: RoomGridState;
  /** Arrange Room is open: the grid glows brighter. */
  editMode?: boolean;
  machineColorSkin?: MachineColorSkin;
  themeColors: RoomTheme;
  characterColor: string;
  ascensionLevel: number;
  reduceSceneGlow: boolean;
  zoom: number;
  panX: number;
  panY: number;
  /** The HTML layer above the canvas; its running zoom and shake animations are followed frame by frame. */
  followRef: React.RefObject<HTMLElement | null>;
  onReady: () => void;
  /** No usable graphics card, or it was lost: the caller shows the classic room. */
  onUnavailable: () => void;
}

export default function RoomCanvas({
  upgrades, machinePositions, roomGrid, editMode = false, machineColorSkin, themeColors, characterColor, ascensionLevel, reduceSceneGlow, zoom, panX, panY,
  followRef, onReady, onUnavailable,
}: RoomCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<RoomScene | null>(null);
  const viewRef = useRef({ zoom, panX, panY });
  viewRef.current = { zoom, panX, panY };
  const characterColorRef = useRef(characterColor);
  characterColorRef.current = characterColor;
  const callbacks = useRef({ onReady, onUnavailable });
  callbacks.current = { onReady, onUnavailable };

  const machines = useMemo(() => resolveRoomMachines(upgrades, machinePositions), [upgrades, machinePositions]);
  // Resources tick many times per second and hand us a new upgrades array: only real changes reach the scene.
  const machinesKey = machines.map(m => `${m.upgradeId}:${m.count}:${m.gridRow}:${m.gridCol}`).join('|');
  const colors = useMemo(
    () => Object.fromEntries(
      (Object.keys(VARIANT_COLORS) as MachineVariant[]).map(variant => [variant, getSkinnedMachineColors(variant, machineColorSkin)])
    ) as Record<MachineVariant, { primary: string; secondary: string; glow: string }>,
    [machineColorSkin]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;

    let scene: RoomScene;
    try {
      scene = new RoomScene(canvas, { allowSoftware: IS_TEST_BUILD, fixedQuality: IS_TEST_BUILD });
    } catch (error) {
      console.warn('[room] WebGL is not available, using the classic room', error);
      callbacks.current.onUnavailable();
      return;
    }
    sceneRef.current = scene;

    const resize = () => scene.resize(parent.clientWidth, parent.clientHeight, window.devicePixelRatio || 1);
    const observer = new ResizeObserver(resize);
    observer.observe(parent);
    resize();

    const stopFx = onRoomFx(event => {
      if (event.kind === 'click') scene.click(event.x, event.y, event.strong, event.color);
      else if (event.kind === 'character') scene.setCharacter(event.x, event.z, characterColorRef.current, event.seconds);
      else if (event.kind === 'machine') scene.flashMachine(event.upgradeId);
      else scene.setDropTarget(event.tile);
    });

    const onLost = (event: Event) => {
      event.preventDefault();
      console.warn('[room] graphics context lost, using the classic room');
      callbacks.current.onUnavailable();
    };
    canvas.addEventListener('webglcontextlost', onLost);

    let frame = 0;
    let last = 0;
    let ready = false;
    let wasMoving = false;
    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick);
      if (document.hidden) {
        last = 0;
        return;
      }
      const view = viewRef.current;
      const follow = followRef.current;
      const moving = !!follow && follow.getAnimations().length > 0;
      if (follow && (moving || wasMoving)) {
        const style = getComputedStyle(follow);
        const matrix = new DOMMatrix(style.transform);
        const [dx = 0, dy = 0] = style.translate === 'none' ? [] : style.translate.split(' ').map(parseFloat);
        scene.setView(matrix.a, matrix.e + dx, matrix.f + dy);
      } else {
        scene.setView(view.zoom, view.panX, view.panY);
      }
      wasMoving = moving;
      if (last && scene.reportFrameTime(now - last, 1000 / Math.min(60, getFpsCap() || 60))) resize();
      last = now;
      scene.render(now / 1000);
      if (!ready) {
        ready = true;
        callbacks.current.onReady();
      }
    };
    frame = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      stopFx();
      canvas.removeEventListener('webglcontextlost', onLost);
      sceneRef.current = null;
      scene.dispose();
    };
  }, [followRef]);

  const gridView = useMemo((): RoomGridView | null => (roomGrid?.enabled
    ? { links: roomGrid.links, taps: roomGrid.taps, hot: roomGrid.machines.filter(m => m.overheated).map(m => m.upgradeId) }
    : null), [roomGrid]);
  const gridKey = gridView ? JSON.stringify(gridView) : '';
  // Machines first: the grid's light bridges, tap rings and heat read the machines' tiles and tower heights.
  useEffect(() => {
    sceneRef.current?.setMachines(machines, colors);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [machinesKey, colors]);
  useEffect(() => {
    sceneRef.current?.setGrid(gridView, editMode ? 1.6 : 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridKey, editMode, machinesKey]);
  useEffect(() => { sceneRef.current?.setTheme(themeColors); }, [themeColors]);
  useEffect(() => { sceneRef.current?.setAscension(ascensionLevel); }, [ascensionLevel]);
  useEffect(() => { sceneRef.current?.setReduced(reduceSceneGlow); }, [reduceSceneGlow]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" data-testid="room-canvas" />;
}
