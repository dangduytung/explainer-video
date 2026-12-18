import { TAU, smoothstep, lerp, clamp } from "/core/runtime/motion.js";
import { cuts } from "./timeline.mjs";
import { gold, ice, mint, halo, lamp, arrow, beam, track, heading } from "./optics.mjs";

const PI = Math.PI;
const polar = (x, y, r, angle) => ({ x: x + r * Math.cos(angle), y: y - r * Math.sin(angle) });

// From the north, the near-side meridian starts facing left. Keeping spin at
// zero is the counterfactual. Setting it equal to the orbit angle locks the light.
export function experiment(st, t, shot, planets) {
  const { ctx: c, W, H, isPortrait: p } = st;
  const second = shot === "turn" || shot === "rewind";
  const replay = shot === "rewind";
  const elapsed = t - cuts[shot].start;
  const full = shot === "orbit";
  let sweep;
  if (full) sweep = TAU * smoothstep(0.08, cuts.orbit.seconds - 0.32, elapsed);
  else if (replay) sweep = PI * (1 - smoothstep(0.05, 1.21, elapsed));
  else if (second) sweep = PI * smoothstep(cuts.rewind.end - 0.7, cuts.turn.end - 0.48, t);
  else sweep = PI * smoothstep(cuts.fixed.start + 0.57, cuts.hidden.start + 0.58, t);
  const lock = full || (second && !replay) || (replay && elapsed > 1.2);
  const spin = lock ? sweep : 0;
  const color = full ? ice : lock ? mint : "#ff9984";
  const start = full ? PI : 0;
  const angle = start + sweep;
  const zoom = full ? 0.99 + 0.035 * Math.sin(sweep / 2) : 1.01 + (0.046 * (1 - Math.cos(sweep))) / 2;
  const ring = (p ? 306 : full ? 310 : 357) * zoom;
  const x = p ? W * 0.492 : W * 0.657;
  const y = p ? H * (full ? 0.431 : 0.464) : H * (full ? 0.442 : 0.54);
  const e = { x, y, r: (p ? 132 : full ? 145 : 166) * zoom, tilt: 1.14, yaw: -1.32 + 0.24 * t, time: t };
  const m = {
    ...polar(x, y, ring, angle),
    r: (p ? 93 : full ? 92 : 111) * zoom,
    tilt: PI / 2,
    yaw: start + PI + spin,
    sun: [-0.43, 0.63, 0.69],
  };
  const aim = start + PI + spin;
  const light = polar(m.x, m.y, m.r, aim);
  track(c, e, ring, start, sweep, color);
  halo(c, e, true);
  halo(c, m);
  const reach = lock ? ring - e.r - m.r + 9 : ring - e.r - m.r + 34 * (1 - Math.cos(sweep));
  beam(c, m, aim, reach, t);
  planets(st, m, e);
  if (!full) {
    // Radius to the painted meridian. It changes direction only in the second trial.
    c.save();
    c.strokeStyle = "#06091877";
    c.lineWidth = 10;
    c.beginPath();
    c.moveTo(m.x, m.y);
    c.lineTo(light.x, light.y);
    c.stroke();
    c.lineWidth = 5;
    c.strokeStyle = gold;
    c.stroke();
    c.fillStyle = "#fffced";
    c.beginPath();
    c.arc(m.x, m.y, 6, 0, TAU);
    c.fill();
    c.restore();
    if (lock) arrow(c, m.x, m.y, m.r + 22, aim + 0.22, 1.55, mint, 5);
  }
  lamp(c, light.x, light.y, p ? 16 : 19, t);
  if (full) {
    heading(st, "Quanh Trái Đất", "27,3 ngày", ice, smoothstep(0.41, 0.93, elapsed));
  } else {
    let alpha = 1;
    if (replay) alpha = smoothstep(1.1, 1.51, elapsed);
    if (shot === "fixed") alpha = smoothstep(1.88, 2.45, elapsed);
    if (shot === "hidden") alpha = 1 - smoothstep(1.01, 1.4, elapsed);
    if (shot === "turn") alpha = 1 - smoothstep(3.47, 4, elapsed);
    heading(st, lock ? "Thực tế" : "Giả sử", lock ? "Có tự quay" : "Không tự quay", color, alpha);
  }
}

export function spin(st, t, u, planets) {
  const { ctx: c, isPortrait: p } = st;
  const a = TAU * smoothstep(0.035, 0.885, u);
  const m = {
    x: p ? 516 : 1260,
    y: p ? 812 : 463,
    r: (p ? 311 : 298) * (1 + 0.064 * u),
    tilt: PI / 2,
    yaw: PI + a,
  };
  const light = polar(m.x, m.y, m.r, PI + a);
  halo(c, m);
  track(c, m, m.r + 54, PI, a, gold);
  planets(st, m);
  arrow(c, m.x, m.y, m.r + 54, PI + a - 0.6, 0.6, gold, 7);
  c.save();
  c.strokeStyle = "#ffe29fb3";
  c.lineWidth = 4;
  c.setLineDash([10, 10]);
  c.beginPath();
  c.moveTo(m.x, m.y);
  c.lineTo(light.x, light.y);
  c.stroke();
  c.fillStyle = "#fff6ce";
  c.beginPath();
  c.arc(m.x, m.y, 9, 0, TAU);
  c.fill();
  c.restore();
  lamp(c, light.x, light.y, 22, t);
  heading(st, "Quanh trục", "27,3 ngày", gold, 1 - smoothstep(0.88, 1, u));
}

// Stay in a frame pointing from Earth to the Moon. Only the excess spin
// is visible here. It reaches zero as the beam settles on the Earth.
export function tides(st, t, u, planets) {
  const { ctx: c, isPortrait: p } = st;
  const seconds = t - cuts.tides.start;
  const lock = smoothstep(3.11, 3.57, seconds);
  const path = 4.5 * PI * (1 - clamp(seconds / 3.35)) ** 2;
  const dir = p ? 1.09 : 0.13;
  const e = {
    x: p ? 224 : 166,
    y: p ? 1494 : 620,
    r: (p ? 450 : 500) * (1 - 0.17 * u),
    tilt: 0.4,
    yaw: -2.25 + 1.78 * u,
    roll: -0.41,
    sun: [0.91, 0.53, 0.22],
    time: t,
  };
  const distance = (p ? 855 : 1217) - 29 * u;
  const m = {
    ...polar(e.x, e.y, distance, dir),
    r: lerp(p ? 225 : 251, p ? 187 : 225, u),
    tilt: PI / 2,
    yaw: dir + PI - path,
    sun: [0.91, 0.53, 0.22],
  };
  const light = polar(m.x, m.y, m.r, m.yaw);
  const len = distance - m.r - e.r;
  halo(c, e, true);
  halo(c, m);
  c.save();
  c.translate(e.x, e.y);
  c.rotate(-dir);
  for (let i = 0; i < 4; i++) {
    const frac = (t * 0.69 + i / 4) % 1;
    const r = e.r + frac * len;
    c.beginPath();
    c.arc(0, 0, r, -0.33, 0.33);
    c.globalAlpha = 0.71 * Math.sin(PI * frac) * (1 - lock);
    c.lineWidth = 3.3;
    c.strokeStyle = ice;
    c.stroke();
  }
  c.restore();
  if (seconds < 3.3) arrow(c, m.x, m.y, m.r + 33, m.yaw + 0.06, 1.93 * (1 - lock), gold, 7);
  beam(c, m, m.yaw, len * (0.35 + 0.65 * lock), t);
  planets(st, m, e);
  lamp(c, light.x, light.y, 22, t);
  st.drawText("Khóa thủy triều", p ? 518 : st.W * 0.56, p ? st.safe.top + 174 : st.safe.top + 85, {
    color: gold,
    align: "center",
    size: p ? 88 : 90,
    alpha: lock,
    maxWidth: st.safe.w - 80,
    role: "subject",
    shadowBlur: 20,
    shadowColor: "#080815",
  });
}
