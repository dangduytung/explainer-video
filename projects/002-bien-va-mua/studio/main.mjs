import { st, ctx as c, cues, sm, clamp, sin } from "./world.mjs";
import { sailing, fade } from "./sky.mjs";
import { landscape } from "./land.mjs";
import { amount, saltPans } from "./salt.mjs";
import { vapor, condensation, lonely } from "./air.mjs";
export function special(t, i, u) {
  if (i === 1) amount(t, u);
  if (i === 7 || i === 8) vapor(t, i, u);
  if (i >= 9 && i <= 11) condensation(t, i, u);
  if (i === 12) lonely(t, u);
  if (i >= 13) saltPans(t, i, u);
}

function drawText(t, i) {
  const { W, H, isPortrait: P, safe: s } = st;
  const cue = cues[i],
    a = t - cue.start;
  const title = cue.headline,
    two = title.length === 2;
  const center = P || i === 4;
  const light = i === 3 || i === 4 || i === 7 || i === 8 || i === 11 || i === 12 || i === 14;
  const x = center ? W * 0.5 : s.left + 22,
    y0 = P ? s.top + 98 : s.top + 65;
  fade(0, P ? 530 : 350, [
    [0, light ? "#031329b0" : "#02133050"],
    [0.5, light ? "#02163072" : "#04193010"],
    [1, "#02122700"],
  ]);
  for (let j = 0; j < title.length; j++) {
    const small = i === 1 && !j;
    const size = small
      ? P
        ? 50
        : 46
      : P
        ? i === 0
          ? j === 0
            ? 104
            : 91
          : i === 1
            ? 117
            : 94
        : i === 1
          ? 115
          : 92;
    const reveal = i === 1 && j ? sm(0.64, 1.04, a) : i === 0 ? 1 : sm(0, 0.23, a);
    let line = title[j];
    if (i === 1 && j) line = Math.round(35 * sm(0.66, 1.48, a)) + " gam muối";
    const yy = y0 + (P ? 121 : 111) * j + (!two && P ? 28 : 0) + 22 * (1 - reveal) + 3 * sin(a * 0.9);
    st.drawText(line, x, yy, {
      baseline: "middle",
      align: center ? "center" : "left",
      role: "headline",
      size,
      weight: small ? 500 : 700,
      letterSpacing: small ? 0 : -1.6,
      maxWidth: P ? s.w - 29 : center ? W * 0.83 : W * 0.492,
      color: (two && j) || [5, 8, 14].includes(i) ? "#ffde82" : "#fffdf4",
      alpha: reveal,
      shadowBlur: 18,
      shadowColor: "#03183175",
    });
  }
  const cap = cue.lines;
  fade(H - (P ? 655 : 300), H, [
    [0, "#00142400"],
    [0.39, "#001424ac"],
    [0.75, "#001324d9"],
    [1, "#001326ec"],
  ]);
  const alpha =
    sm(0.025, 0.15, a) * (1 - sm(cue.end - (i === 14 ? 0.72 : 0.1), cue.end - (i === 14 ? 0.38 : 0), t));
  const scale = P ? 50 : 45;
  const Y = s.bottom - (P ? 89 : 28);
  const lines = P ? cap : [cue.text];
  const fitted = P
    ? Math.min(
        scale,
        ...lines.map((v) => {
          c.font = "600 " + scale + "px " + st.fontFamily;
          return ((s.w - 46) * scale) / c.measureText(v).width;
        }),
      )
    : scale;
  lines.forEach((str, n) =>
    st.drawText(str, W * 0.49, Y - (lines.length - 1 - n) * 76 + 10 * (1 - alpha), {
      role: "caption",
      color: "#fff",
      weight: 600,
      size: fitted,
      baseline: "middle",
      align: "center",
      alpha,
      maxWidth: s.w - (P ? 45 : 30),
      shadowBlur: 9,
      shadowColor: "#04172fea",
      strokeColor: "#021532a1",
      strokeWidth: 3,
    }),
  );
}
const flashTimes = [1, 2, 6, 7, 9, 12, 13, 14].map((i) => cues[i].start);
st.start((t) => {
  const i = Math.max(
      0,
      cues.findLastIndex((c) => c.start <= t),
    ),
    s = cues[i],
    u = clamp((t - s.start) / (s.end - s.start));
  const { W, H } = st;
  c.save();
  if (i === 0 || i === 6) sailing(t, u, i === 6);
  else if (i >= 2 && i <= 5) landscape(t, i, u);
  else special(t, i, u);
  c.restore();
  drawText(t, i);

  for (const v of flashTimes)
    if (t >= v && t < v + 0.23) {
      c.fillStyle = "rgba(235,255,254," + 0.24 * (1 - sm(0, 0.23, t - v)) + ")";
      c.fillRect(0, 0, W, H);
    }
  if (t > st.meta.duration - 0.32) {
    c.fillStyle = "rgba(5,23,37," + sm(st.meta.duration - 0.32, st.meta.duration, t) + ")";
    c.fillRect(0, 0, W, H);
  }
});
