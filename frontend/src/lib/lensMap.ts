const cache = new Map<string, string>();

const SCALE = 46;
const BEZEL = 13;

export const lensMapUrl = (w: number, h: number): string => {
  const key = `${w}x${h}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(w, h);
  const r = h / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x - w / 2 + 0.5;
      const py = y - h / 2 + 0.5;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const inside = -(Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r);
      let dx = 0;
      let dy = 0;
      if (inside >= 0 && inside < BEZEL) {
        const t = 1 - inside / BEZEL;
        const cap = ox > 0 && oy > 0 ? 1.6 : 1;
        const mag = 10 * t * t * cap;
        const nx = ox ? Math.sign(px) * ox : 0;
        const ny = oy ? Math.sign(py) * oy : 0;
        const len = Math.hypot(nx, ny) || 1;
        dx = -(nx / len) * mag;
        dy = -(ny / len) * mag;
      }
      const o = (y * w + x) * 4;
      img.data[o] = Math.max(0, Math.min(255, 128 + (dx / SCALE) * 255));
      img.data[o + 1] = Math.max(0, Math.min(255, 128 + (dy / SCALE) * 255));
      img.data[o + 2] = 128;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
};
