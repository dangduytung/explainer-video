// Keep scene cuts, narration and subtitles on the same 30 fps frame boundaries.
export function timeline({ id, shots, events, bgm, mix, subtitleIn, lastSubtitleOut = 0.06 }) {
  const fps = 30;
  let frame = 0;
  const cues = shots.map((shot, i) => {
    const start = frame / fps;
    frame += Math.round(shot.seconds * fps);
    const end = frame / fps;
    const text = shot.lines.join(" ");
    const leadIn = shot.leadIn ?? 0;
    const subtitle = {
      start: start + leadIn + subtitleIn,
      end: end - (shot.subtitleOut ?? (i === shots.length - 1 ? lastSubtitleOut : 0.06)),
      text,
    };
    if (leadIn < 0 || !(start <= subtitle.start && subtitle.start < subtitle.end && subtitle.end <= end)) {
      throw new Error(`Check speech and caption timing for scene ${i + 1} (${shot.title}).`);
    }
    return { ...shot, leadIn, start, end, text, subtitle };
  });
  return {
    cues,
    mix,
    stage: {
      id,
      fps,
      duration: frame / fps,
      lang: "vi-local",
      voice: "Hải Đăng",
      bgm,
      chapters: cues.map(({ title, start, end }) => ({ title, start, end })),
      captions: cues.map((cue) => cue.subtitle),
      narration: cues.map((cue) => cue.spoken ?? cue.text).join(" "),
      events: events ?? cues.map(({ start, sfx, gain }) => ({ t: start + 0.07, sfx, gain })),
    },
  };
}
