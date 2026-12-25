// Shop pictures of the machines, taken from the real 3D room so that the card and the tower always match.
import { RoomScene } from '@/components/game/room3d/RoomScene';
import { resolveRoomMachines, VARIANT_COLORS } from '@/components/game/roomLayout';

const IDS = ['data_miner_v1', 'data_miner_v2', 'botnet_node', 'neural_network', 'crypto_rig_basic', 'crypto_rig_advanced', 'quantum_server',
  'ai_core', 'singularity_nexus', 'crypto_farm', 'quantum_miner', 'mining_datacenter', 'overclock_core', 'overclock_rig',
  'darknet_relay', 'photonic_array', 'drone_hive', 'orbital_uplink', 'gpu_stack_rig', 'blockchain_validator', 'defi_engine', 'cryo_hash_vault'];

export function shootMachines() {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const room = new RoomScene(canvas, { allowSoftware: true, fixedQuality: true });
  const inner = room as any;
  room.resize(480, 480, 2);
  room.setAscension(0);
  room.setView(3.1, 0, 120);
  room.render(0.5);
  const out: Record<string, HTMLCanvasElement> = {};
  let now = 1;
  for (const id of IDS) {
    // Two layers: enough to read as a tower, still large in a small picture.
    const machines = resolveRoomMachines([{ id, count: 30 }], [{ upgradeId: id, gridX: 3, gridY: 3 }]);
    room.render(now);
    room.setMachines(machines, VARIANT_COLORS);
    now += 30;
    // Only the tower and its hologram.
    const keep = new Set([inner.towers]);
    for (const child of inner.scene.children) if (!keep.has(child.geometry) && ![...inner.holograms.values()].some((h: any) => h.mesh === child || h.lines === child)) child.visible = false;
    inner.compositeMaterial.uniforms.uBloomGain.value = 0.34;
    for (let t = 0; t < 12; t++) room.render(now + t * 0.25);
    const src = document.createElement('canvas'); src.width = canvas.width; src.height = canvas.height;
    src.getContext('2d')!.drawImage(canvas, 0, 0);
    out[id] = cutOut(src, 208);
  }
  return out;
}

/** Black background to transparency, cropped square around the picture. */
function cutOut(src: HTMLCanvasElement, size: number) {
  const g = src.getContext('2d')!;
  const img = g.getImageData(0, 0, src.width, src.height), d = img.data;
  let x0 = src.width, y0 = src.height, x1 = 0, y1 = 0;
  for (let i = 0; i < d.length; i += 4) {
    const peak = Math.max(d[i], d[i + 1], d[i + 2]);
    if (peak > 60) {
      const p = i / 4, x = p % src.width, y = (p / src.width) | 0;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const a = Math.max(0, peak - 5) / 250;
    if (a > 0) for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] / Math.max(a, 0.02));
    d[i + 3] = Math.min(255, a * 255);
  }
  g.putImageData(img, 0, 0);
  const side = Math.max(x1 - x0, y1 - y0) * 1.14, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const c = document.createElement('canvas'); c.width = c.height = size;
  const o = c.getContext('2d')!; o.imageSmoothingQuality = 'high';
  o.drawImage(src, cx - side / 2, cy - side / 2, side, side, 0, 0, size, size);
  return c;
}
