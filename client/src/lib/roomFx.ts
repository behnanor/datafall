// Messages from the HTML layer (clicks, the walking character, drag and drop) to the WebGL room.
// A tiny pub/sub, so none of these re-render React.
export type RoomFxEvent =
  | { kind: 'click'; x: number; y: number; strong: boolean; color: string }
  | { kind: 'character'; x: number; z: number; seconds: number }
  | { kind: 'machine'; upgradeId: string }
  | { kind: 'drop'; tile: { row: number; col: number; blocked: boolean } | null };

type Listener = (event: RoomFxEvent) => void;
const listeners = new Set<Listener>();
let lastCharacter: RoomFxEvent | null = null;

export function emitRoomFx(event: RoomFxEvent) {
  if (event.kind === 'character') lastCharacter = event;
  listeners.forEach(listener => listener(event));
}

export function onRoomFx(listener: Listener) {
  listeners.add(listener);
  if (lastCharacter) listener(lastCharacter);
  return () => {
    listeners.delete(listener);
  };
}
