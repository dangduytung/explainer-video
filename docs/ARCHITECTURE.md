# Technical Architecture (`ARCHITECTURE.md`)

`explainer-video` renders deterministic, broadcast-ready 1080p MP4 explainer videos and 60fps interactive web previews directly from pure code (`HTML5 + HiDPI Canvas + SVG + Three.js`), with **$0 image/video generation API costs**.

```text
Script / Topic / Audio
   │
   ├──► 1. Scene HTML (`window.seekTo(t)` via `ExplainerStage`)
   │       ├─ Dual-aspect layout (`16:9` 1920×1080 & `9:16` 1080×1920)
   │       ├─ Virtual camera (`pan`, `zoom`, `rotate`, `shake`)
   │       └─ Automatic screen-space text registry (`__EXPLAINER_READCHECK__`)
   │
   ├──► 2. Visual QA Gate (`core/render/readcheck.mjs`)
   │       ├─ Frame boundary check & pairwise text collision IoU
   │       └─ Pixel luminance & frame-to-frame motion delta verification
   │
   ├──► 3. Audio & Speech Pipeline (`core/audio/`)
   │       ├─ `tts_align.py`: Neural `edge-tts` + word boundaries (`.srt` + `captions.json`) + offline fallback
   │       ├─ `synth_audio.py`: 14 procedural Foley SFX + 6 ambient BGM beds (48kHz stereo NumPy/SciPy)
   │       └─ `mix_master.py`: Sidechain voice ducking (-9 dB) + FFmpeg EBU R128 (`-14 LUFS`)
   │
   └──► 4. Deterministic Frame Capture (`core/render/render-video.mjs`)
           └─ Headless Chrome (`playwright-core`) `seekTo(i / fps)` ──► FFmpeg H.264 MP4 + Animated WebP + Poster
```

---

## Deterministic Time Contract

Every explainer scene or style demo is a standard ES-module HTML document using `ExplainerStage`:

```js
import { ExplainerStage } from "/core/runtime/stage.js";

const stage = new ExplainerStage({
  id: "my-explainer",
  title: "How Vector Databases Work",
  duration: 15,
  fps: 30,
  bgm: "bento_warm",
  narration: "Optional narration script for automatic TTS and subtitle alignment.",
  chapters: [{ title: "01 · Embeddings", start: 0, end: 5 }],
  captions: [{ start: 0.2, end: 4.8, text: "Every sentence becomes a point in high-dimensional space." }],
  events: [{ t: 0.3, sfx: "whoosh" }, { t: 2.1, sfx: "pop" }],
});

stage.start((t, st) => {
  // Draw pure function of `t` (in seconds). Never use Math.random() or Date.now()!
});
```

### Why `render(t)` Beats Real-Time Screen Recording
Real-time screen recording drops frames whenever CPU/GPU load spikes and drifts out of sync with voiceovers. By stepping `window.seekTo(frame / fps)` deterministically in headless Chrome, even heavy 3D Three.js or 500-particle simulations render at a **rock-solid, tear-free 30fps or 60fps** regardless of machine load.

---

## Windows setup

Install Node.js 20 or newer, Chrome, Python 3 and FFmpeg with `ffprobe`. Run these commands in PowerShell from the repository root.

```powershell
npm.cmd ci
python -m pip install numpy scipy pillow edge-tts gTTS
npm.cmd run serve
```

Open [the local gallery](http://127.0.0.1:4173/docs/index.html). The renderer uses `python` on Windows and `python3` elsewhere. Set `PYTHON` to a specific interpreter path to override the default.

### Vietnamese text and narration

Set `lang` on `ExplainerStage` or use `--lang` with `core/audio/tts_align.py`. Vietnamese scenes load the bundled [Be Vietnam Pro](https://github.com/google/fonts/tree/main/ofl/bevietnampro) fonts before drawing. When adapting a template, remove hardcoded font overrides or set its Canvas text family to `stage.fontFamily`. Keep the OFL license with the fonts.

For local narration, use `lang: "vi-local"` with `voice: "Hải Đăng"` or `voice: "Quỳnh Anh"` and a Vietnamese `narration` string. The optional [VieNeu](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) worker runs in a separate Python environment. On a fresh checkout, use Python 3.12 for the following setup. The last command downloads the CPU model once and lists the available voices.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r core/audio/requirements-vieneu.txt
.\.venv\Scripts\python.exe -X utf8 core/audio/vieneu_local.py --setup
```

After setup, `vi-local` reads the model from `.venv/voice-cache` offline. Generated SRT timings are estimates. For scene-accurate captions, use the actual start and end times of the recorded clips.

```powershell
python core/audio/tts_align.py --lang vi-local --voice "Quỳnh Anh" --text "Tin nhắn vượt đại dương thế nào?" --out-wav out/voice.wav --out-srt out/voice.srt
```

The `vi` and `vi-female` presets use Microsoft Edge TTS with Nam Minh and Hoài My respectively. If Edge TTS fails on Windows, the offline timing track contains silence. Choose `vi-gtts` without `--voice` to send the narration to Google and get approximate phrase timings. Only this preset requires the optional `gTTS` package.

See [Vietnamese projects](../projects/README.md) for the two complete examples with per-scene narration and subtitles.

## Core CLI Commands

```bash
# 1. Start local live preview server (with interactive scrub bar & 16:9 <-> 9:16 switcher)
npm run serve

# 2. Run automated dual-aspect Readcheck QA on a style or custom HTML
node core/render/readcheck.mjs vox-halftone --aspect both

# 3. Build a complete voiced, Foley-scored, -14 LUFS MP4 + WebP preview in one command
node core/build-film.mjs vox-halftone --out out/vox-demo.mp4 --webp out/vox.webp --poster out/vox-poster.webp

# 4. Run the full repository test & QA suite
npm test
```
