import { useRef, type MouseEvent, type PointerEvent } from "react";

// A drag that starts and ends on the same button can still dispatch a click.
export function useSwipeGuard() {
  const start = useRef<number | null>(null);
  return {
    onPointerDownCapture(event: PointerEvent) {
      start.current = event.clientX;
    },
    onClickCapture(event: MouseEvent) {
      if (event.detail && start.current !== null && Math.abs(event.clientX - start.current) >= 12) {
        event.preventDefault();
        event.stopPropagation();
      }
      start.current = null;
    },
  };
}
