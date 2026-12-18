export type Point = { x: number; y: number };
export type View = Point & { zoom: number };
export const world = (zoom: number) => 256 * 2 ** zoom;
export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const wrap = (n: number) => n - Math.floor(n);

// Mercator normalizada. Las teselas y la vista local usan la misma proyección.
export function project(point: { latitude: number; longitude: number }) {
  const phi = point.latitude * Math.PI / 180;
  return { x: wrap(point.longitude / 360 + 0.5), y: clamp(0.5 - Math.asinh(Math.tan(phi)) / (2 * Math.PI)) };
}

export function fit(points: Point[], width: number, height: number): View {
  if (!points.length) return { x: 0.5, y: 0.5, zoom: 0 };
  // Cortar donde haya más espacio vacío, incluso junto al antimeridiano.
  const xs = points.map(p => p.x).sort((a, b) => a - b);
  let gap = -1, start = 0, top = 1, bottom = 0;
  for (const [i, x] of xs.entries()) {
    const next = xs[i + 1] ?? xs[0] + 1;
    if (next - x > gap) { gap = next - x; start = next; }
    top = Math.min(top, points[i].y);
    bottom = Math.max(bottom, points[i].y);
  }
  const scale = Math.min(Math.max(1, width - 104) / Math.max(1 - gap, 1e-8),
    Math.max(1, height - 108) / Math.max(bottom - top, 1e-8));
  return { x: wrap(start + (1 - gap) / 2), y: (top + bottom) / 2,
    zoom: Math.min(16, Math.max(0, Math.floor(Math.log2(scale / 256)))) };
}

export function pixel(point: Point, view: View, width: number, height: number) {
  const dx = point.x - view.x;
  return { x: width / 2 + (dx - Math.round(dx)) * world(view.zoom),
    y: height / 2 + (point.y - view.y) * world(view.zoom) };
}

export function scaleBar(view: View) {
  const metersPerPixel = 40075016.686 / Math.cosh(Math.PI * (1 - 2 * view.y)) / world(view.zoom);
  const target = 80 * metersPerPixel;
  const unit = 10 ** Math.floor(Math.log10(target));
  const meters = unit * (target / unit >= 5 ? 5 : target / unit >= 2 ? 2 : 1);
  return { width: meters / metersPerPixel, label: meters >= 1000 ? meters / 1000 + " km" : meters + " m" };
}

export function visibleTiles(view: View, width: number, height: number) {
  const count = 2 ** view.zoom;
  const left = view.x * count - width / 512;
  const top = view.y * count - height / 512;
  const tiles = [];
  for (let x = Math.floor(left); x < left + width / 256; x++) {
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(count, top + height / 256); y++) {
      const col = ((x % count) + count) % count;
      tiles.push({ key: [view.zoom, x, y].join("/"), path: [view.zoom, col, y].join("/") + ".png",
        x: Math.round((x - left) * 256), y: Math.round((y - top) * 256) });
    }
  }
  return tiles;
}
