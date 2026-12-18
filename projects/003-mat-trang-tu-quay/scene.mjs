import * as THREE from "three";
import { ExplainerStage } from "/core/runtime/stage.js";
import { smoothstep, lerp, TAU, clamp } from "/core/runtime/motion.js";
import plan, { cuts } from "./timeline.mjs";
import { planets } from "./planets.mjs";
import { sky, birds, glow } from "./sky.mjs";
import { gold, mint, captions, halo, heading, scope, lamp, arrow } from "./optics.mjs";
import { experiment, spin, tides } from "./orbit.mjs";
import { station } from "./station.mjs";

const flags = new URLSearchParams(location.search);
const cover = flags.get("cover") === "1";
const st = new ExplainerStage({ ...plan.stage, title: document.title, bg: "#030712" });
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const resize = (w, h) => renderer.setSize(w, h, false);
resize(st.W, st.H);
st.onResize(resize);
const globes = await planets(renderer);
const world = sky();
const surface = station(renderer);

function opening(t) {
  const { ctx: c, isPortrait: p, W, H } = st;
  const climb = smoothstep(2.68, cuts.lamp.start + 0.29, t);
  const zoom = smoothstep(cuts.lamp.start, cuts.lamp.end, t);
  const rise = smoothstep(0, 3.3, t);
  const r = lerp(p ? 222 : 187, p ? 330 : 289, 0.21 + 0.79 * rise);
  const m = {
    x: lerp(W * (p ? 0.51 : 0.578) - 23 * t, W * (p ? 0.483 : 0.5), climb),
    y: lerp(H * (p ? 0.381 : 0.368) - t * 12, H * (p ? 0.411 : 0.433), climb),
    r: lerp(r, p ? 406 : 353, climb) + zoom * (p ? 109 : 77),
    yaw: -TAU / 4 + 0.032 * Math.sin(0.84 * t),
    tilt: 0.035 * Math.sin(t),
    sun: [0.49 - 0.97 * climb, 0.34, 0.94 - 0.23 * climb],
  };
  world(st, t, 1 - climb);
  glow(c, m.x, m.y, m.r * 2.13, [
    [0, "#ffdca994"],
    [0.44, "#ffebbea1"],
    [0.62, "#e6e5ee30"],
    [1, "#fffce200"],
  ]);
  halo(c, m);
  globes(st, m);
  if (t < 3.1) birds(st, t, m);
  const time = t - cuts.lamp.start;
  const light = smoothstep(1.28, 1.49, time);
  const x = m.x + m.r * Math.sin(m.yaw + TAU / 4),
    y = m.y + m.r * Math.sin(m.tilt);
  scope(c, m, t, climb * (1 - smoothstep(0.65, 1, zoom)));
  lamp(c, x, y, 23 + 5 * zoom, t, light);
  if (light > 0) {
    const a = smoothstep(1.41, 2.93, time);
    c.save();
    c.lineWidth = 4.5;
    c.strokeStyle = "#ffeb98";
    c.globalAlpha = light * (1 - a);
    c.beginPath();
    c.arc(x, y, m.r * (0.07 + 0.88 * a), 0, TAU);
    c.stroke();
    c.restore();
  }
}

// A repeatable view from the same telescope after each half orbit.
function eyepiece(t, correct, u) {
  const { isPortrait: p } = st;
  const m = {
    x: p ? 521 : 1228,
    y: p ? 813 : 466,
    r: (p ? 378 : 330) * (1 + u * 0.054),
    yaw: -TAU / 4 + (correct ? 0 : Math.PI),
    sun: [-0.56, 0.48, 0.86],
  };
  halo(st.ctx, m);
  globes(st, m);
  scope(st.ctx, m, t, 0.91);
  if (correct) lamp(st.ctx, m.x, m.y, 21, t);
  heading(
    st,
    "Từ Trái Đất",
    correct ? "Vẫn thấy đèn" : "Đèn khuất",
    correct ? mint : "#ffb191",
    smoothstep(0.03, 0.2, u),
  );
}

function poster() {
  const { ctx: c, isPortrait: p, safe: s } = st;
  world(st, 2);
  const m = { x: p ? 519 : 1289, y: p ? 957 : 522, r: p ? 370 : 389, sun: [-0.68, 0.64, 0.67] };
  const e = {
    x: p ? 188 : 732,
    y: p ? 1652 : 1116,
    r: p ? 323 : 333,
    sun: [0.54, 0.67, 0.27],
    yaw: -3.52,
    tilt: 0.12,
  };
  halo(c, m);
  halo(c, e, true);
  globes(st, m, e);
  arrow(c, m.x, m.y, m.r + 44, 0.19, 2.33, gold, 13);
  lamp(c, m.x, m.y, 28, 1.37);
  const tx = p ? 509 : s.left + 8,
    ty = p ? 291 : 435;
  const opts = {
    align: p ? "center" : "left",
    role: "subject",
    maxWidth: p ? s.w - 40 : 760,
    shadowBlur: 23,
    shadowColor: "#020716",
  };
  st.drawText("Sao chỉ thấy", tx, ty, { ...opts, size: p ? 120 : 124 });
  st.drawText("một mặt?", tx, ty + (p ? 151 : 157), { ...opts, size: p ? 157 : 162, color: gold });
}
st.start((t) => {
  if (cover) return poster();
  const cue = plan.cues.findLast((k) => t >= k.start);
  const { shot, start, seconds } = cue;
  const u = clamp((t - start) / seconds);
  if (t < cuts.fixed.start) opening(t);
  else {
    world(st, t, 0, shot === "ground" ? smoothstep(0.55, 1, u) : shot === "home" ? 1 : 0);
    if (shot === "hidden" && t - start >= cue.splitAt)
      eyepiece(t, false, (t - start - cue.splitAt) / (seconds - cue.splitAt));
    else if (shot === "visible") eyepiece(t, true, u);
    else if (shot === "spin") spin(st, t, u, globes);
    else if (shot === "tides") tides(st, t, u, globes);
    else if (shot === "ground" || shot === "home") surface(st, t, globes);
    else experiment(st, t, shot, globes);
  }
  const c = st.ctx;
  const vignette = c.createRadialGradient(st.W / 2, st.H * 0.42, 352, st.W / 2, st.H / 2, 1160);
  vignette.addColorStop(0, "#01031300");
  vignette.addColorStop(1, "#000315a8");
  c.fillStyle = vignette;
  c.fillRect(0, 0, st.W, st.H);
  if (flags.get("nocap") !== "1") captions(st, cue, t);
});
