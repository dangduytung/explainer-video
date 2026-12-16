// Build the scene-timed audio and subtitles used by the stock MP4 renderer.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pythonExecutable } from "../core/platform.mjs";
import { shore } from "./002-bien-va-mua/shore.mjs";

const projects = new Map([
  ["001", "001-tin-nhan-vuot-dai-duong"],
  ["002", "002-bien-va-mua"],
]);

const [id, preset = "hai-dang", ...extra] = process.argv.slice(2);
const project = projects.get(id);
const female = preset === "quynh-anh";
if (!project || extra.length || (preset !== "hai-dang" && !(id === "001" && female))) {
  console.error("Usage: node projects/audio.mjs 001 [hai-dang|quynh-anh]  or  node projects/audio.mjs 002");
  process.exit(1);
}

const root = fileURLToPath(new URL("../", import.meta.url));
const python = path.join(root, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
if (!fs.existsSync(python)) throw new Error("Set up VieNeu first. See docs/ARCHITECTURE.md.");

const { default: plan } = await import(`./${project}/timeline.mjs`);
const { mix, stage } = plan;
const { duration } = stage;
const voice = female ? "Quỳnh Anh" : stage.voice;
const cues = plan.cues.map((cue) => ({ ...cue, tempo: female ? cue.quynhAnhTempo : cue.tempo }));
const output = path.join(root, "out", project, preset);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "explainer-speech-"));
const clip = (name) => path.join(temp, name);

function ffmpeg(args, input) {
  execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { input, stdio: ["pipe", "ignore", "inherit"] });
}

try {
  execFileSync(python, ["-X", "utf8", path.join(root, "projects/narrate.py"), temp], {
    input: JSON.stringify({ cues, voice, temperature: mix.temperature }),
    stdio: ["pipe", "inherit", "inherit"],
  });

  // Pad each phrase to its own cut so that pauses never shift the next scene.
  const filters = cues.map(
    ({ start, end, tempo }, i) =>
      `[${i}:a]highpass=f=70,atempo=${tempo},apad,atrim=duration=${(end - start).toFixed(6)},asetpts=PTS-STARTPTS[a${i}]`,
  );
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

  if (mix.shore) {
    const ambience = clip("ambience.wav");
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
        `[0:a][1:a]amix=inputs=2:normalize=0,atrim=end=${duration - 0.74}`,
        ...stereo,
        ambience,
      ],
      shore(duration),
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
  for (const name of ["mix.wav", "captions.srt"]) fs.copyFileSync(clip(name), path.join(output, name));
  console.log(`Wrote ${duration}s of audio and subtitles to ${output}`);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
