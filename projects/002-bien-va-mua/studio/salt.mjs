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
  mesh,
  mat,
  box,
  cyl,
  oval,
  rod,
  batch,
  water,
  shoot,
  project,
} from "./world.mjs";
import { sky, sea, glow, rnd, ellipse, star, birds } from "./sky.mjs";
const salt = mat(0xfffbf4, { roughness: 0.46, metalness: 0.05 });
const ice = new T.BoxGeometry(1, 1, 1);
function pile(root, x, y, z, r, n) {
  const base = group(root, x, y, z);
  const core = cyl(base, salt, 0, 0.28 * r, 0, 0.081 * r, 0.9 * r, 0.59 * r, 19);
  core.castShadow = false;
  const grains = [];
  for (let i = 0; i < n; i++) {
    const a = rand() * TAU,
      l = (i < 0.87 * n ? pow(rand(), 0.65) : 1 + rand() * 0.25) * r;
    const h = 0.62 * clamp(1 - l / r),
      s = (0.027 + 0.075 * rand()) * r;
    grains.push([
      l * sin(a),
      h * r + s * 0.39,
      l * cos(a),
      s,
      s * 0.94,
      s,
      rand(),
      rand() * 3,
      rand(),
      [0xeeeae5, 0xfcffff, 0xe2edf1, 0xf7faff][i % 4],
    ]);
  }
  batch(base, ice, salt, grains);
  return base;
}
const model = group(),
  cube = water(model, 4.28, 3.53, 2.37, true),
  tray = group(model);
const copper = mat(0xc78530, { metalness: 0.36, roughness: 0.24 });
cyl(tray, copper, 0, -0.105, 0, 1.46, 1.3, 0.16, 64);
cyl(tray, 0xffefa9, 0, -0.02, 0, 1.45, 1.47, 0.045, 64);
const saltTop = pile(tray, 0, 0, 0, 1.12, 1210);
const ring = mesh(tray, new T.TorusGeometry(1.42, 0.036, 10, 76), copper);
ring.rotation.x = -Math.PI / 2;
export function amount(t, u) {
  const P = st.isPortrait,
    { W, H } = st;
  sky(t, "deep", 0.66);
  glow(W * (P ? 0.5 : 0.603), H * 0.49, W * 0.42, "#9ffff7", 0.35);
  const a = sm(0.07, 0.62, u),
    b = sm(0.17, 0.64, u);
  tray.position.y = 0.19 + 2.12 * a;
  tray.rotation.y = -0.33 + u * 0.62;
  saltTop.scale.y = 0.04 + 0.96 * b;
  cube.flow(t, 0.054);
  const scale = (P ? 7.2 : 8.68) - u * 0.45;
  shoot(
    model,
    V(0, 0.15, 0),
    scale,
    -0.75 + 0.49 * u,
    0.29 + 0.054 * cos(u * 4),
    P ? 0.5 : 0.625,
    P ? 0.551 : 0.51,
  );
  for (let i = 0; i < 140; i++) {
    const [x, y, l, f] = rnd[250 + i];
    const k = sm(0.15 + 0.18 * f, 0.65 + 0.18 * f, u);
    const [X, Y] = project(
      model,
      (x - 0.5) * (3.82 - k * 2.35),
      lerp(-0.32 - y * 1.56, tray.position.y + 0.08, k) + 0.065 * sin(t + f * 10),
      1.79 - k * 1.7,
    );
    c.globalAlpha = (1 - k) * 0.84;
    glow(X, Y, 14, "#fff9c3");
    ellipse(X, Y, 2 + l * 2, 2 + l * 2, "#fffaad");
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 5; i++) {
    const [x, y] = project(tray, cos(i * 4) * 0.74, 0.66 - 0.42 * abs(cos(i * 4)), 0.48);
    star(x, y, 24, b * pow(clamp(sin(7 * t + i * 22)), 4));
  }
}
const farm = group(),
  lines = 0x976441,
  fields = [];
box(farm, 0x956441, 0, -0.45, 0, 10.2, 0.91, 8.12);
box(farm, 0xcd8b59, 0, -0.16, 0, 10.27, 0.12, 8.15);
const colors = [
  0x43999b, 0xe09786, 0xc67884, 0xf2a068, 0x5ba1a0, 0x72aeb4, 0xea9285, 0xba6571, 0x62b4bf, 0x90d1c4,
  0xd16661, 0xc1ac94,
];
for (let j = 0; j < 3; j++)
  for (let i = 0; i < 4; i++) {
    let x = (i - 1.5) * 2.52,
      z = (j - 1) * 2.68;
    let g = group(farm, x, 0, z);
    let m = box(g, new T.MeshBasicMaterial({ color: colors[j * 4 + i] }), 0, 0.022, 0, 2.398, 0.07, 2.528);
    fields.push(m);
    if (!(j === 0 && i < 2) && (i + j) % 2 === 0) {
      for (let k = 0; k < 3; k++)
        pile(g, -0.53 + k * 0.59, 0.073, 0.79 - 0.09 * (k % 2), 0.345 + rand() * 0.08, 120);
    }
    for (let f = 0; f < 26; f++)
      box(
        g,
        mat(0xffebc9, { transparent: true, opacity: 0.12 + rand() * 0.26 }),
        rand() * 1.83 - 0.9,
        0.062,
        rand() * 2.22 - 1.15,
        0.035 + rand() * 0.38,
        0.01,
        0.015,
      );
  }
for (let i = 0; i < 5; i++) box(farm, 0xe3a165, (i - 2) * 2.52, 0.071, 0, 0.13, 0.19, 8.11);
for (let i = 0; i < 4; i++) box(farm, 0xf5ba7e, 0, 0.078, (i - 1.5) * 2.68, 10.26, 0.21, 0.147);
const shed = group(farm, -3.6, 0.21, -2.48);
for (const x of [-0.83, 0.83])
  for (const z of [-0.72, 0.72]) box(shed, 0x775036, x, 0.54, z, 0.09, 1.19, 0.09);
box(shed, 0x6b3b26, 0, 0.025, 0, 2.15, 0.18, 1.95);
for (const s of [-1, 1]) {
  const roof = box(shed, 0xa34624, 0, 1.24, 0.5 * s, 2.5, 0.107, 1.23);
  roof.rotation.x = s * 0.57;
  for (let k = -7; k <= 7; k++)
    rod(shed, k % 2 === 0 ? 0xb45222 : 0xee8444, V(k * 0.165, 1.64, 0), V(k * 0.165, 1.0, 1.025 * s), 0.058);
}
pile(shed, 0.22, 0.126, 0.08, 0.65, 230);
for (let i = 0; i < 3; i++) {
  const x = -1.67 + 0.57 * i,
    h = 2.43 + i * 0.22,
    z = -3.49 + 0.35 * sin(i * 3.8);
  const top = V(x + sin(i * 21) * 0.36, h, z);
  rod(farm, 0x714a2f, V(x, 0.08, z), top, 0.071);
  for (let j = 0; j < 9; j++) {
    const a = (j * TAU) / 9 + i,
      f = 0.69 + 0.36 * rand();
    const leaf = oval(
      farm,
      [0x395528, 0x325229, 0x638441][j % 3],
      top.x + cos(a) * f * 0.48,
      h + 0.075,
      top.z + sin(a) * f * 0.48,
      f * 0.64,
      0.075,
      0.203,
      true,
    );
    leaf.rotation.order = "YXZ";
    leaf.rotation.y = -a;
    leaf.rotation.z = rand() * 0.65 - 0.37;
  }
}
const rake = group(farm, 1.18, 0.21, 2.32);
rod(rake, 0x774020, V(0, 0, 0), V(0.7, 1.3, 0.15), 0.041);
box(rake, 0xf5a776, 0, 0, 0, 0.16, 0.16, 1.25);
const flat = group();
const pan = box(flat, 0xd79669, 0, -0.29, 0, 20, 0.47, 14);
const brine = water(flat, 19.6, 13.96, 0.38, true),
  crystals = [];
for (let i = 0; i < 38; i++) {
  const x = (rand() - 0.5) * 8,
    z = (rand() - 0.5) * 5;
  if (x * x + z * z < 1.62) continue;
  const size = 0.16 + rand() * 0.53;
  let m = box(flat, salt, x, 0, z, size, size, size);
  m.rotation.set(rand() * 0.64, rand() * 2, rand() * 0.26);
  crystals.push([m, size]);
}
for (let i = 0; i < 4; i++) {
  let a = i * 1.57;
  const m = box(
    flat,
    mat([0xe0f7ff, 0xf6fafc, 0xffffff, 0xcde3f3][i], { roughness: 0.32 }),
    [0.16, -0.57, 0.67, -0.36][i],
    0,
    [0, 0.34, 0.37, -0.66][i],
    1,
    1,
    1,
  );
  m.rotation.set(0.093 + i * 0.036, a + 0.18 * i, 0.1 + i * 0.15);
  crystals.push([m, [1.23, 0.62, 0.71, 0.68][i]]);
  for (const s of [-1, 1])
    for (const k of [-1, 1]) {
      const edges = new T.MeshBasicMaterial({ color: 0xfffff7 });
      box(m, edges, s * 0.496, k * 0.496, 0, 0.012, 0.012, 1);
      box(m, edges, 0, s * 0.496, k * 0.496, 1, 0.012, 0.012);
      box(m, edges, s * 0.496, 0, k * 0.496, 0.012, 1, 0.012);
    }
}
const sand = [];
for (let i = 0; i < 1020; i++) {
  let x = (rand() - 0.5) * 9,
    z = (rand() - 0.5) * 6,
    s = pow(rand(), 2) * 0.147 + 0.014;
  sand.push([x, s * 0.19 - 0.015, z, s, s, s, rand(), rand(), rand()]);
}
batch(flat, ice, salt, sand);
export function saltPans(t, i, u) {
  const P = st.isPortrait,
    { W, H } = st;
  sky(t, "gold", 0.49, 0.74, 0.38);
  sea(t, 0.49, 0.74, "gold");
  if (i === 13) {
    birds(t - 45.6, W * 0.18, H * 0.354, 350);
    shoot(
      farm,
      V(0.1, 0.33, 0),
      P ? 14.1 - 1.25 * u : 12.3 - 1.44 * u,
      -0.61 + 0.31 * u,
      0.57 + 0.22 * u,
      P ? 0.5 : 0.56,
      P ? 0.567 : 0.52,
      "gold",
    );
  } else {
    const k = sm(0.04, 0.72, u);
    brine.position.y = 0.39 - 0.55 * k;
    brine.flow(t, 0.026);
    crystals.forEach(([obj, s], q) => {
      const l = sm(0.2 + (q % 4) * 0.04, 0.73 + (q % 4) * 0.032, u);
      const a = 0.025 + s * l;
      obj.scale.setScalar(a);
      obj.position.y = a * 0.52 - 0.045;
    });
    shoot(
      flat,
      V(0, 0.49, 0),
      (P ? 5.64 : 5.45) - 1.68 * u,
      -0.45 + 0.93 * u,
      0.228 - 0.109 * u,
      P ? 0.5 : 0.57,
      P ? 0.55 : 0.58,
      "gold",
    );
    for (let j = 0; j < 44; j++) {
      const [a, b, f, l] = rnd[984 + j],
        s = frac(u * 2.2 + a);
      const X = W * (0.08 + b * 0.84) + 15 * sin(l * 22 + s * 7),
        Y = H * (0.526 + 0.12 * f) - s * 327;
      c.globalAlpha = 0.63 * sin(s * 3.14159) * (1 - sm(0.27, 0.64, u));
      ellipse(X, Y, 2.5 + l * 4, 2.5 + l * 4, "#ffffec");
    }
    c.globalAlpha = 1;
    for (let q = 0; q < 10; q++) {
      const [m] = crystals[crystals.length - 1 - (q % 4)];
      const [x, y] = project(m, q % 2 ? -0.5 : 0.51, 0.51, 0.51);
      star(x, y, 27 + q * 2, k * pow(clamp(sin(6 * t + q * 21)), 5));
    }
  }
}
