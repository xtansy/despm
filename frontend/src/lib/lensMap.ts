const cache = new Map<string, string>();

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
  const S = 46;
  const bezel = 11;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x - w / 2 + 0.5;
      const py = y - h / 2 + 0.5;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const inside = -(Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r);
      let dx = -0.11 * px;
      let dy = -0.11 * py;
      if (inside >= 0 && inside < bezel) {
        const t = 1 - inside / bezel;
        const mag = 8 * t * t;
        let nx = ox ? Math.sign(px) * ox : 0;
        let ny = oy ? Math.sign(py) * oy : 0;
        if (!ox && !oy) {
          if (qx > qy) nx = Math.sign(px);
          else ny = Math.sign(py);
        }
        const len = Math.hypot(nx, ny) || 1;
        dx -= (nx / len) * mag;
        dy -= (ny / len) * mag;
      }
      const o = (y * w + x) * 4;
      img.data[o] = Math.max(0, Math.min(255, 128 + (dx / S) * 255));
      img.data[o + 1] = Math.max(0, Math.min(255, 128 + (dy / S) * 255));
      img.data[o + 2] = 128;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
};
