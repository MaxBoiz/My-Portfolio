import type { PanInfo } from "framer-motion";

// Ignore vertical scrolls and small movements while tapping a control.
export function swipeStep({ offset, velocity }: Pick<PanInfo, "offset" | "velocity">) {
  const distance = Math.abs(offset.x);
  if (distance < 16 || distance <= Math.abs(offset.y)) return 0;
  if (distance < 48 && Math.abs(velocity.x) < 400) return 0;
  return offset.x < 0 ? 1 : -1;
}
