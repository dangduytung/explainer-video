import {
  T,
  st,
  ctx as c,
  rand,
  frac,
  sin,
  cos,
  pow,
  abs,
  exp,
  clamp,
  lerp,
  sm,
  V,
  group,
  mesh,
  mat,
  batch,
  water,
  shoot,
  mountainCloud,
  project,
} from "./world.mjs";
import { sky, rain, glow, rnd, ellipse } from "./sky.mjs";
const valley = group(),
  spruce = [],
  trunks = [],
  rocks = [];
const guide = (z) => 0.87 * sin(z * 1.47 + 0.2) + 0.39 * sin(z * 2.66 - 0.72);
const wid = (z) => 0.205 + 0.1 * clamp((z + 4) / 5) + 0.42 * sm(-0.63, 1.75, z);
const river = (z) => 0.034 + 1.47 * pow(clamp((1.35 - z) / 5.55), 1.64);
function height(x, z) {
  const r = abs(x - guide(z)),
    q = sm(wid(z) * 0.84, wid(z) + 0.32, r);
  const lump =
    0.12 * sin(x * 3.3 + z * 0.6) + 0.074 * sin(2.67 * z - x * 0.7) + 0.061 * cos(z * 5.25 + x * 3.6);
  const hill = pow(clamp((1.13 - z) * 0.22), 1.4);
  const body = 0.15 + hill * (0.77 + 1.86 * exp(-((abs(x) - 2.58) ** 2) * 0.94)) + 0.095 * r + lump;
  return (
    river(z) -
    0.057 +
    q * (body * sm(0.04, 1.23, 1.88 - z + 0.26 * cos(x * 2.43))) -
    0.62 * sm(0.82 + 0.14 * sin(x * 3.6), 2 + 0.31 * cos(x * 3), z)
  );
}
const b = 4.2,
  m = 112,
  coords = [],
  tints = [],
  idx = [];
const col = (x) => new T.Color(x);
for (let j = 0; j <= m; j++)
  for (let i = 0; i <= m; i++) {
    const x = b * ((2 * i) / m - 1),
      z = b * ((2 * j) / m - 1),
      y = height(x, z);
    const q = rand() * 0.04 - 0.02;
    let C = col(0xecc57b)
      .lerp(col(0x88b648), sm(0.07, 0.41, y + q))
      .lerp(col(0x206346), sm(0.46, 2.1, y + q))
      .lerp(col(0x75716a), sm(1.6, 2.5, y))
      .lerp(col(0xe9faf8), sm(3.18, 3.75, y + 0.13 * sin(x * 7 + z * 9)));
    if (abs(x - guide(z)) < wid(z) + 0.087) C.lerp(col(0xc5aa72), 0.47);
    C.multiplyScalar(0.88 + rand() * 0.23);
    coords.push(x, y, z);
    tints.push(...C.toArray());
    const a = j * (m + 1) + i;
    if (j < m && i < m) idx.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2);
  }
function sheet(vertices, colors, id, root, shiny = false) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(id);
  g.computeVertexNormals();
  return mesh(
    root,
    g,
    mat(0xffffff, {
      vertexColors: true,
      flatShading: !shiny,
      side: T.DoubleSide,
      roughness: shiny ? 0.19 : 0.9,
    }),
  );
}
sheet(coords, tints, idx, valley);
for (let k = 0; k < 4; k++) {
  const vs = [],
    cl = [],
    ii = [];
  for (let i = 0; i <= m; i++) {
    const u = b * ((i * 2) / m - 1),
      x = k < 2 ? u : k === 2 ? -b : b,
      z = k < 2 ? (k === 0 ? -b : b) : u,
      Y = height(x, z);
    for (let j = 0; j < 6; j++) {
      let y = [Y, Y * 0.8 - 0.09, Y * 0.7 - 0.23, Y * 0.72 - 0.45, Y * 0.76 - 0.52, -1.68][j];
      vs.push(x, y, z);
      cl.push(...col([0x715c36, 0x835032, 0xc98953, 0xb87245, 0xdfae73, 0x6b402d][j]).toArray());
      if (j < 5 && i < m) {
        let a = i * 6 + j;
        ii.push(a, a + 1, a + 6, a + 6, a + 1, a + 7);
      }
    }
  }
  sheet(vs, cl, ii, valley);
}
const estuary = water(valley, b * 2 + 0.036, 3.663, 1.692);
estuary.position.z = 2.39;
const rv = [],
  rc = [],
  ri = [];
for (let i = 0; i <= 144; i++) {
  let z = -4.2 + (5.6 * i) / 144,
    r = wid(z);
  for (let j = 0; j <= 6; j++) {
    rv.push(guide(z) + (j / 3 - 1) * r, river(z), z);
    rc.push(...col(j === 0 || j === 6 ? 0x9efcee : j === 1 || j === 5 ? 0x25dacf : 0x068cbb).toArray());
    const a = i * 7 + j;
    if (j < 6 && i < 144) ri.push(a, a + 7, a + 1, a + 1, a + 7, a + 8);
  }
}
sheet(rv, rc, ri, valley, true);
for (let i = 0; i < 500; i++) {
  const x = (rand() - 0.5) * 8,
    z = rand() * 5.05 - 3.94,
    y = height(x, z);
  if (abs(x - guide(z)) < wid(z) + 0.23 || y < 0.21 || y > 2.18 || rand() < 0.36) continue;
  const h = 0.22 + rand() * 0.51,
    w = h * 0.206;
  trunks.push([x, y + h * 0.18, z, w * 0.19, h * 0.55, w * 0.19, 0, 0, 0]);
  const shade = [0x104330, 0x206346, 0x418346, 0x1c6c43, 0x325c32][i % 5];
  spruce.push(
    [x, y + h * 0.44, z, w, h * 0.62, w, 0, rand(), 0, shade],
    [x, y + h * 0.725, z, w * 0.78, h * 0.63, w * 0.78, 0, rand(), 0, shade],
  );
}
for (let i = 0; i < 254; i++) {
  const z = -4.04 + rand() * 5.32,
    x = guide(z) + (i % 2 ? 1 : -1) * (wid(z) + rand() ** 2 * 0.96),
    y = height(x, z);
  const r = 0.043 + 0.15 * rand();
  rocks.push([
    x,
    y,
    z,
    r,
    r * (0.76 + rand() * 0.6),
    r,
    0.5 * rand(),
    rand(),
    rand(),
    [0x736b62, 0x8e8472, 0x455751, 0x918c7e][i % 4],
  ]);
}
batch(valley, new T.ConeGeometry(1, 1, 7), mat(0xffffff, { flatShading: true }), spruce);
batch(valley, new T.BoxGeometry(), mat(0x7b4c2a), trunks);
batch(valley, new T.IcosahedronGeometry(1, 0), mat(0xffffff, { flatShading: true }), rocks);
const clouds = [
  mountainCloud(valley, -1.6, 4.25, -2.68, 0.94),
  mountainCloud(valley, 1.87, 3.75, -1.6, 0.82),
];
export function landscape(t, i, u) {
  const P = st.isPortrait,
    { W, H } = st;
  let focus,
    scale,
    yaw,
    pitch,
    cx = P ? 0.5 : 0.57,
    cy = P ? 0.55 : 0.52;
  sky(t, "rain", 0.67, 0.79, 0.46);
  glow(0.5 * W, 0.62 * H, 720, "#b7f7eb", 0.36);
  clouds.forEach((g, j) => {
    g.visible = i === 2 || i === 3;
    g.position.x = (j ? 1.66 : -2) + sin(t * 0.9 + j) * 0.32;
    g.position.y = (j ? 3.87 : 4.25) + 0.1 * cos(t * 1.25);
  });
  if (i === 2) {
    focus = V(0, 0.91, 0.1);
    scale = (P ? 13.6 : 13.66) - 1.47 * u;
    yaw = -0.6 + 0.31 * u;
    pitch = 0.51 + 0.083 * u;
    if (!P) {
      cy = 0.474;
      cx = 0.613;
    }
  }
  if (i === 3) {
    clouds.forEach((g) => (g.visible = false));
    const z = -2.07 + 0.72 * u;
    focus = V(guide(z) + 0.15, river(z) + 0.22, z);
    scale = 4.17 - 0.74 * u;
    yaw = -0.89 + 0.49 * u;
    pitch = 0.74 + 0.21 * u;
    cx = P ? 0.5 : 0.56;
    cy = 0.5;
  }
  if (i === 4) {
    const z = -1.35 + 3.15 * sm(-0.3, 1.2, u);
    focus = V(guide(z) * 0.65, river(z), z);
    scale = 4.4 + u * 2.05;
    pitch = 1.27 - 0.31 * u;
    yaw = -0.37 + 0.64 * u;
    cy = 0.51;
  }
  if (i === 5) {
    focus = V(0, 0.3, 1.42 - u);
    scale = (P ? 11.35 : 11.9) + u * 0.54;
    yaw = 0.36 - 0.55 * u;
    pitch = 0.4 - 0.13 * u;
    cy = P ? 0.53 : 0.553;
    if (!P) cx = 0.628;
  }
  estuary.flow(t, 0.031);
  shoot(valley, focus, scale, yaw, pitch, cx, cy, "day");
  if (i < 4)
    rain(
      t,
      i === 3 ? 0.84 : 0.68,
      i === 2 ? (P ? 0.31 : 0.14) : 0,
      i === 2 ? 0.65 : 0.97,
      i === 2 ? 0.18 : 0,
      i === 2 ? 0.84 : 1,
    );
  if (i >= 3) {
    c.save();
    c.lineCap = "round";
    for (let k = 0; k < 106; k++) {
      const [a, b, f, v] = rnd[k];
      let z = -4 + frac(a + (t - 10.6) * 0.212) * 6.26;
      let off = (b - 0.5) * 1.34,
        zz = z - 0.095;
      const path = (z) => project(valley, guide(Math.min(z, 1.25)) + off * wid(z), river(z) + 0.026, z);
      const [x, y] = path(z),
        [x2, y2] = path(zz);
      c.beginPath();
      c.moveTo(x2, y2);
      if (z < 1.27) c.lineTo(x, y);
      c.strokeStyle = "rgba(206,255,247," + (0.28 + v * 0.52) + ")";
      c.lineWidth = 1.6 + v * 3;
      c.stroke();
      if (k % 4 !== 0) continue;
      const melt = i === 3 ? sm(0, 0.51, u) : 1;
      const [rx, ry] = project(valley, guide(z) + (b > 0.5 ? 1 : -1) * (wid(z) + 0.085), river(z) + 0.13, z);
      const gx = lerp(rx, x, melt),
        gy = lerp(ry, y, melt);
      glow(gx, gy, scale > 7 ? 16 : 32, "#ffa734", 0.93);
      ellipse(gx, gy, 4 + v * 3, 4 + v * 3, "#ffed9a");
    }
    c.restore();
  }
  if (i === 5) {
    for (let k = 0; k < 116; k++) {
      const [a, b, f, v] = rnd[k + 100];
      const r = 2 + f * 3.4;
      const [x, y] = project(estuary, (a - 0.5) * 7.84, -0.25 - 0.93 * b + 0.1 * sin(t * 2 + v * 10), 1.825);
      c.globalAlpha = 0.41 + 0.57 * sm(0.0, 1.0, u);
      glow(x, y, r * 3.6, "#ffff8c", 0.48);
      ellipse(x, y, r, r, "#ffdf91");
    }
    c.globalAlpha = 1;
  }
}
