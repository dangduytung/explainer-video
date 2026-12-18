// Build the scene-timed audio and subtitles used by the stock MP4 renderer.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pythonExecutable } from "../core/platform.mjs";
import { shore } from "./002-bien-va-mua/shore.mjs";
import { atlantic } from "./001-tin-nhan-vuot-dai-duong/atlantic.mjs";
import { studioTakes } from "./voice-studio.mjs";

const projects = new Map([
  ["001", "001-tin-nhan-vuot-dai-duong"],
  ["002", "002-bien-va-mua"],
  ["003", "003-mat-trang-tu-quay"],
]);

const [id, requested, ...extra] = process.argv.slice(2);
const project = projects.get(id);
const preset = requested ?? (id === "002" ? "hai-dang" : "voice-studio");
const studio = preset === "voice-studio";
const female = preset === "quynh-anh";
const supported = id === "003" ? studio : preset === "hai-dang" || (id === "001" && (female || studio));
if (!project || extra.length || !supported) {
  console.error(
    "Usage: node projects/audio.mjs 001 [voice-studio|hai-dang|quynh-anh] | 002 | 003 [voice-studio]",
  );
  process.exit(1);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const python = path.join(root, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
if (!studio && !fs.existsSync(python)) throw new Error("Set up VieNeu first. See docs/ARCHITECTURE.md.");

const { default: plan, edition } = await import(`./${project}/timeline.mjs`);
const { mix, stage } = plan;
const { duration } = stage;
const voice = female ? "Quỳnh Anh" : stage.voice;
const cues = plan.cues.map((cue) => ({ ...cue, tempo: (female ? cue.quynhAnhTempo : cue.tempo) ?? 1 }));
const output = path.join(root, "out", project, ...(edition ? ["facebook-youtube", edition] : []), preset);
const voiceOffset = studio ? 0.08 : 0.25;
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "explainer-speech-"));
const clip = (name) => path.join(temp, name);

function ffmpeg(args, input) {
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { input, stdio: ["pipe", "ignore", "inherit"] });
}

try {
  if (studio) {
    // A cut or a pause can move without having to record the voice again.
    const cache =
      id === "001" ? path.join(root, "out", project, "wifi", preset, "takes") : path.join(output, "takes");
    const takes = await studioTakes(cues, mix.studioSpeed, cache);
    for (const [i, take] of takes.entries()) {
      const available = cues[i].end - cues[i].start - voiceOffset - cues[i].leadIn;
      if (take.duration > available) {
        throw new Error(
          `Scene ${i + 1} needs ${take.duration.toFixed(2)}s of voice but has ${available.toFixed(2)}s. Extend its duration or adjust the pause.`,
        );
      }
      fs.copyFileSync(take.file, clip(`${i + 1}.wav`));
    }
  }
  execFileSync(
    studio ? pythonExecutable : python,
    ["-X", "utf8", path.join(root, "projects/narrate.py"), temp],
    {
      input: JSON.stringify({ cues, voice, temperature: mix.temperature, captionsOnly: studio }),
      stdio: ["pipe", "inherit", "inherit"],
    },
  );

  // Pad each phrase to its own cut so that pauses never shift the next scene.
  const filters = cues.map(({ start, end, tempo, leadIn }, i) => {
    const delay = leadIn ? `adelay=${Math.round(leadIn * 1000)}:all=1,` : "";
    const voiceFilter = studio ? "volume=-4dB" : "atempo=" + tempo;
    return `[${i}:a]highpass=f=70,${voiceFilter},${delay}apad,atrim=duration=${(end - start).toFixed(6)},asetpts=PTS-STARTPTS[a${i}]`;
  });
  const compressor = mix.compress
    ? ",acompressor=threshold=0.18:ratio=2:attack=10:release=100:makeup=1.12"
    : "";
  const inputs = cues.map((_, i) => `[a${i}]`).join("");
  filters.push(`${inputs}concat=n=${cues.length}:v=0:a=1${compressor}[vo]`);
  let speech = clip("voice.wav");
  const stereo = ["-ar", "48000", "-ac", "2"];
  ffmpeg([
    ...cues.flatMap((_, i) => ["-i", clip(`${i + 1}.wav`)]),
    "-filter_complex",
    filters.join(";"),
    "-map",
    "[vo]",
    ...stereo,
    speech,
  ]);

  // Keep the standalone narration on the same clock as the mastered video.
  if (studio) {
    ffmpeg([
      "-i",
      speech,
      "-af",
      `adelay=${Math.round(voiceOffset * 1000)}:all=1,atrim=duration=${duration}`,
      clip("narration.wav"),
    ]);
  }

  if (mix.shore || mix.atlantic || mix.score) {
    const soundtrack = mix.score ? (await import(`./${project}/score.mjs`)).score : atlantic;
    const ambience = clip("ambience.wav");
    const ambientEnd = duration - (mix.shore ? 0.74 : voiceOffset);
    ffmpeg(
      [
        "-i",
        speech,
        "-f",
        "s16le",
        ...stereo,
        "-i",
        "pipe:0",
        "-filter_complex",
        `[0:a][1:a]amix=inputs=2:normalize=0,atrim=end=${ambientEnd}`,
        ...stereo,
        ambience,
      ],
      mix.shore ? shore(duration) : soundtrack(stage, voiceOffset),
    );
    speech = ambience;
  }

  execFileSync(
    pythonExecutable,
    [
      path.join(root, "core/audio/mix_master.py"),
      "--duration",
      String(duration),
      "--bgm",
      stage.bgm,
      "--bgm-gain",
      String(mix.gain),
      "--voice",
      speech,
      "--voice-offset",
      String(voiceOffset),
      "--events-json",
      JSON.stringify(stage.events),
      "--out",
      clip("master.wav"),
    ],
    { stdio: "inherit" },
  );

  const fade = `afade=t=out:st=${duration - mix.fade}:d=${mix.fade}`;
  ffmpeg([
    "-i",
    clip("master.wav"),
    "-af",
    `apad,atrim=duration=${duration},${fade}`,
    ...stereo,
    clip("mix.wav"),
  ]);
  fs.mkdirSync(output, { recursive: true });
  const files = ["mix.wav", "captions.srt"];
  if (studio) files.push("narration.wav");
  for (const name of files) fs.copyFileSync(clip(name), path.join(output, name));
  console.log(`Wrote ${duration}s of audio and subtitles to ${output}`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
