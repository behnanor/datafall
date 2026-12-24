// v1.05 new flow: one-time room tips (camera, right-click). They replace the old tutorial's camera tip and
// right-click step. Final text in all 6 languages (en, tr, pt-BR, es, ru, zh-CN).
import type { L6 } from "./bossVariants";
import type { RoomHintId } from "./story";

export const ROOM_HINT_TEXT: Record<RoomHintId, L6> = {
  right_click: [
    "Tip: right-click the Core too. Both mouse buttons hack.",
    "İpucu: Çekirdeğe sağ tıkla da. İki fare tuşu da hackler.",
    "Dica: clique com o botão direito no Núcleo também. Os dois botões do mouse hackeiam.",
    "Consejo: haz clic derecho en el Núcleo también. Los dos botones del ratón hackean.",
    "Совет: жмите по Ядру и правой кнопкой. Обе кнопки мыши взламывают.",
    "提示：也可以右键点击核心，鼠标左右键都能入侵。",
  ],
  camera: [
    "Tip: the mouse wheel zooms the room. Hold the middle button and drag to move the camera.",
    "İpucu: fare tekeri odayı yakınlaştırır. Orta tuşa basılı tutup sürükleyerek kamerayı kaydırırsın.",
    "Dica: a roda do mouse dá zoom na sala. Segure o botão do meio e arraste para mover a câmera.",
    "Consejo: la rueda del ratón acerca la sala. Mantén el botón central y arrastra para mover la cámara.",
    "Совет: колесо мыши приближает комнату. Зажмите среднюю кнопку и тяните, чтобы двигать камеру.",
    "提示：滚轮可缩放房间，按住鼠标中键拖动可移动镜头。",
  ],
};
