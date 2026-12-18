import { cuts } from "./timeline.mjs";

// A small glass bell follows the beacon. The intervals between notes lengthen
// as the fast spin settles, then both registers arrive on the same downbeat.
export function score({ duration }, offset) {
  const hz = 48000;
  const n = Math.round(duration * hz);
  const samples = new Float32Array(n * 2);
  function ring(at, pitch, gain = 0.038, pan = 0.5, decay = 2.5, length = 2.7) {
    const left = Math.sqrt(1 - pan),
      right = Math.sqrt(pan);
    const start = Math.round((at - offset) * hz);
    for (let i = Math.max(0, -start); i < hz * length && start + i < n; i++) {
      const t = i / hz;
      const env = Math.min(1, t * 260, (length - t) * 8) * gain * Math.exp(-decay * t);
      const a = 2 * Math.PI * pitch * t;
      const sound =
        Math.sin(a) +
        0.28 * Math.sin(a * 2.004) * Math.exp(-4 * t) +
        0.13 * Math.sin(a * 3.012) * Math.exp(-7 * t) +
        0.27 * Math.sin(a * 0.501);
      samples[2 * (start + i)] += left * env * sound;
      samples[2 * (start + i) + 1] += right * env * sound;
    }
  }
  const phrase = (shot, notes) => {
    for (const [dt, ...args] of notes) ring(cuts[shot].start + dt, ...args);
  };
  phrase("sky", [
    [0.12, 196, 0.052, 0.43, 1.38],
    [0.53, 392],
    [1.95, 587.33],
    [2.23, 493.88, 0.025, 0.7],
  ]);
  phrase("lamp", [
    [1.42, 659.26, 0.052, 0.55],
    [1.64, 987.77, 0.041, 0.61],
  ]);
  phrase("fixed", [
    [0.05, 110, 0.053, 0.5, 1.28],
    [1.26, 493.88, 0.04, 0.79],
    [2.72, 392, 0.032],
    [3.71, 329.63, 0.032, 0.26],
  ]);
  phrase("hidden", [
    [0.54, 246.94, 0.04, 0.25],
    [1.41, 130.81, 0.058, 0.5, 1.11],
  ]);
  phrase("rewind", [
    [0.42, 261.63, 0.028, 0.17],
    [0.73, 392],
    [0.96, 493.88, 0.034, 0.74],
    [1.23, 659.26, 0.044, 0.8],
  ]);
  phrase("turn", [
    [0, 196, 0.046, 0.78],
    [1.76, 392],
    [2.58, 493.88, 0.036, 0.38],
    [3.53, 587.33, 0.04, 0.28],
  ]);
  phrase("visible", [
    [0.02, 659.26, 0.051, 0.5],
    [0.23, 987.77, 0.038, 0.56],
  ]);
  for (const shot of ["orbit", "spin"]) {
    const { seconds } = cuts[shot];
    [261.63, 392, 493.88, 587.33, 784].forEach((f, i) =>
      ring(
        cuts[shot].start + 0.14 + ((seconds - 0.59) * i) / 4,
        f,
        0.03,
        0.5 + 0.34 * Math.cos((i * Math.PI) / 2),
      ),
    );
  }
  [0.01, 0.21, 0.44, 0.7, 1.01, 1.4, 1.87, 2.52, 3.34].forEach((dt, i) =>
    ring(cuts.tides.start + dt, i % 2 ? 392 : 523.25, 0.021, 0.62, 6),
  );
  phrase("tides", [
    [3.34, 130.81, 0.05, 0.5, 1.03],
    [3.34, 261.63],
    [4.06, 392, 0.03, 0.31],
  ]);
  phrase("ground", [
    [0.05, 110, 0.05, 0.49, 1.2],
    [0.54, 329.63, 0.033, 0.68],
    [1.81, 659.26],
    [2.02, 987.77, 0.03],
  ]);
  phrase("home", [
    [-0.13, 196, 0.057, 0.5, 0.68, 5],
    [0.15, 293.66, 0.04, 0.72, 0.8, 4],
    [0.47, 392, 0.038, 0.31, 0.84, 4],
    [2.08, 493.88, 0.03],
    [3.74, 329.63, 0.033, 0.29, 1.5],
    [4.34, 659.26, 0.04],
    [4.56, 987.77, 0.034, 0.68],
    [4.6, 164.81, 0.053, 0.5, 0.98],
  ]);
  const pcm = Buffer.alloc(n * 4);
  for (let i = 0; i < samples.length; i++) pcm.writeInt16LE(Math.round(32767 * Math.tanh(samples[i])), i * 2);
  return pcm;
}
