// Keep the orbit centred on the WebGL canvas.
export function orbitBounds(width: number, viewport: number) {
  const desktop = viewport >= 1024;
  return {
    radiusX: Math.min(width * (desktop ? 0.46 : 0.39), viewport >= 1500 ? 264 : 251),
    radiusY: Math.min(width * (desktop ? 0.404 : 0.38), 216),
  };
}

export function starPosition(bounds: ReturnType<typeof orbitBounds>, angle: number) {
  const t = angle * Math.PI / 180;
  return { x: bounds.radiusX * Math.cos(t), y: bounds.radiusY * Math.sin(t) };
}
