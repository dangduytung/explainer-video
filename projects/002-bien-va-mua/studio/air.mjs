import {
  T,
  st,
  ctx as c,
  TAU,
  rand,
  frac,
  sin,
  cos,
  pow,
  abs,
  clamp,
  lerp,
  sm,
  V,
  group,
  mat,
  oval,
  rod,
  shoot,
  project,
  mountainCloud,
} from "./world.mjs";
import { sky, sea, glow, rnd, ellipse, star, birds, rain, fade, sailing } from "./sky.mjs";
const molecules = group(),
  oxy = new T.MeshPhongMaterial({ color: 0xe52328, shininess: 40, specular: 0xffbb99 }),
  hydrogen = new T.MeshPhongMaterial({ color: 0xf4fbff, shininess: 48, specular: 0xffffff });
const waterParts = Array.from({ length: 22 }, (_, i) => {
  const g = group(molecules);
  oval(g, oxy, 0, 0, 0, 0.455);
  for (let a of [-1, 1]) {
    const dest = V(a * 0.512, 0.401, 0);
    rod(g, 0xb9c2c5, V(0, 0, 0), dest, 0.137);
    oval(g, hydrogen, dest.x, dest.y, 0, 0.28);
  }
  return g;
});
const ions = [0xff9431, 0x51df95].map((color, j) =>
  oval(
    molecules,
    new T.MeshPhongMaterial({ color, specular: 0xefffff, shininess: 36 }),
    0,
    0,
    0,
    0.68 + j * 0.09,
  ),
);
function surfaceY(t, x, y) {
  return y + 17 * sin(x * 0.009 + t * 2) + 6 * cos(x * 0.021 - t * 3) + 4 * sin(x * 0.038 + t * 2.1);
}
export function vapor(t, i, u) {
  const P = st.isPortrait,
    { W, H } = st;
  let zoom = sm(27.28, 28.64, t),
    h = lerp(0.51, 0.355, zoom);
  const Y = H * h;
  sky(t, "gold", 0.63, 0.79, h - 0.105, false);
  c.save();
  const outline = () => {
    c.beginPath();
    for (let x = -3; x <= W + 8; x += 5) c.lineTo(x, surfaceY(t, x, Y));
  };
  outline();
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.closePath();
  c.clip();
  fade(Y - 34, H, [
    [0, "#9bffec"],
    [0.063, "#13bcca"],
    [0.34, "#046e90"],
    [0.82, "#052b53"],
    [1, "#031b32"],
  ]);
  for (let j = 0; j < 23; j++) {
    const X = W * (0.05 + 1.16 * rnd[j][0]),
      r = 64 + sin(t + j * 1.86) * 32;
    c.beginPath();
    c.moveTo(X, Y - 34);
    c.lineTo(X - 212, H);
    c.lineTo(X - r * 5, H);
    c.lineTo(X + r * 0.59, Y - 34);
    c.fillStyle = "#bcffff0f";
    c.fill();
  }
  for (let k = 0; k < 140; k++) {
    const [a, b, d, f, l] = rnd[200 + k];
    let x = a * W + 13 * sin(t + d * TAU),
      y = Y + frac(b - t * 0.053) * (H - Y);
    if (k < 42) {
      c.strokeStyle = "#b2f7ff50";
      c.lineWidth = 1.6;
      c.beginPath();
      c.arc(x, y, 3 + l * 7, 0, TAU);
      c.stroke();
    } else ellipse(x, y, 1 + 3 * l, 1 + 3 * l, "#beffff9c");
  }
  outline();
  c.strokeStyle = "#f8fff6";
  c.lineWidth = 8;
  c.stroke();
  c.restore();
  const centerX = P ? 0.49 : 0.55,
    centerY = P ? 0.57 : 0.59;
  const spacing = (P ? 176 : 217) + zoom * 60;
  const pos = (g, x, y, s) => {
    g.position.set((x - W * 0.5) / 100, (H * 0.5 - y) / 100, 0);
    g.scale.setScalar(s);
  };
  for (let j = 0; j < 2; j++) {
    const x = W * centerX + (j ? 1 : -1) * spacing + 22 * sin(t * 1.6 + 1.8 * j);
    const y = Y + (P ? 268 : 172) + 27 * cos(t * 1.55 + j * 2.5) + zoom * 28;
    const r = (j ? 0.93 : 0.83) + zoom * (P ? 0.55 : 0.39);
    pos(ions[j], x, y, r);
    glow(x, y, r * 183, j ? "#58ffc1" : "#ffab43", 0.39 + 0.25 * zoom);
  }
  for (let j = 0; j < waterParts.length; j++) {
    const [a, b, f, v, k] = rnd[440 + j],
      g = waterParts[j];
    g.visible = true;
    let x, y, s;
    if (j < 4) {
      const phase = frac((t - 23.85) / 3.24 + [0, 0.41, 0.74, 0.22][j]);
      const peak = phase * (P ? 1220 : 775);
      x = W * [0.5, 0.18, 0.85, 0.68][j] + 42 * sin(phase * 6 + j * 1.5);
      y = Y + 90 - peak;
      s = (j === 0 ? 1.16 : 0.64 + f * 0.31) * sm(0, 0.12, phase) * (1 - sm(0.59, 0.93, phase));
      s *= sm(P ? 0.235 : 0.174, P ? 0.32 : 0.25, y / H);
      if (i === 8) s *= 1 - zoom;
      if (s > 0.18) {
        let q = y + 63 * s;
        for (let a = 0; a < 8; a++)
          ellipse(x - 14 * sin(a * 0.44), q + a * 15, 4 - a * 0.4, 4 - a * 0.4, "#fffac0bd");
      }
    } else {
      let idx = j - 4,
        top = idx < 6;
      let n = idx % 6;
      x = (W * (n + 0.4)) / 6 + 27 * sin(t * 1.33 + j * 0.83);
      y = Y + (top ? (P ? 108 : 91) : P ? 445 : 302) + (idx > 11 ? 157 : 0) + 17 * cos(t * 1.37 + v * 4);
      s = (0.52 + f * 0.26) * (P ? 0.96 : 1.1);
      if (top && zoom > 0.01) y -= zoom * 13;
      if (!top && idx <= 11) y += zoom * (P ? 77 : 64);
      if (idx > 11) y += zoom * (P ? 121 : 81);
      for (const ion of ions) {
        const dx = x - (W * 0.5 + ion.position.x * 100),
          dy = y - (H * 0.5 - ion.position.y * 100);
        s *= sm(ion.scale.x * 100 + 4, ion.scale.x * 100 + 55, Math.hypot(dx, dy));
      }
    }
    pos(g, x, y, Math.max(0.00001, s));
    g.rotation.set(0.4 * sin(t * 2.8 + j), 0.8 * cos(t * 1.24 + j), t * (0.55 + k * 0.66) + j * 1.57);
    if (s < 0.03) g.visible = false;
  }
  shoot(molecules, V(0, 0, 0), 10.8, 0, 0);
  ions.forEach((m, j) => {
    const [x, y] = project(m);
    st.drawText(j ? "Cl−" : "Na+", x, y, {
      align: "center",
      baseline: "middle",
      size: m.scale.x * 50,
      weight: 700,
      color: j ? "#08382d" : "#632610",
      role: "label",
    });
  });
}
const bank = group();
const puffs = [
  mountainCloud(bank, -0.3, 0.29, 0.03, 1.56),
  mountainCloud(bank, 0.48, 0.31, 0.68, 1.09),
  mountainCloud(bank, -1.33, -0.02, 0.3, 0.83),
  mountainCloud(bank, 1.38, -0.14, 0.1, 0.74),
];
const milk = mat(0xf8fbff, { roughness: 1 });
for (let j = 0; j < 72; j++) {
  let a = rand() * TAU,
    v = rand() * 0.78 + 0.22;
  const x = cos(a) * 2.13 * v,
    y = -0.41 + rand() * (1 - abs(x) / 2.24) * 1.78;
  const r = (0.21 + rand() * 0.48) * (1 - 0.13 * abs(x));
  const p = oval(bank, milk, x, y, sin(a) * 1.13 * v, r, r * 0.91, r);
  p.castShadow = false;
}
const glass = document.createElement("canvas");
glass.width = glass.height = 496;
const g = glass.getContext("2d");
function gem(x, y, r, a = 1, lens = false) {
  if (r < 0.3 || a < 0.01) return;
  c.save();
  c.globalAlpha *= clamp(a);
  c.translate(x, y);
  c.scale(r, r);
  const grad = c.createRadialGradient(0.18, 0.25, 0.12, 0, 0, 1);
  grad.addColorStop(0, "#90f3ff66");
  grad.addColorStop(0.49, "#198ab9aa");
  grad.addColorStop(0.75, "#13578acd");
  grad.addColorStop(0.935, "#98faffda");
  grad.addColorStop(1, "#eeffffee");
  if (lens) {
    c.save();
    c.beginPath();
    c.arc(0, 0, 0.988, 0, TAU);
    c.clip();
    c.scale(-1, -1);
    c.drawImage(glass, -1, -1, 2, 2);
    c.restore();
    c.globalAlpha *= 0.48;
  }
  ellipse(0, 0, 1, 1, grad);
  c.lineWidth = 0.012;
  c.strokeStyle = "#eeffff";
  c.stroke();
  c.globalAlpha = a;
  ellipse(-0.37, -0.55, 0.212, 0.106, "#ffffffdf", -0.51);
  ellipse(-0.625, -0.31, 0.061, 0.045, "#ffffffdf", -0.8);
  c.lineCap = "round";
  c.beginPath();
  c.arc(0.014, -0.022, 0.829, 0.33, 1.47);
  c.strokeStyle = "#bffbffe6";
  c.lineWidth = 0.037;
  c.stroke();
  c.beginPath();
  c.arc(-0.001, 0.014, 0.905, 3.42, 4.95);
  c.strokeStyle = "#ffffffbd";
  c.lineWidth = 0.021;
  c.stroke();
  c.restore();
}
export function condensation(t, i, u) {
  const { W, H, isPortrait: P } = st;
  const rainStart = sm(36.74, 38.5, t);
  const yCloud = P ? 0.485 : 0.452;
  const h = P ? 0.738 : 0.707;
  sky(t, i >= 11 ? "rain" : "day", h, 0.79, 0.42);
  sea(t, h, 0.79, i === 11 ? "rain" : "day", i >= 11);
  if (i === 9 || i === 10) {
    for (let j = 0; j < 164; j++) {
      const [a, b, d, f, k] = rnd[620 + j];
      const progress = sm(31.25 + f * 0.75, 35.43 + d * 0.34, t);
      const x =
        lerp((0.08 + a * 0.84) * W, W * 0.522 + (a - 0.5) * 559, progress) + 29 * sin(t * 1.15 + d * TAU);
      const y =
        lerp((0.82 - b * 0.58) * H, yCloud * H + (b - 0.5) * 200, progress) + 45 * sin(t * 1.8 + k * 30);
      const r = (j < 12 ? 31 + vibrate(k) * 33 : 7 + 18 * f) * sm(31 + f * 1.6, 32 + f * 1.4, t);
      gem(x, y, r * (1 - progress * 0.63), (0.28 + k * 0.72) * (1 - progress));
      if (r < 0.3) ellipse(x, y, 3, 3, "#c2f6ffab");
    }
  }
  if (i === 9 || i === 10 || i === 11) {
    const s = sm(33.6, 35.74, t) * (0.957 + 0.043 * cos(t * 1.94));
    if (s > 0.005) {
      bank.scale.setScalar(s);
      for (let k = 0; k < puffs.length; k++) puffs[k].position.y = 0.19 + 0.17 * cos(t * 1.47 + k * 1.88);
      const x = P ? 0.495 : 0.552;
      shoot(
        bank,
        V(0, 0, 0),
        P ? 7.47 : 8.3,
        -0.77 + 0.28 * (t - 33.7),
        0.075,
        x,
        yCloud - rainStart * (P ? 0.115 : 0.088),
        i === 11 ? "rain" : "day",
      );
    }
  }
  if (i === 10) birds(t - 34.8, 0.22 * W, 0.586 * H, 295);
  if (i === 11) {
    rain(t, sm(0.19, 0.74, u), P ? 0.36 : 0.38, h + 0.15, P ? 0.04 : 0.279, P ? 0.95 : 0.864);
    const y = H * lerp(0.483, 0.76, pow(u, 2.05)),
      x = W * (P ? 0.5 : 0.55);
    const dist = lerp(176, 0, sm(0.075, 0.45, u));
    const a = 1 - sm(0.89, 0.979, u);
    gem(x - dist, y - 16, 55, (1 - sm(0.335, 0.46, u)) * a);
    gem(x + dist, y + 16, 68, (1 - sm(0.335, 0.46, u)) * a);
    gem(x, y, (37 + sm(0.22, 0.45, u) * 59) * a);
    const k = sm(0.844, 1, u);
    if (k > 0.001)
      for (let z = 0; z < 3; z++) {
        c.beginPath();
        c.ellipse(x, 0.742 * H, 16 + k * (112 + z * 41), 7 + k * (12 + z * 4), 0, 0, TAU);
        c.lineWidth = 5 * (1 - k);
        c.strokeStyle = "#e7ffffd0";
        c.stroke();
      }
  }
}
function vibrate(x) {
  return 0.48 + cos(39 * x) * 0.41;
}
export function lonely(t, u) {
  const { W, H, isPortrait: P } = st,
    x = W * (P ? 0.5 : 0.595),
    y = H * (P ? 0.509 : 0.508);
  sailing(t, u, false, true);
  g.clearRect(0, 0, 496, 496);
  g.drawImage(st.canvas, 0, H * 0.5 - W * 0.202, W * 0.613, W * 0.613, 0, 0, 496, 496);
  const r = (P ? 298 : 246) * (1 + 0.065 * sin(u * 4.4)) * (0.59 + 0.41 * sm(0, 0.29, u));
  glow(x, y, r * 1.6, "#bcfaff", 0.55);
  gem(x, y + 8 * sin(t * 3), r, 1, true);
  const a = x + 0.355 * r + 14 * sin(t * 2),
    b = y + 0.346 * r + 15 * cos(t * 1.3);
  glow(a, b, 44, "#ffb831", 0.91);
  ellipse(a, b, 10, 10, "#ffed95");
  star(a, b, 24, 0.55 + 0.4 * cos(t * 3));
}
