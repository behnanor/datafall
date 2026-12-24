import { Kit, shoot } from './kit';
import { ICONS } from './icons';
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
  ships: () => Object.fromEntries(Object.entries(SHIPS).map(([id, make]) => {
    const k = new Kit(1.1);
    make(k);
    const yaw = id === 'market' ? -0.55 : 0.4;
    return [id, png(shoot(k, { width: 216, height: 188, scale: 3, view: 5, center: [0, id === 'market' ? 0.1 : 0.45, 0], yaw, pitch: 0.42, bloom: 0.75, bloomRadius: 0.035 }))];
  })),
};
