import { amplifyAt, exitGlassAt, replyAt, shotsByName } from "./timeline.mjs";

// Stereo effects for the two dives, the race down the glass and the reply.
// Event times use the video clock. mix_master adds the lead-in after this pass.
export function atlantic({ duration }, offset) {
  const sr = 48000,
    frames = Math.round(sr * duration);
  const l = new Float32Array(frames),
    r = new Float32Array(frames);
  const { wifi, district, cutaway, fiber, loss, boost, atlas, receive } = shotsByName;
  const [cable, light, map, phone] = [cutaway.start, fiber.start, atlas.start, receive.start];
  const amp = loss.start + exitGlassAt * loss.seconds;
  const gainTime = boost.start + amplifyAt * boost.seconds;
  // Anchor the travelling sounds to the same fractions as the camera and the pulse.
  const streetTime = (fraction) => district.start + fraction * district.seconds;
  const flightTime = (fraction) => light + fraction * fiber.seconds;
  const liftStart = streetTime(0.1);
  const liftEnd = streetTime(0.356);
  const shoreTime = streetTime(0.84);
  const pulses = [flightTime(0.04), flightTime(0.34), flightTime(0.69)];
  const tau = Math.PI * 2;
  let seed = 13088;
  const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const pulse = (x, width) => Math.exp(-((x / width) ** 2));
  const window = (t, a, b, edge) => clamp((t - a) / edge) * clamp((b - t) / edge);
  function pan(i, v, x) {
    l[i] += v * Math.sqrt(1 - x);
    r[i] += v * Math.sqrt(x);
  }
  // Two decorrelated bands of water, a brief splash, and the sound of the
  // camera dropping below the surface. Leave the midrange open for speech.
  for (const channel of [l, r]) {
    let bass = 0,
      low = 0,
      mid = 0,
      hi = 0;
    for (let i = 0; i < frames; i++) {
      const t = i / sr,
        noise = rng() * 2 - 1;
      bass += 0.004 * (noise - bass);
      low += 0.029 * (noise - low);
      mid += 0.13 * (noise - mid);
      hi += 0.52 * (noise - hi);
      const dive = window(t, 1.03, wifi.start + 0.14, 0.39) + 0.75 * window(t, amp - 0.28, map + 0.18, 0.52);
      const swell = pulse(t - 1.36, 0.22) + 0.63 * pulse(t - map + 0.16, 0.45);
      const race = window(t, light - 0.37, amp + 0.09, 0.5) * (1 - 0.91 * clamp((t - loss.start) / 1.3));
      const passing = pulse(t - pulses[0], 0.22) + pulse(t - pulses[1], 0.22) + pulse(t - pulses[2], 0.25);
      const rush =
        pulse(t - cable, 0.21) + pulse(t - light, 0.2) + pulse(t - amp, 0.17) + pulse(t - phone + 0.17, 0.3);
      const lift = window(t, liftStart - 0.08, liftEnd + 0.12, 0.35);
      const coast = pulse(t - shoreTime, 0.42);
      channel[i] +=
        (low - bass) * (0.09 * lift + 0.08 * coast) + (mid - low) * (0.013 * lift + 0.024 * coast);
      channel[i] += (low - bass) * (0.114 * dive + 0.156 * swell + 0.07 * race + 0.074 * rush);
      channel[i] += (mid - low) * (0.047 * swell + 0.038 * rush + 0.015 * race + 0.029 * passing);
      channel[i] +=
        (hi - mid) * (0.047 * pulse(t - 1.29, 0.079) + 0.008 * passing + 0.013 * pulse(t - map, 0.14));
    }
  }
  function note(t, length, hz, gain, decay, x, bend = 0, travel = 0) {
    const start = Math.round(t * sr);
    for (let n = 0; n < length * sr && start + n < frames; n++) {
      const a = n / sr,
        u = a / length;
      const env = clamp(a * 390) * clamp((1 - u) * 10) * Math.exp(-a * decay);
      const phase = tau * hz * a * (1 + bend * u * 0.5);
      pan(start + n, gain * env * (Math.sin(phase) + 0.12 * Math.sin(2.01 * phase)), clamp(x + travel * u));
    }
  }
  for (const [start, count, level] of [
    [1.29, 35, 1],
    [amp - 0.12, 16, 0.72],
    [map - 0.48, 11, 0.6],
  ]) {
    for (let j = 0; j < count; j++) {
      const age = rng() ** 1.7;
      const hz = 255 + 1190 * rng() ** 1.65;
      note(
        start + age * 1.29,
        0.155,
        hz,
        level * (0.014 + 0.042 * rng()) * (1 - 0.63 * age),
        22 + hz * 0.016,
        rng(),
        0.68,
      );
    }
  }
  // A short, descending pitch and matching pan for each pulse passing the lens.
  for (const [i, t] of pulses.entries()) {
    const x = i % 2 ? 0.88 : 0.12;
    note(t - 0.2, 0.53, 411 + i * 42, 0.016, 3.1, x, -0.74, 1 - 2 * x);
    note(t - 0.2, 0.38, 822 + i * 84, 0.006, 4.2, x, -0.52, 1 - 2 * x);
  }
  note(1.3, 1.54, 93, 0.06, 2, 0.53, -0.49);
  // Street slab rising, then a rising pair of tones following the route to the sea.
  note(liftStart, liftEnd - liftStart, 68, 0.029, 1.3, 0.43, 0.53);
  note(streetTime(0.43), 0.64, 392, 0.021, 6.8, 0.23, 0.08, 0.38);
  note(streetTime(0.723), 0.63, 587.33, 0.021, 6.2, 0.58, 0.09, 0.32);
  note(amp + 0.38, 2.2, 66, 0.026, 0.82, 0.52, 0.16);
  // Repeat the note at the exit with a brighter harmonic and a rightward pan.
  note(boost.start + 0.08, 0.66, 330, 0.013, 3, 0.24, -0.16, 0.17);
  note(gainTime, 1.18, 330, 0.031, 3.6, 0.5, 0.5, 0.38);
  note(gainTime + 0.055, 0.94, 660, 0.017, 4.1, 0.52, 0.5, 0.36);
  note(map - 0.35, 0.92, 114, 0.048, 2.8, 0.42, 1.14);
  // A rising two-note alert resolves into three lower, softer bell tones.
  for (const [dt, hz, g] of [
    [0.23, 659, 0.052],
    [0.36, 988, 0.053],
    [replyAt + 0.12, 784, 0.077],
    [replyAt + 0.26, 1046.5, 0.066],
    [replyAt + 0.52, 523.25, 0.05],
  ]) {
    note(phone + dt, 1.38, hz, g, 4.1, 0.49);
    note(phone + dt, 1.07, hz * 1.501, g * 0.22, 6.2, 0.66);
  }
  note(phone + replyAt + 0.3, 1.72, 261.625, 0.046, 1.7, 0.46);
  note(phone + replyAt + 0.32, 1.72, 392, 0.028, 2, 0.54);
  const pcm = Buffer.alloc(frames * 4),
    skip = Math.round(sr * offset);
  const convert = (v) => Math.round(32767 * Math.tanh(v));
  for (let i = skip; i < frames; i++) {
    pcm.writeInt16LE(convert(l[i]), (i - skip) * 4);
    pcm.writeInt16LE(convert(r[i]), (i - skip) * 4 + 2);
  }
  return pcm;
}
