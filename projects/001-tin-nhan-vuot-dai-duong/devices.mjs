import * as THREE from "three";
import { smoothstep, TAU, createRng } from "/core/runtime/motion.js";
import { replyAt } from "./timeline.mjs";

function roundRect(w, h, r) {
  const x = w / 2,
    y = h / 2;
  const path = new THREE.Shape();
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.quadraticCurveTo(x, -y, x, -y + r);
  path.lineTo(x, y - r);
  path.quadraticCurveTo(x, y, x - r, y);
  path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r);
  path.lineTo(-x, -y + r);
  path.quadraticCurveTo(-x, -y, -x + r, -y);
  return path;
}

// A little sunset over the sea. Only the wallpaper is static; the conversation
// and tap animation are composited on the glass at the requested frame time.
function wallpaper(c, w, h) {
  const random = createRng(891);
  const sky = c.createLinearGradient(0, 0, 0, h);
  ["#101a35", "#283568", "#b56885", "#ffad71", "#74476a", "#182746", "#0b152e"].forEach((s, i) =>
    sky.addColorStop(i / 6, s),
  );
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 100; i++) {
    c.fillStyle = "rgba(255,240,202," + (0.1 + random() * 0.45) + ")";
    c.fillRect(random() * w, random() * 520, 2, 2);
  }
  c.fillStyle = "#fff1bc";
  c.beginPath();
  c.arc(231, 699, 104, 0, TAU);
  c.fill();
  c.fillStyle = "#714b71";
  c.fillRect(0, 766, w, 5);
  for (let i = 0; i < 750; i++) {
    const k = random(),
      x = random() * w;
    c.fillStyle = Math.abs(x - 236) < 63 + k * 62 ? "#ffdd997a" : "#513f6c3a";
    c.fillRect(x, 771 + k * 380, 3 + random() * 50, 1 + random() * 4);
  }
  for (let j = 0; j < 4; j++) {
    c.fillStyle = ["#865576", "#633f66", "#382f59", "#172342"][j];
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 2) {
      const hill = 83 * Math.cos(x * 0.008 + j * 3) + 30 * Math.sin(x * 0.017 + j) + random() * 3;
      c.lineTo(x, 742 + j * 145 - hill - (j % 2 === 0 ? x : w - x) * 0.16);
    }
    c.lineTo(w, h);
    c.fill();
  }
}

function screenArt(c, paper, family, receiver, time, angle) {
  const w = 720;
  const rect = (x, y, a, b, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, a, b, r);
    c.fill();
  };
  const label = (s, x, y, size, color = "#fff", weight = 600) => {
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = weight + " " + size + "px " + family;
    c.fillText(s, x, y);
  };
  const line = (p, color, width) => {
    c.lineCap = "round";
    c.lineJoin = "round";
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  c.drawImage(paper, 0, 0);
  label(receiver ? "16:42" : "11:42", 111, 48, 26);
  for (let i = 0; i < 4; i++) rect(518 + i * 11, 55 - i * 6, 7, 6 + i * 6, 3, "white");
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(588, 62, 6 + 8 * i, -2.33, -0.81);
    c.strokeStyle = "white";
    c.lineWidth = 5;
    c.stroke();
  }
  rect(624, 37, 49, 23, 6, "#a8b5c4");
  rect(627, 40, 38, 17, 4, "white");
  rect(675, 43, 4, 11, 2, "white");
  line(
    [
      [64, 121],
      [43, 142],
      [64, 164],
    ],
    "#dbeaff",
    7,
  );
  rect(98, 96, 91, 91, 46, receiver ? "#398da7" : "#ff8f77");
  label(receiver ? "A" : "M", 144, 144, 48);
  label(receiver ? "An" : "Mẹ", 258, 141, 50);
  for (let i = 0; i < 3; i++) rect(w - 95 + i * 16, 137, 9, 9, 5, "white");
  rect(35, 213, 650, 2, 1, "#ffffff35");
  const arrival = smoothstep(receiver ? 0.07 : 0.18, receiver ? 0.38 : 0.48, time);
  const reply = receiver ? smoothstep(replyAt, replyAt + 0.3, time) : 0;
  function bubble(x, y, s, text, right) {
    if (s <= 0) return;
    c.save();
    c.globalAlpha = s;
    c.translate(x + (right ? 188 : -188), y + (1 - s) * 73);
    const size = 0.65 + 0.35 * s + 0.08 * Math.sin(s * Math.PI);
    c.scale(size, size);
    c.translate(right ? -188 : 188, 0);
    const wide = receiver && right;
    rect(
      wide ? -222 : -190,
      -76,
      wide ? 444 : 380,
      152,
      right ? [66, 66, 13, 66] : [66, 66, 66, 13],
      right ? "#0565d4" : "#fff9f1",
    );
    label(text, 0, 4, wide ? 87 : 82, right ? "#ffffff" : "#1a2741", 700);
    c.restore();
  }
  bubble(receiver ? 227 : 491, 470, arrival, "Mẹ ơi!", !receiver);
  if (receiver) {
    const typing = smoothstep(0.65, 0.94, time) * (1 - reply);
    c.save();
    c.globalAlpha = typing;
    rect(482, 837, 185, 84, 42, "#173866da");
    for (let i = 0; i < 3; i++) rect(517 + i * 45, 871 - 8 * Math.sin(time * 10 - i), 23, 23, 12, "white");
    c.restore();
    bubble(458, 889, reply, "Mẹ đây!", true);
    const reaction = smoothstep(replyAt + 0.83, replyAt + 1.22, time);
    if (reaction > 0) {
      c.save();
      const scale = reaction + 0.21 * Math.sin(reaction * Math.PI);
      c.translate(259, 981);
      c.scale(scale, scale);
      rect(-57, -48, 114, 96, 48, "#fff4f2");
      c.fillStyle = "#f53755";
      c.beginPath();
      c.moveTo(0, 28);
      c.bezierCurveTo(-71, -12, -21, -48, 0, -19);
      c.bezierCurveTo(21, -48, 71, -12, 0, 28);
      c.fill();
      c.restore();
    }
  }
  rect(39, 1223, 642, 125, 65, "#0b1938cc");
  line(
    [
      [92, 1286],
      [139, 1286],
    ],
    "white",
    6,
  );
  line(
    [
      [115, 1263],
      [115, 1309],
    ],
    "white",
    6,
  );
  if (!receiver && time < 0.18) label("Mẹ ơi!", 333, 1289, 56);
  else rect(200, 1282, 218, 7, 4, "#b8c5dd70");
  const press = !receiver ? Math.exp(-(((time - 0.14) * 24) ** 2)) : 0;
  rect(568 + press * 6, 1236 + press * 6, 99 - press * 12, 99 - press * 12, 52, "#ffb84b");
  line(
    [
      [617, 1312],
      [617, 1261],
    ],
    "#212239",
    8,
  );
  line(
    [
      [593, 1286],
      [617, 1261],
      [641, 1286],
    ],
    "#212239",
    8,
  );
  if (!receiver && time > 0.09 && time < 0.54) {
    const k = (time - 0.09) / 0.45;
    c.beginPath();
    c.arc(617, 1286, 48 + 124 * k, 0, TAU);
    c.strokeStyle = "rgba(255,219,142," + (1 - k) + ")";
    c.lineWidth = 9;
    c.stroke();
  }
  rect(230, 1415, 260, 10, 5, "#fff");
  const x = 643 + angle * 1740;
  const glare = c.createLinearGradient(x - 295, 0, x + 365, 318);
  glare.addColorStop(0, "#b3dfff00");
  glare.addColorStop(0.3, "#dbf4ff0d");
  glare.addColorStop(0.47, "#fffffe38");
  glare.addColorStop(0.475, "#c7e1ff04");
  glare.addColorStop(0.53, "#c7e1ff04");
  glare.addColorStop(0.54, "#fff3db1d");
  glare.addColorStop(1, "#ffffff00");
  c.fillStyle = glare;
  c.fillRect(0, 0, w, 1440);
}

export function makeDevices({
  scene,
  st,
  group,
  paint,
  ink,
  solid,
  box,
  bead,
  tube,
  glint,
  canvas,
  texture,
  V,
}) {
  const phone = group(scene),
    router = group(scene),
    radio = group(scene);
  const alloy = paint(0xb4c8db, 0.91, 0.16),
    glass = new THREE.MeshPhysicalMaterial({
      color: 0x081122,
      metalness: 0.51,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.075,
    });
  function shell(parent, w, h, z, r, bevel, mat) {
    const geom = new THREE.ExtrudeGeometry(roundRect(w, h, r), {
      depth: z,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 5,
      curveSegments: 12,
    });
    geom.translate(0, 0, -z / 2);
    return solid(parent, geom, mat);
  }
  shell(phone, 2.55, 5.04, 0.185, 0.365, 0.05, alloy);
  shell(phone, 2.606, 5.096, 0.035, 0.373, 0.015, paint(0xe5efff, 0.8, 0.1)).position.z = 0.111;
  shell(phone, 2.562, 5.052, 0.056, 0.36, 0.023, glass).position.z = 0.119;
  for (const side of [-1, 1]) {
    for (const y of [-1.8, 1.8]) box(phone, glass, 0.01, 0.043, 0.184, 1.324 * side, y, 0);
  }
  box(phone, ink(0x172536), 0.54, 0.021, 0.018, 0, 2.5, 0.166);
  for (const [x, y, l] of [
    [-1.325, 0.93, 0.29],
    [-1.325, 0.32, 0.64],
    [1.325, 0.43, 0.81],
  ]) {
    const key = shell(phone, 0.038, l, 0.066, 0.018, 0.016, alloy);
    key.position.set(x, y, 0.01);
  }
  const sky = canvas(720, 1440, wallpaper);
  const display = texture(720, 1440, () => {});
  display.anisotropy = 4;
  const pane = new THREE.ShapeGeometry(roundRect(2.455, 4.91, 0.31), 16);
  const pos = pane.getAttribute("position"),
    uv = pane.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 2.455, 0.5 + pos.getY(i) / 4.91);
  solid(phone, pane, ink(0xffffff, { map: display }), 0, 0, 0.172);
  shell(phone, 0.7, 0.159, 0.003, 0.079, 0.002, ink(0x050711)).position.set(0, 2.286, 0.175);
  bead(phone, ink(0x243251), 0.041, 0.24, 2.286, 0.179);
  bead(phone, ink(0x7fadc4), 0.009, 0.23, 2.296, 0.22);
  const white = paint(0xeef4f6, 0.19, 0.27);
  const base = group(router);
  base.rotation.x = -Math.PI / 2;
  shell(base, 3.18, 1.8, 0.36, 0.26, 0.09, white);
  shell(base, 3.35, 1.97, 0.063, 0.32, 0.016, glass).position.z = -0.062;
  for (const side of [-1, 1]) {
    const socket = group(router, side * 1.29, 0.05, -0.71);
    socket.rotation.z = side * -0.18;
    bead(socket, alloy, 0.122);
    shell(socket, 0.118, 1.68, 0.083, 0.054, 0.023, white).position.y = 0.91;
    for (let i = 0; i < 10; i++)
      box(router, glass, 0.036, 0.016, 0.65, side * (1.04 + 0.045 * i), 0.27, -0.14);
  }
  const led = ink(0x4be9c1);
  for (let j = 0; j < 5; j++) {
    const diode = bead(router, led, 0.031, -0.41 + j * 0.205, -0.06, 1.006);
    glint(diode, 0x71ffd7, 0.156);
  }
  const mark = ink(0x267096);
  bead(router, mark, 0.065, 0, 0.284, 0.29);
  for (let i = 0; i < 3; i++) {
    const arc = solid(
      router,
      new THREE.TorusGeometry(0.23 + 0.162 * i, 0.038, 8, 40, Math.PI * 0.56),
      mark,
      0,
      0.279,
      0.29,
    );
    arc.rotation.set(-Math.PI / 2, 0, 0.22 * Math.PI);
  }
  const run = new THREE.CatmullRomCurve3([
    V(1, 0, -0.1),
    V(2.4, 0, -0.35),
    V(3.8, -0.66, 0.13),
    V(8, -1.55, 0.36),
  ]);
  tube(router, paint(0xffb03b, 0.25, 0.35), run, 0.073);
  const signal = bead(router, ink(0xffefbc), 0.11);
  glint(signal, 0xffba4a, 0.94).material.depthTest = false;
  const waves = Array.from({ length: 4 }, (_, i) => {
    const mat = ink(0x84ecfc, { transparent: true, depthWrite: false });
    const arc = solid(radio, new THREE.TorusGeometry(0.55, 0.041, 8, 52, 1.85), mat);
    arc.rotation.z = -0.925;
    return arc;
  });
  function pose(shot, u, time) {
    const p = st.isPortrait,
      connected = shot === "wifi",
      receiver = shot === "receive";
    router.visible = radio.visible = connected;
    phone.visible = connected || receiver || shot === "send";
    if (!phone.visible) return;
    phone.scale.setScalar(connected ? (p ? 0.56 : 0.69) : 1);
    phone.position.set(0, 0, 0);
    const enter = smoothstep(0, 0.52, u);
    phone.rotation.set(0.04 + 0.09 * u, -0.42 + 0.23 * enter, -0.13 + 0.11 * u);
    if (receiver) phone.rotation.set(0.07 - 0.12 * u, -0.34 + 0.28 * u, 0.11 - 0.095 * u);
    if (connected) {
      phone.position.set(p ? -0.82 : -2.72, p ? 1.96 : 0.04, 0);
      phone.rotation.set(-0.15, 0.53 - 0.275 * u, 0.163);
      router.position.set(p ? 0.42 : 1.94, p ? -1.53 : -0.38, 0);
      router.rotation.set(0.4 + u * 0.12, -0.38 + 0.57 * u, 0.047);
      radio.position.copy(phone.position).lerp(router.position, 0.27);
      radio.position.z = 0.42;
      radio.rotation.z = p ? -1.22 : 0.06;
      waves.forEach((wave, i) => {
        const a = (u * 1.67 + i / 4) % 1;
        wave.scale.setScalar(0.65 + 0.89 * a);
        wave.position.x = a * (p ? 1.04 : 1.23) - 0.02;
        wave.material.opacity = Math.sin(Math.PI * a);
      });
      signal.position.copy(run.getPointAt(0.71 * smoothstep(0.48, 1.12, u)));
      signal.position.z += 0.06;
      signal.visible = u > 0.5;
    }
    screenArt(
      display.image.getContext("2d"),
      sky,
      st.fontFamily,
      receiver,
      connected ? 1 : time,
      phone.rotation.y,
    );
    display.needsUpdate = true;
  }
  return { pose, phone, router, signal };
}
