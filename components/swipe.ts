import type { PanInfo } from "framer-motion";

// Choose the nearest route through a circular deck, including 01 ↔ 03.
export function deckStep(index: number, target: number, count: number) {
  const forward = (target - index + count) % count;
  return forward > count / 2 ? forward - count : forward;
}

// The front card starts fading at 55%. Commit while the finger is still down.
export function deckAutoStep({ x, y }: PanInfo["offset"], width: number) {
  if (width <= 0 || Math.abs(x) <= Math.abs(y) || Math.abs(x) < width * 0.7) return 0;
  return x < 0 ? 1 : -1;
}

// Ignore vertical scrolls and small movements while tapping a control.
export function swipeStep({ offset, velocity }: Pick<PanInfo, "offset" | "velocity">) {
  const distance = Math.abs(offset.x);
  if (distance < 16 || distance <= Math.abs(offset.y)) return 0;
  if (distance < 48 && Math.abs(velocity.x) < 400) return 0;
  return offset.x < 0 ? 1 : -1;
}
