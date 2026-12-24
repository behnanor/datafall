import { Kit, shoot } from './kit';
import { BOSSES, FLOATERS } from './bosses';
import { ICONS } from './icons';
import { PETS } from './pets';
import { PROPS } from './props';
import { SHIPS } from './ships';
import { shootActor } from './actor';
import { shootMachines } from './machines';
const png = (c: HTMLCanvasElement, q = 0.92) => c.toDataURL('image/webp', q);
(window as any).art = {
  icons: (only?: string[]) => Object.fromEntries(Object.entries(ICONS).filter(([id]) => !only || only.includes(id)).map(([id, def]) => {
    const k = new Kit(0.9);
    def.build(k);
    return [id, png(shoot(k, { width: 48, height: 48, scale: 4, view: 2.75, yaw: def.yaw, pitch: def.pitch, bloom: 0.7, bloomRadius: 0.055 }))];
  })),
  machines: () => Object.fromEntries(Object.entries(shootMachines()).map(([id, c]) => [id, png(c)])),
  actors: () => Object.fromEntries(Object.entries(shootActor()).map(([id, c]) => [id, png(c, 0.95)])),
  props: () => Object.fromEntries(Object.entries(PROPS).flatMap(([id, build]) => (['body', 'light'] as const).map(only => {
    const k = new Kit(1);
    build(k);
    return [`${id}-${only}`, png(shoot(k, { width: 96, height: 96, scale: 4, view: 2.9, yaw: 0.62, pitch: 0.42, bloom: 0.8, bloomRadius: 0.045, only }))];
  }))),
  bosses: () => Object.fromEntries(Object.entries(BOSSES).map(([id, build]) => {
    const k = new Kit(1.2);
    build(k);
    return [id, png(shoot(k, { width: 160, height: 140, scale: 2.5, view: 2.9, yaw: 0.34, pitch: 0.16, bloom: 0.85, bloomRadius: 0.05 }), 0.84)];
  })),
  floaters: () => Object.fromEntries(Object.entries(FLOATERS).map(([id, def]) => {
    const k = new Kit(0.9);
    def.build(k);
    return [id, png(shoot(k, { width: 80, height: 80, scale: 3, view: 2.9, yaw: def.yaw, pitch: def.pitch, bloom: 0.9, bloomRadius: 0.07 }))];
  })),
  pets: () => Object.fromEntries(Object.entries(PETS).map(([id, def]) => {
    const k = new Kit(0.75);
    def.build(k);
    return [id, png(shoot(k, { width: 44, height: 44, scale: 5, view: 2.95, center: [0, 0.05, 0], yaw: def.yaw ?? -0.62, pitch: def.pitch ?? 0.3, bloom: 0.6, bloomRadius: 0.05 }))];
  })),
  ships: () => Object.fromEntries(Object.entries(SHIPS).map(([id, make]) => {
    const k = new Kit(1.1);
    make(k);
    const yaw = id === 'market' ? -0.55 : 0.4;
    return [id, png(shoot(k, { width: 236, height: 188, scale: 3, view: 5, center: [0, id === 'market' ? 0.1 : 0.45, 0], yaw, pitch: 0.42, bloom: 0.75, bloomRadius: 0.035 }))];
  })),
};
