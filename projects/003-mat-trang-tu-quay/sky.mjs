import { createRng, noise2D, TAU, smoothstep } from "/core/runtime/motion.js";

export function glow(c, x, y, radius, stops) {
  const light = c.createRadialGradient(x, y, 0, x, y, radius);
  for (const [t, color] of stops) light.addColorStop(t, color);
  c.fillStyle = light;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function plate(w, h) {
  const image = document.createElement("canvas");
  image.width = w;
  image.height = h;
  return image.getContext("2d");
}

function stars() {
  const size = 2260,
    c = plate(size, size);
  const rng = createRng("the quiet sky");
  c.fillStyle = "#030712";
  c.fillRect(0, 0, size, size);
  // Sweep of warm dust across a cold sky. Cache the seeded plate once.
  const dust = plate(754, 754),
    data = dust.createImageData(754, 754);
  for (let i = 0; i < 754 * 754; i++) {
    const x = (i % 754) / 754,
      y = Math.floor(i / 754) / 754;
    let sum = 0,
      scale = 5;
    for (let j = 0; j < 8; j++) {
      sum += noise2D(x * scale, y * scale, 17 + j) * 0.64 ** j;
      scale *= 2.09;
    }
    const d = y - 0.69 + 0.49 * x + sum * 0.042;
    const band = Math.exp(-36 * d * d);
    const light = (0.56 + 0.38 * sum) ** 2 * band;
    const core = Math.max(0, light * Math.exp(-0.6 * (x - 0.41) ** 2) * Math.exp(-170 * d * d));
    const blue = 0.48 + 0.49 * Math.cos((x + y) * 5.6) + 0.29 * sum;
    const rgb = [
      3 + 4 * blue + 11 * light + 50 * core,
      6 + 13 * blue + 19 * light + 29 * core,
      15 + 27 * blue + 21 * light + 10 * core,
    ];
    for (let k = 0; k < 3; k++) data.data[4 * i + k] = rgb[k] + rng() * 3;
    data.data[4 * i + 3] = 255;
  }
  dust.putImageData(data, 0, 0);
  c.drawImage(dust.canvas, 0, 0, size, size);
  for (let i = 0; i < 21900; i++) {
    const x = rng() * size,
      y = i < 13300 ? size * rng() : size * (0.69 - (x / size) * 0.49 + (rng() + rng() - 1) * 0.24);
    const power = rng() ** 12;
    const r = 0.22 + 1.47 * power;
    if (power > 0.8 && i % 4 === 0)
      glow(c, x, y, 8 * r, [
        [0, "#a6eaff8c"],
        [0.24, "#59abff35"],
        [1, "#3399ff00"],
      ]);
    c.globalAlpha = 0.13 + 0.32 * rng() + 0.47 * power;
    c.fillStyle = i % 6 ? "#cfebff" : "#ffe3bc";
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  return c.canvas;
}

function lake(w, h, p) {
  const c = plate(w + 260, h),
    rng = createRng("sunset");
  const top = h * (p ? 0.62 : 0.71);
  const middle = w * (p ? 0.48 : 0.58) + 130;
  const gradient = c.createLinearGradient(0, top * 0.17, 0, top);
  for (const [k, v] of [
    [0, "#05234800"],
    [0.36, "#17407460"],
    [0.69, "#526b9deb"],
    [0.88, "#f49880"],
    [1, "#ffd492"],
  ])
    gradient.addColorStop(k, v);
  c.fillStyle = gradient;
  c.fillRect(0, 0, w + 260, top);
  // Fine backlit cirrus above the ridgeline.
  for (let i = 0; i < 790; i++) {
    const x = rng() * (w + 260),
      y = top * (0.58 + 0.31 * rng()) + 44 * Math.sin(x * 0.004);
    c.fillStyle = i % 4 ? "#fab9a819" : "#3834541c";
    c.beginPath();
    c.ellipse(x, y, 8 + 90 * rng(), 0.4 + rng() * 3.8, -0.046, 0, TAU);
    c.fill();
  }
  const ridges = ["#a26e7b", "#6b5876", "#313d5d", "#132849", "#0a1934"];
  for (let j = 0; j < 5; j++) {
    c.beginPath();
    for (let x = 0; x <= w + 260; x++) {
      const d = (x - middle) / w;
      const profile =
        0.57 * noise2D(x / 296, j, 13) +
        0.26 * noise2D(x / 91, j, 14) +
        0.11 * noise2D(x / 25, j, 15) +
        0.044 * noise2D(x / 6, j, 16);
      let y = top - (4 - j) * 21 - Math.max(0, Math.abs(d) - 0.065) * (179 + 46 * j) + 78 * profile;
      if (j > 2) y -= rng() ** 5 * (j - 2) * 10;
      c.lineTo(x, y);
    }
    c.lineTo(w + 260, top + 1);
    c.lineTo(0, top + 1);
    c.fillStyle = ridges[j];
    c.fill();
  }
  const water = c.createLinearGradient(0, top, 0, h);
  water.addColorStop(0, "#995d69");
  water.addColorStop(0.17, "#354569");
  water.addColorStop(1, "#071324");
  c.fillStyle = water;
  c.fillRect(0, top, w + 260, h - top);
  for (let i = 0; i < 10300; i++) {
    const depth = rng() ** 1.4;
    const x = rng() * (w + 260);
    c.globalAlpha = (1 - depth) * rng() * 0.43;
    c.fillStyle =
      Math.abs(x - middle) < (70 + depth * 262) * rng() ? "#ffdda4" : i % 3 ? "#051832" : "#afa3ab";
    c.fillRect(x, top + depth * (h - top), 2 + (5 + depth * 50) * rng(), 0.8 + 2 * rng());
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 480; i++) {
    const x = rng() * (w + 260);
    const y = top - rng() ** 2 * 19;
    const r = rng() * 2;
    glow(c, x, y, 2 + r * 3, [
      [0, "#ffb357bb"],
      [1, "#ff8c4500"],
    ]);
    c.fillStyle = "#ffe8a3";
    c.fillRect(x, y, r + 0.7, r);
    c.fillStyle = "#fbc27968";
    c.fillRect(x, top + r * 4, r, 1 + r * 3);
  }
  // Dark conifers at different depths frame the lake.
  for (const side of [-1, 1])
    for (let i = 0; i < 350; i++) {
      const u = rng() ** 1.7;
      const x = 130 + w * (side > 0 ? 1.12 - u * 0.54 : -0.12 + u * 0.54);
      const base = top + (h - top) * (0.56 + u * 0.52);
      const height = (270 + 490 * rng()) * (1 - u) ** 1.7;
      c.fillStyle = i % 3 ? "#060f20" : "#081325";
      c.beginPath();
      c.moveTo(x, base - height);
      for (const sign of [1, -1]) {
        for (let k = 0; k < 50; k++) {
          const v = (sign > 0 ? k : 49 - k) / 49;
          c.lineTo(
            x + sign * height * v ** 0.8 * (0.046 + 0.078 * rng()),
            base - height * (1 - v) + v * 16 * rng(),
          );
        }
        c.lineTo(x + sign * height * 0.09, h);
        c.lineTo(x, h);
      }
      c.fill();
    }
  return c.canvas;
}

export function sky() {
  const field = stars();
  let mountains;
  return (st, t, opening = 0, tilt = 0) => {
    const { ctx: c, W, H, isPortrait: p } = st;
    const x = (W - field.width) / 2 - 104 * Math.sin(t * 0.057);
    const y = (H - field.height) * 0.46 + 79 * Math.sin(t * 0.073) + tilt * 55;
    c.drawImage(field, x, y);
    if (opening > 0) {
      if (!mountains || mountains.height !== H) mountains = lake(W, H, p);
      c.save();
      c.globalAlpha = opening;
      c.drawImage(mountains, -130 - 19 * t, 0);
      c.restore();
    }
  };
}

// A flock crossing the moon gives the opening a terrestrial scale.
export function birds(st, t, m) {
  const c = st.ctx;
  c.save();
  c.globalAlpha = 1 - smoothstep(2.47, 3.04, t);
  c.strokeStyle = "#081222";
  c.lineCap = "round";
  for (let i = 0; i < 8; i++) {
    const a = i % 2 ? 1 : -1,
      s = 0.67 + 0.41 * Math.cos(i * 1.37) ** 2;
    const x = m.x + m.r * (1.33 - t * 1.04) + 58 * i;
    const y = m.y + (t - 1.56) * 42 + 19 * i * a + Math.sin(4.1 * t + i) * 5;
    const f = Math.sin(11 * t + i * 1.75);
    c.lineWidth = 3 * s;
    c.beginPath();
    c.moveTo(x - 18 * s, y - 12 * f * s);
    c.quadraticCurveTo(x - 7 * s, y - 8 * s, x, y);
    c.quadraticCurveTo(x + 9 * s, y - 8 * s, x + 19 * s, y - 13 * f * s);
    c.stroke();
  }
  c.restore();
}
