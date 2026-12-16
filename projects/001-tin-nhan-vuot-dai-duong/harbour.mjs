import { createRng, TAU } from "/core/runtime/motion.js";

// Three depth planes. Keep the skyline and its reflection in the same coordinate
// system so that the point of view can change without separating the two.
function skyline(canvas, london) {
  const rng = createRng(london ? 517 : 386);
  const width = 2688,
    horizon = 726,
    anchor = width / 2;
  const far = canvas(width, 1080, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    const stops = london
      ? ["#13192f", "#3d3d66", "#b06879", "#f69469", "#ffc287", "#463957", "#0c172b"]
      : ["#051431", "#112f55", "#275c85", "#5291ab", "#f1b67c", "#173d56", "#07182b"];
    stops.forEach((col, i) => sky.addColorStop(i / 6, col));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    const halo = c.createRadialGradient(anchor, 627, 12, anchor, 627, 563);
    halo.addColorStop(0, london ? "#ffe29dbc" : "#c1f1ff6e");
    halo.addColorStop(1, "#ffbc8b00");
    c.fillStyle = halo;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 650; i++) {
      const y = 254 + 411 * Math.sqrt(rng());
      c.fillStyle = i % 3 ? "#ffd4ac0a" : "#3b42590c";
      c.beginPath();
      c.ellipse(w * rng(), y, 15 + 150 * rng(), 1 + 7 * rng(), -0.035, 0, TAU);
      c.fill();
    }
    for (let layer = 0; layer < 3; layer++) {
      const colors = london ? ["#956075", "#5a445d", "#2b2a46"] : ["#436783", "#234868", "#102842"];
      for (let x = 0; x < w;) {
        const size = 24 + 49 * rng();
        const y = Math.round(horizon - 32 - (90 + 140 * rng()) * (london ? 0.51 : 1) * (1 - 0.27 * layer));
        c.fillStyle = colors[layer];
        c.fillRect(x, y, size, horizon - y);
        c.fillRect(x + size * 0.23, y - 10 * rng(), size * 0.63, 12);
        if (rng() > 0.37) c.fillRect(x + size / 2, y - 23, 1.8, 26);
        c.fillStyle = "#02081e35";
        c.fillRect(x, y, size * 0.27, horizon - y);
        for (let b = y + 6; b < horizon; b += 9) {
          for (let a = x + 5; a < x + size - 5; a += 8) {
            if (rng() > 0.36) continue;
            c.fillStyle = rng() > 0.56 ? "#ffd589ad" : "#ffebca4a";
            c.fillRect(a, b, 3 + rng() * 3, 3);
          }
        }
        x += size + (layer === 2 ? 0 : 8 * rng()) - 1;
      }
    }

    c.save();
    c.translate(anchor, horizon);
    const block = (y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(-w / 2, -y - h, w, h);
    };
    const tower = london ? "#3a273c" : "#0e2748";
    if (london) {
      // Westminster clock tower, seen across the water.
      block(0, 67, 258, tower);
      for (let i = -3; i <= 3; i++) {
        c.fillStyle = i > 0 ? "#faa9518f" : "#dd875061";
        c.fillRect(i * 9 - 2.5, -230, 4, 220);
      }
      for (const y of [115, 172, 225, 236, 307, 316, 352]) block(y, 79, 6, tower);
      block(241, 68, 65, tower);
      block(320, 49, 34, tower);
      for (let i = -2; i <= 2; i++) {
        c.fillStyle = "#ffa85b";
        c.fillRect(i * 9 - 2, -347, 4, 21);
      }
      for (const [x, y, radius] of [
        [0, 351, 32],
        [-34, 312, 7],
        [34, 312, 7],
      ]) {
        c.fillStyle = tower;
        c.beginPath();
        c.moveTo(x - radius, -y);
        c.lineTo(x, -y - radius * 3.2);
        c.lineTo(x + radius, -y);
        c.fill();
      }
      block(431, 2.6, 33, tower);
      c.translate(0, -273);
      c.shadowBlur = 17;
      c.shadowColor = "#ff9d26";
      c.fillStyle = "#fff1b8";
      c.beginPath();
      c.arc(0, 0, 26, 0, TAU);
      c.fill();
      c.shadowBlur = 0;
      c.fillStyle = tower;
      for (let j = 0; j < 12; j++) {
        c.rotate(TAU / 12);
        c.fillRect(-1, 20, 2, 4);
      }
      c.rotate(2.03);
      c.fillRect(-1.5, -13, 3, 16);
      c.rotate(2.37);
      c.fillRect(-1.3, -19, 2.6, 22);
    } else {
      // Recessed tiers, illuminated crown and antenna above Manhattan.
      for (const [y, w, h] of [
        [0, 105, 230],
        [222, 82, 69],
        [287, 64, 35],
        [322, 47, 42],
        [364, 26, 32],
      ]) {
        block(y, w, h, tower);
        for (let i = 5; i < w - 3; i += 7) {
          c.fillStyle = y > 280 ? "#ffcb89bb" : "#99dfff70";
          c.fillRect(i - w / 2, 3 - y - h, 3.5, h - 4);
        }
        for (let j = y; j < y + h; j += 9) block(j, w, y > 280 ? 1 : 4, tower);
        block(y + h - 4, w, 3, "#ffce84cd");
      }
      block(396, 12, 30, tower);
      block(426, 4, 45, tower);
      block(470, 5, 6, "#ff965b");
    }
    c.restore();
    c.fillStyle = "#071b2c";
    c.fillRect(0, horizon - 16, w, 16);
    // Uneven inverted scanlines break up the tower and window reflections.
    for (let y = 0; y < h - horizon; y += 2) {
      const offset = (rng() - 0.5) * (8 + y * 0.32);
      c.globalAlpha = 0.73 * Math.exp(-y / 177);
      c.drawImage(c.canvas, 0, horizon - 2 - y, w, 2, offset, horizon + y, w, 2);
    }
    c.globalAlpha = 1;
  });
  const bridge = canvas(width, 240, (c, w) => {
    c.fillStyle = london ? "#1b1a31" : "#0a172b";
    c.fillRect(0, 106, w, 16);
    for (let i = 0; i < w; i += 282) {
      c.beginPath();
      c.moveTo(i, 118);
      c.lineTo(i + 282, 118);
      c.lineTo(i + 282, 218);
      c.lineTo(i + 263, 218);
      c.bezierCurveTo(i + 248, 108, i + 34, 108, i + 19, 218);
      c.lineTo(i, 218);
      c.fill();
      c.fillRect(i - 20, 114, 40, 104);
    }
    for (let i = 0; i < w; i += 47) {
      c.fillRect(i, 80, 2.5, 30);
      c.shadowColor = "#ffbd56";
      c.shadowBlur = 10;
      c.fillStyle = "#ffe1a6";
      c.fillRect(i - 2, 78, 7, 5);
      c.fillRect(i + 24, 111, 3, 3);
      c.fillStyle = "#10172d";
      c.shadowBlur = 0;
    }
  });
  const flecks = Array.from({ length: 650 }, () => [width * rng(), rng(), TAU * rng()]);
  return (c, w, h, u, portrait) => {
    const scale = Math.max(w / 1920, h / 1440) * (1 + u * 0.06);
    const dx = w * (portrait ? (london ? 0.842 : 0.134) : 0.476) - scale * anchor;
    const water = h * (portrait ? 0.576 : 0.665);
    c.save();
    c.fillStyle = london ? "#13192f" : "#051431";
    c.fillRect(0, 0, w, water);
    c.fillStyle = london ? "#0c172b" : "#07182b";
    c.fillRect(0, water, w, h);
    c.translate(dx + (0.55 - u) * 37, water);
    c.scale(scale, scale);
    c.drawImage(far, 0, -horizon);
    // Fade the reflected sky into deep water, also on tall displays.
    const falloff = c.createLinearGradient(0, 155, 0, 354);
    falloff.addColorStop(0, "#07182b00");
    falloff.addColorStop(1, london ? "#0c172b" : "#07182b");
    c.fillStyle = falloff;
    c.fillRect(0, 155, width, 200);
    c.drawImage(bridge, (0.5 - u) * 82, -154);
    c.save();
    c.translate((0.5 - u) * 82, 216);
    c.scale(1, -0.7);
    c.globalAlpha = 0.24;
    c.drawImage(bridge, 0, 0);
    c.restore();
    c.globalCompositeOperation = "screen";
    for (const [x, y, phase] of flecks) {
      const a = Math.sin(phase + u * 8);
      c.globalAlpha = (0.22 + a * 0.15) * (1 - y);
      c.fillStyle = "#ffdfa2";
      c.fillRect(x + 9 * a, y * 354, 5 + 28 * y, 1.7 + 3 * y);
    }
    c.restore();
  };
}

export function makeHarbour(canvas) {
  const cities = new Map();
  return (st, arrival, u) => {
    if (!cities.has(arrival)) cities.set(arrival, skyline(canvas, arrival));
    cities.get(arrival)(st.ctx, st.W, st.H, u, st.isPortrait);
  };
}
