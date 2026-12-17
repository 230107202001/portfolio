// Longitudinal veins follow the fan of the petal. The same strands drive pigment and relief.
export function tissue(seed, warmth) {
  let state = seed;
  const rand = () => ((state = (Math.imul(1664525, state) + 1013904223) | 0) >>> 0) / 4294967296;
  const w = 640,
    h = 768;
  function makeCanvas() {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  }
  const paint = makeCanvas(),
    relief = makeCanvas();
  const color = paint.createImageData(w, h),
    bump = relief.createImageData(w, h);
  const samples = Float32Array.from({ length: 256 * 256 }, () => rand() - 0.5);
  function noise(x, y) {
    const a = Math.floor(x),
      b = Math.floor(y),
      i = a & 255,
      j = (a + 1) & 255,
      k = (b & 255) << 8,
      l = ((b + 1) & 255) << 8;
    let u = x - a,
      v = y - b;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    return (
      ((1 - u) * samples[i + k] + u * samples[j + k]) * (1 - v) +
      ((1 - u) * samples[i + l] + u * samples[j + l]) * v
    );
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const off = (y * w + x) * 4,
        t = y / h,
        u = x / w - 0.5;
      const flow =
        u / (1.05 - 0.46 * t) + 0.018 * Math.sin(u * 13 + t * 4) + 0.007 * noise(u * 14 + 30, 6 * t);
      const fibre = noise(395 * flow, 13 * t),
        vein = noise(88 * flow, 4 * t),
        field = noise(16 * flow, 3 * t);
      const detail = noise(u * 68, t * 62),
        grain = rand() - 0.5;
      const rim = Math.exp(-t * 12);
      const scatter = field * 32 + vein * 25 + fibre * 19 + grain * 14 + detail * 9;
      const g = 128 + 49 * fibre + 46 * vein + 24 * detail + 32 * grain + 25 * field;
      const r = 183 + 20 * rim + warmth * 12 + scatter - 47 * t * t;
      color.data.set(
        [
          r,
          12 + 28 * rim + warmth * 6 + scatter * 0.44,
          39 + 27 * rim + scatter * 0.46 - warmth * 10,
          255,
        ],
        off,
      );
      bump.data.set([g, g, g, 255], off);
    }
  paint.putImageData(color, 0, 0);
  relief.putImageData(bump, 0, 0);
  return { color: paint.canvas, height: relief.canvas };
}
