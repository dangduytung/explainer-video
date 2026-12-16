import {
  st,
  ctx as c,
  TAU,
  rand,
  frac,
  sin,
  cos,
  PI,
  pow,
  abs,
  clamp,
  sm,
  V,
  group,
  cyl,
  oval,
  rod,
  surface,
  shoot,
} from "./world.mjs";
export const rnd = Array.from({ length: 2100 }, () => [rand(), rand(), rand(), rand(), rand()]);
export function fade(y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([s, col]) => g.addColorStop(s, col));
  c.fillStyle = g;
  c.fillRect(0, y0, st.W, y1 - y0);
}
export function ellipse(x, y, a, b, col, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.01, a), Math.max(0.01, b), angle, 0, TAU);
  c.fillStyle = col;
  c.fill();
}
export function glow(x, y, r, color, alpha = 1) {
  c.save();
  c.globalAlpha *= alpha;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
export function star(x, y, r, k) {
  if (k <= 0.02) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= clamp(k);
  c.fillStyle = "#fffde3";
  c.beginPath();
  c.moveTo(0, -r);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(r * 0.055, -r * 0.055, r, 0);
    c.rotate(PI / 2);
  }
  c.fill();
  c.restore();
}
export function sky(t, mode = "day", h = 0.65, sx = 0.69, sy = 0.41, ridge = true) {
  const { W, H, isPortrait: P } = st;
  const storm = mode === "rain",
    sunset = mode === "gold",
    ocean = mode === "deep";
  const col = storm
    ? ["#081933", "#265575", "#7ab5bf", "#ffe8b4", "#296985", "#092238"]
    : sunset
      ? ["#182345", "#674574", "#f68165", "#ffda8c", "#d4796a", "#132643"]
      : ocean
        ? ["#041934", "#074969", "#1186a2", "#1dbdc6", "#098292", "#051936"]
        : ["#07325d", "#10659a", "#54beda", "#ffe6bd", "#76c0cd", "#103355"];
  fade(0, H, [
    [0, col[0]],
    [h * 0.44, col[1]],
    [h * 0.8, col[2]],
    [h, col[3]],
    [h + 0.04, col[4]],
    [1, col[5]],
  ]);
  if (ocean) {
    c.save();
    c.globalAlpha = 0.052;
    for (let i = 0; i < 13; i++) {
      const x = (0.2 + i * 0.05) * W;
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x - (0.3 + 0.12 * sin(i * 8 + t * 0.36)) * W, H);
      c.lineTo(x - 0.2 * W, H);
      c.closePath();
      c.fillStyle = "#aafcfa";
      c.fill();
    }
    c.restore();
    return;
  }
  const X = W * sx,
    Y = H * sy;
  const r = (sunset ? 142 : storm ? 86 : 104) * (P ? 0.94 : 1);
  glow(X, Y, 770, sunset ? "#ffba58" : "#ffffd9", storm ? 0.23 : 0.42);
  glow(X, Y, 1.85 * r, "#fff9b2", 0.6);
  ellipse(X, Y, r, r, sunset ? "#fff3af" : storm ? "#ffedc9" : "#fffcd5");
  for (let i = 0; i < 36; i++) {
    const [a, b, u, v, d] = rnd[i];
    const x = (frac(a + t * 0.004 * (1 + v)) * 1.6 - 0.3) * W,
      y = H * (h - 0.075 - b * 0.22);
    c.globalAlpha = 0.028 + u * 0.065;
    ellipse(x, y, 60 + 270 * d, 3 + 11 * v, "#fff9e6");
  }
  c.globalAlpha = 1;
  if (ridge)
    for (let layer = 0; layer < 3; layer++) {
      c.beginPath();
      c.moveTo(0, H * h + 2);
      for (let i = 0; i <= 170; i++) {
        let f = i / 170,
          x = f * W,
          z = f * 12.1 + layer * 38 + 0.045 * t;
        const ht =
          0.39 +
          0.16 * sin(z * 1.51) +
          0.13 * sin(z * 3) +
          0.04 * sin(z * 9.05) +
          0.028 * cos(z * 19.8) +
          0.013 * sin(z * 51.55);
        const mask = sm(0.04, 0.56, abs(f - sx + 0.07 * layer));
        c.lineTo(x, H * h - (15 + ht * (265 - 48 * layer)) * mask - 4);
      }
      c.lineTo(W, H * h + 2);
      c.closePath();
      c.fillStyle = (
        sunset ? ["#8e4c705e", "#613e65a0", "#282b53cc"] : ["#33779355", "#2a658499", "#113b5ec9"]
      )[layer];
      c.fill();
    }
}
export function sea(t, h, sx, mode = "day", drops = false) {
  const { W, H } = st,
    y = h * H,
    span = H - y,
    warm = mode === "gold",
    dark = mode === "rain";
  const blue = warm
    ? ["#e98964", "#ad5360", "#303957", "#12263e"]
    : dark
      ? ["#4a99ae", "#176588", "#0c455f", "#031531"]
      : ["#66cbd2", "#0a9eb1", "#076381", "#052343"];
  fade(y, H, [
    [0, blue[0]],
    [0.153, blue[1]],
    [0.42, blue[2]],
    [1, blue[3]],
  ]);
  c.save();
  c.beginPath();
  c.rect(0, y, W, H - y);
  c.clip();
  for (let i = 0; i < 70; i++) {
    let z = i / 70,
      d = z * z;
    c.fillStyle = i % 3 === 0 ? "#02264e24" : "#b1fcff17";
    c.beginPath();
    for (let j = 0; j <= 125; j++) {
      const x = (j * W) / 125,
        u = x * 0.018 + 12 * i;
      const Y =
        y +
        d * span +
        (1 + 26 * d) *
          (0.5 * sin(u * 0.44 + z * 5 + t * 1.57) +
            0.26 * sin(u * 1.1 - z * 6 + t * 2) +
            0.13 * sin(u * 2.1 + t * 2.8));
      if (!j) c.moveTo(x, Y);
      else c.lineTo(x, Y);
    }
    c.lineTo(W, y + (d + 0.03) * span);
    c.lineTo(0, y + (d + 0.03) * span);
    c.fill();
  }
  for (let i = 0; i < 1500; i++) {
    const [a, b, u, v, f] = rnd[i];
    const d = pow(b, 2.2);
    const x = (a * 1.06 - 0.03) * W + (4 + d * 25) * sin(v * 16 + t),
      Y = y + d * span + sin(u * 5 + t * 2.65) * (2 + 9 * d);
    const s = 1 - abs(x - sx * W) / (90 + d * 190 + u * 62);
    const flick = 0.5 + 0.5 * cos(f * 26 + t * (1.1 + 2 * u));
    c.globalAlpha = clamp((s > 0.12 ? 0.38 + s * 0.65 : 0.045 + u * 0.22) * flick);
    ellipse(
      x,
      Y,
      (3 + v * 29) * (1 + d),
      0.6 + (1 + u) * d * 2.5,
      s > 0.12 ? "#fff5c3" : v < 0.55 ? "#91fff9" : "#011f47",
    );
  }
  c.globalAlpha = 1;
  if (drops)
    for (let i = 0; i < 80; i++) {
      const [a, b, u, v] = rnd[i + 120];
      const k = frac(t * (0.9 + u) + v);
      const x = a * W,
        Y = y + b * b * span * 0.74;
      c.beginPath();
      c.ellipse(x, Y, 7 + k * 48 * b, 1 + k * 8 * b, 0, 0, TAU);
      c.strokeStyle = "rgba(210,255,255," + 0.74 * (1 - k) + ")";
      c.lineWidth = 1.7 + b;
      c.stroke();
    }
  c.restore();
}
export function rain(t, k, y0 = 0, y1 = 1, x0 = 0, x1 = 1) {
  const { W, H } = st;
  c.save();
  c.strokeStyle = "#d9faff";
  c.lineCap = "round";
  const h = H * (y1 - y0);
  for (let i = 0; i < 305; i++) {
    const [a, b, u, v, f] = rnd[i + 36];
    const s = frac(b + (t * (0.64 + f) * 1250) / h),
      x = W * (x0 + (x1 - x0) * a) + (1 - s) * 75,
      y = H * y0 + s * h;
    const len = 8 + pow(v, 3) * 51;
    c.globalAlpha = k * (0.09 + u * 0.6) * sm(0, 0.16, s) * (1 - sm(0.8, 1, s));
    c.lineWidth = 0.7 + v * 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - len * 0.09, y + len);
    c.stroke();
  }
  c.restore();
}
export function birds(t, x, y, w) {
  c.save();
  c.strokeStyle = "#193952c9";
  c.lineCap = "round";
  for (let i = 0; i < 5; i++) {
    let X = x + w * (0.33 * sin(i * 6.73) + 0.14 * cos(i * 18.5) + 0.12 * t),
      Y = y + 40 * sin(t * 0.4 + i * 7.54) + 9 * i;
    let a = 12 + 4 * cos(i * 7),
      b = 2 + 8 * sin(i * 17 + t * 4.25);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(X - a, Y - b);
    c.quadraticCurveTo(X - 0.5 * a, Y - b - 2, X, Y);
    c.quadraticCurveTo(X + a * 0.5, Y - b - 3, X + a, Y - b);
    c.stroke();
  }
  c.restore();
}
// A curved wooden hull and two stitched, wind-filled sails.
const base = group(),
  boat = group(base);
const pts = [],
  faces = [];
for (let j = 0; j <= 16; j++) {
  const u = j / 16,
    x = (u - 0.5) * 4.05,
    w = 0.68 * pow(sin(u * PI), 0.63) + 0.04;
  pts.push(
    [x, 0.12 + 0.5 * (u - 0.5) ** 2, w],
    [x, -0.05, w * 0.97],
    [x * 0.9, -0.43, w * 0.55],
    [x * 0.9, -0.43, -w * 0.55],
    [x, -0.05, -w * 0.97],
    [x, 0.12 + 0.5 * (u - 0.5) ** 2, -w],
  );
}
const trim = ["#fff6d9", "#c03524", "#3b2730", "#a62317", "#fff6d9", "#ad7447"];
for (let i = 0; i < 6; i++) {
  const fa = [];
  for (let j = 0; j < 16; j++) {
    const a = j * 6 + i,
      b = j * 6 + ((i + 1) % 6);
    fa.push([a, b, b + 6], [a, b + 6, a + 6]);
  }
  surface(boat, pts, fa, trim[i]);
}
for (let i = 0; i < 8; i++)
  oval(
    boat,
    0x212e3a,
    (i - 3.5) * 0.33,
    0.015,
    0.695 * pow(sin((0.5 + ((i - 3.5) * 0.33) / 4.05) * PI), 0.63) + 0.02,
    0.04,
    0.04,
    0.027,
  );
const pole = 0x683626;
cyl(boat, pole, -0.17, 1.96, 0, 0.032, 0.054, 3.67);
rod(boat, pole, V(-0.23, 0.51, 0.1), V(1.72, 0.46, 0.1), 0.039);
for (const s of [-1, 1]) {
  const top = s < 0 ? 3.22 : 3.61,
    low = s < 0 ? 0.32 : 0.57,
    w = s < 0 ? 1.68 : 1.91;
  rod(boat, 0xc99a70, V(-0.17, 3.66, 0), V(s * 2, 0.19, 0), 0.011);
  for (let j = 0; j < 8; j++) {
    const p = [],
      f = [];
    for (let a = 0; a <= 16; a++)
      for (let b = 0; b < 2; b++) {
        const u = a / 16,
          v = (j + b) / 8;
        p.push([
          -0.17 + s * (0.069 + w * u * (1 - v)),
          low + v * (top - low) + 0.1 * u * u * (1 - v),
          0.13 + 0.51 * sin(u * PI) * (1 - v) + 0.13 * u,
        ]);
        if (a < 16 && b === 0) f.push([a * 2, a * 2 + 1, a * 2 + 2], [a * 2 + 1, a * 2 + 2, a * 2 + 3]);
      }
    surface(
      boat,
      p,
      f,
      s === 1 ? (j === 1 || j === 5 ? 0xf39542 : j % 2 ? 0xe54724 : 0xf95927) : j === 2 ? 0xffce79 : 0xfff1d2,
    );
  }
}
const pennant = surface(
  boat,
  [
    [0, 0, 0],
    [0, 0.28, 0],
    [0.78, 0.13, 0],
  ],
  [[0, 1, 2]],
  0xe32620,
);
pennant.position.set(-0.17, 3.5, 0.04);
export function sailing(t, u, warm = false, wide = false) {
  const { W, H, isPortrait: P } = st;
  let h = P ? 0.58 : 0.595;
  const xSun = warm ? 0.66 : 0.725,
    ySun = warm ? h - 0.075 - 0.08 * sm(0, 1, u) : h - 0.095;
  const mode = warm ? "gold" : "rain";
  sky(t, mode, h, xSun, ySun);
  sea(t, h, xSun, mode, !warm);
  let X = (P ? (warm ? 0.37 : 0.46) : warm ? 0.35 : 0.58) - 0.045 * u,
    Y = h + (P ? 0.115 : 0.136) + 0.01 * sin(t * 2.81);
  if (wide) {
    X = 0.25;
    Y = h + 0.065;
  }
  const z = wide ? 17 : warm ? 10.9 - 1.4 * u : 8.1 - 1.16 * u;
  c.save();
  for (let i = 0; i < 42; i++) {
    const [a, b, f] = rnd[i];
    const y = H * Y + 4 + ((a * 160 + 43) * 8) / z;
    ellipse(
      X * W + 36 * cos(t * 3 + b * 29) + (b - 0.5) * 94,
      y,
      ((f * 126 + 27) * (1 - a * 0.7) * 8) / z,
      4 + f * 3,
      i % 2 ? "#ff794638" : "#0b29444d",
    );
  }
  c.restore();
  boat.rotation.set(0.045 * sin(1.7 * t), -0.26 + 0.125 * u, 0.055 * sin(2.48 * t));
  pennant.rotation.y = 0.43 * sin(t * 9);
  shoot(base, V(0, 0, 0), z, 0.19, 0.105, X, Y, mode);
  for (let i = 0; i < 38; i++) {
    const [a, b, f, v] = rnd[i + 300];
    const x = X * W + (((a - 0.5) * 4.25 + 0.14 * sin(t * 3 + v * 6)) * 1080) / z;
    ellipse(
      x,
      H * Y + ((35 + f * 15 + 13 * (0.5 - a) + 11 * cos(t * 2.48) * (a - 0.5) * 2) * 8) / z,
      4 + 34 * b,
      1.5 + f * 2,
      "#dbfdfdb3",
    );
  }
  if (!warm) rain(t, 0.85);
  else birds(t - 20, W * 0.19, H * 0.41, 390);
}
