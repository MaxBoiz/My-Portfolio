// The hero has room to the left on desktop and a vertical coordinate readout
// to the right on wide screens. Keep the orbit centred on the WebGL canvas.
export function orbitBounds(width: number, viewport: number) {
  const desktop = viewport >= 1024;
  const gutter = viewport >= 640 ? 32 : 10;
  return {
    radiusX: Math.min(width * (desktop ? 0.46 : 0.39), viewport >= 1500 ? 264 : 251),
    radiusY: Math.min(width * (desktop ? 0.404 : 0.38), 216),
    left: desktop ? width * 0.645 : width / 2 + gutter,
    right: desktop ? width * (viewport >= 1280 ? 0.58 : 0.612) : width / 2 + gutter,
    gap: Math.min(21, width * 0.055),
  };
}

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(x, max));

export function starPosition(bounds: ReturnType<typeof orbitBounds>, angle: number, nameWidth: number) {
  const { radiusX, radiusY, left, right, gap } = bounds;
  const t = angle * Math.PI / 180;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  const x = radiusX * cos;
  const y = radiusY * sin;
  const half = nameWidth / 2;
  const normal = clamp(cos * 2, -1, 1);
  const dx = clamp((half + gap * 0.8) * normal, half - left - x, right - half - x);

  // Above and below the globe the label sits radially outward. At either
  // side, lift it clear of the star before it reaches the edge of the layout.
  const space = (cos > 0 ? right - x : left + x) - nameWidth;
  const lift = clamp((gap * 1.4 - space) / (gap * 0.7), 0, 1);
  const outward = clamp(1.5 - Math.abs(cos) * 1.75, 0, 1);
  const dy = gap * ((1 - lift) * sin * outward - lift);
  return { x, y, dx, dy };
}
