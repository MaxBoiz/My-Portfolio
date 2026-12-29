import { useRef, type MouseEvent, type PointerEvent } from "react";

// A drag that starts and ends on the same button can still dispatch a click.
export function useSwipeGuard() {
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  function trackMovement(event: PointerEvent) {
    const origin = start.current;
    if (!origin || dragged.current) return;
    dragged.current = Math.hypot(event.clientX - origin.x, event.clientY - origin.y) >= 12;
  }

  return {
    onPointerDownCapture(event: PointerEvent) {
      if (!event.isPrimary) {
        dragged.current = true;
        return;
      }
      start.current = { x: event.clientX, y: event.clientY };
      dragged.current = false;
    },
    onPointerMoveCapture: trackMovement,
    onPointerUpCapture(event: PointerEvent) {
      trackMovement(event);
      start.current = null;
    },
    onPointerCancelCapture() {
      start.current = null;
      dragged.current = true;
    },
    onClickCapture(event: MouseEvent) {
      if (event.detail && dragged.current) {
        event.preventDefault();
        event.stopPropagation();
      }
      start.current = null;
      dragged.current = false;
    },
  };
}
