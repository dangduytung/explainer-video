export function shore(duration) {
  // Shore wash and individual drops are anchored to the water, rain and river shots.
  let seed = 471;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const tau = 2 * Math.PI;
  const sr = 48000;
  let a = Buffer.alloc(sr * duration * 4);
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const win = (t, l, r, s = 0.6) => clamp((t - l) / s) * clamp((r - t) / s);
  let lo = 0,
    mid = 0;
  const drops = [
    0, 0.57, 1.32, 2.14, 2.76, 11.12, 11.69, 12.49, 13.15, 14.92, 16.2, 24.95, 25.93, 27.1, 31.7, 32.65,
    33.12, 34.18, 37.96, 38.07, 38.62, 39.16, 39.8, 40.15, 41.56, 43.52, 44.61, 45.33, 47.21,
  ];
  let next = 0,
    rings = [];
  for (let i = 0; i < sr * duration; i++) {
    const t = i / sr,
      x = random() * 2 - 1;
    lo += 0.045 * (x - lo);
    mid += 0.37 * (x - mid);
    const sea = win(t, -1, 3.6) + win(t, 14, 24) + win(t, 39, 51);
    const rain = win(t, 0, 3.3) + win(t, 9.98, 14.4) + win(t, 37.8, 45.6);
    let n =
      lo * 0.025 * (sea * (0.78 + 0.22 * Math.sin(t * 2.91)) + rain * 0.47) +
      (mid - lo) * (0.006 * sea + 0.006 * rain);
    if (next < drops.length && t >= drops[next]) {
      rings.push({ t: drops[next++], f: 500 + random() * 850, p: random() * 0.65 + 0.175 });
      rings = rings.filter((o) => t - o.t < 0.2);
    }
    let l = n,
      r = n;
    for (const ring of rings) {
      const u = t - ring.t;
      if (u > 0.2) continue;
      const s = 0.041 * Math.sin(tau * ring.f * u * (1 + 3.5 * u)) * Math.exp(-32 * u) * clamp(1200 * u);
      l += s * (1 - ring.p);
      r += s * ring.p;
    }
    a.writeInt16LE(Math.round(l * 32767), i * 4);
    a.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
  }
  return a;
}
