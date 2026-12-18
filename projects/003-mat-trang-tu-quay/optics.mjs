import { TAU, smoothstep } from "/core/runtime/motion.js";
import { glow } from "./sky.mjs";

export const gold = "#ffda76";
export const ice = "#89e8ff";
export const mint = "#78ffcf";

export function halo(c, b, earth = false) {
  const { x, y, r } = b;
  glow(
    c,
    x,
    y,
    1.69 * r,
    earth
      ? [
          [0, "#429effdd"],
          [0.587, "#358affba"],
          [0.61, "#1b79ed6d"],
          [0.68, "#2b85f827"],
          [1, "#1645c600"],
        ]
      : [
          [0, "#fff9cc60"],
          [0.57, "#b2caff39"],
          [0.65, "#b1ceff10"],
          [1, "#a8bcff00"],
        ],
  );
}

export function lamp(c, x, y, r, t, opacity = 1) {
  if (opacity <= 0) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha = opacity;
  const pulse = 0.9 + 0.12 * Math.sin(6.15 * t);
  glow(c, 0, 0, r * 5.2 * pulse, [
    [0, "#fffec9"],
    [0.13, "#ffca0dfb"],
    [0.31, "#ffa20081"],
    [0.64, "#ee700d27"],
    [1, "#ff932500"],
  ]);
  c.lineWidth = r * 0.175;
  c.strokeStyle = "#ffba1c";
  c.fillStyle = "#fffee5";
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.fill();
  c.stroke();
  c.scale(1, 0.058);
  glow(c, 0, 0, r * 6, [
    [0, "#fffde4fa"],
    [1, "#ffdc7500"],
  ]);
  c.restore();
  const a = (t * 0.91) % 1;
  c.save();
  c.strokeStyle = "#ffe88e";
  c.lineWidth = 2.6;
  c.globalAlpha = opacity * (1 - a) ** 1.5 * 0.97;
  c.beginPath();
  c.arc(x, y, r * (1.25 + 2.6 * a), 0, TAU);
  c.stroke();
  c.restore();
}

// angle is positive counterclockwise, in the frame looking down on the north pole.
export function arrow(c, x, y, r, start, sweep, color, line = 5) {
  if (sweep < 0.015) return;
  c.save();
  c.translate(x, y);
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = line;
  c.lineCap = "round";
  c.beginPath();
  c.arc(0, 0, r, -start, -start - sweep, true);
  c.stroke();
  c.rotate(-start - sweep);
  c.translate(r, 0);
  c.beginPath();
  c.moveTo(0, -2.28 * line);
  c.lineTo(-1.65 * line, 1.64 * line);
  c.lineTo(0, 0.91 * line);
  c.lineTo(1.65 * line, 1.64 * line);
  c.closePath();
  c.fill();
  c.restore();
}

export function beam(c, m, angle, length, t) {
  c.save();
  c.translate(m.x, m.y);
  c.rotate(-angle);
  c.translate(m.r, 0);
  const light = c.createLinearGradient(0, 0, length, 0);
  light.addColorStop(0, "#ffcc37c9");
  light.addColorStop(0.75, "#ffad3024");
  light.addColorStop(1, "#ffde5e00");
  c.fillStyle = light;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(length, -length * 0.24);
  c.lineTo(length, length * 0.24);
  c.fill();
  c.strokeStyle = "#ffdb77b3";
  c.lineWidth = 3;
  c.lineCap = "round";
  c.setLineDash([14, 12]);
  c.lineDashOffset = -34 * t;
  c.beginPath();
  c.moveTo(1, 0);
  c.lineTo(length * 0.93, 0);
  c.stroke();
  c.restore();
}

export function track(c, origin, radius, start, angle, color) {
  c.save();
  c.translate(origin.x, origin.y);
  c.beginPath();
  c.strokeStyle = "#9ecbfc6f";
  c.lineWidth = 2;
  c.arc(0, 0, radius, 0, TAU);
  c.stroke();
  for (let i = 0; i < 72; i++) {
    c.rotate(TAU / 72);
    const major = i % 18 === 0;
    c.fillStyle = major ? "#edfff9" : "#a5d5f56f";
    c.fillRect(radius - 1, -1.5, major ? 18 : 6, major ? 4 : 2);
  }
  if (angle > 0.001) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = 5.3;
    c.arc(0, 0, radius, -start, -start - angle, true);
    c.shadowBlur = 18;
    c.shadowColor = color;
    c.stroke();
  }
  c.restore();
}

export function scope(c, m, t, alpha) {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha = alpha;
  c.translate(m.x, m.y);
  c.strokeStyle = "#c8e6ff7d";
  c.lineWidth = 2.15;
  for (let i = 0; i < 4; i++) {
    c.rotate(TAU / 4);
    c.beginPath();
    c.arc(0, 0, m.r + 36, -0.44, 0.44);
    c.stroke();
    c.fillStyle = "#d6eeffae";
    c.fillRect(m.r + 19, -1.25, 38, 2.5);
    for (let j = -6; j <= 6; j++) {
      if (!j) continue;
      c.save();
      c.rotate(j * 0.062);
      c.fillRect(m.r + 38, -1, j % 3 ? 6 : 13, 2);
      c.restore();
    }
  }
  c.restore();
}

// Stagger the display of a short verb and its object. Leave the other three
// quadrants clear in landscape so the Moon can pass above and below Earth.
export function heading(st, a, b, color, alpha = 1) {
  const { isPortrait: p, safe: s } = st;
  const x = p ? st.W / 2 - 20 : s.left + 20;
  const y = p ? s.top + 76 : st.H * 0.382;
  const style = {
    alpha,
    align: p ? "center" : "left",
    maxWidth: p ? s.w - 70 : 592,
    shadowBlur: 15,
    shadowColor: "#03071a",
    role: "subject",
  };
  if (a)
    st.drawText(a, x, y + 15 * (1 - alpha), { ...style, weight: 500, size: p ? 44 : 47, color: "#e3ecff" });
  st.drawText(b, x, y + (p ? 100 : 115) + 23 * (1 - alpha), { ...style, size: p ? 95 : 104, color });
}

export function captions(st, cue, t) {
  const sub = cue.captions.find((part) => part.start <= t && t < part.end);
  const { ctx: c, W, H, isPortrait: p, safe: s } = st;
  const x = p ? W / 2 - 35 : W / 2,
    y = p ? Math.min(H * 0.747, s.bottom - 204) : s.bottom - 29;
  const gradient = c.createLinearGradient(0, y - (p ? 243 : 130), 0, H);
  gradient.addColorStop(0, "#02061500");
  gradient.addColorStop(p ? 0.29 : 0.56, "#0207158a");
  gradient.addColorStop(1, "#01061309");
  c.fillStyle = gradient;
  c.fillRect(0, 0, W, H);
  if (!sub) return;
  const text = sub.text.replaceAll("\n", " ");
  let lines = [text];
  const width = p ? Math.min(s.w - 64, 849) : s.w - 37;
  const size = p ? 55 : 49;
  if (p) {
    lines = cue.captions.length === 1 ? cue.lines : sub.text.split("\n");
    c.font = "700 " + size + "px " + st.fontFamily;
    if (lines.length === 1 && c.measureText(text).width > width * 1.08) {
      const words = text.split(" ");
      let split = 1;
      for (let i = 1; i < words.length; i++) {
        if (
          Math.abs(words.slice(0, i).join(" ").length - text.length / 2) <
          Math.abs(words.slice(0, split).join(" ").length - text.length / 2)
        )
          split = i;
      }
      lines = [words.slice(0, split).join(" "), words.slice(split).join(" ")];
    }
  }
  const alpha = smoothstep(sub.start, sub.start + 0.11, t) * (1 - smoothstep(sub.end - 0.092, sub.end, t));
  const face =
    lines.length > 1
      ? Math.min(size, ...lines.map((line) => (size * width) / c.measureText(line).width))
      : size;
  for (const [i, line] of lines.entries()) {
    st.drawText(line, x, y - (lines.length - i - 1) * 73 + 5 * (1 - alpha), {
      alpha,
      weight: 700,
      size: face,
      maxWidth: width,
      align: "center",
      strokeWidth: 4.6,
      strokeColor: "#050d1ecc",
      role: "caption",
      shadowBlur: 10,
      shadowColor: "#010617",
      color: i > 0 || sub === cue.captions[1] ? gold : "#fffefa",
    });
  }
}
