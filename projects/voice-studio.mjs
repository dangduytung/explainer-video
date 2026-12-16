import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Only the audio command reads credentials. No profile IDs or keys in scene HTML.
export async function studioTakes(cues, speed, cache) {
  const { OMNIVOICE_URL: url, OMNIVOICE_API_KEY: key, OMNIVOICE_PROFILE_ID: profile } = process.env;
  if (!url || !key || !profile) {
    throw new Error("Set OMNIVOICE_URL, OMNIVOICE_API_KEY and OMNIVOICE_PROFILE_ID. See projects/README.md.");
  }
  fs.mkdirSync(cache, { recursive: true });
  const takes = [];
  for (const [i, cue] of cues.entries()) {
    const fields = {
      text: cue.spoken ?? cue.text,
      language: "Vietnamese",
      engine: "omnivoice",
      profile_id: profile,
      speed: String(speed),
    };
    const id = createHash("sha256")
      .update(JSON.stringify([url, fields]))
      .digest("hex");
    const file = path.join(cache, id + ".wav");
    let audio;
    if (fs.existsSync(file)) {
      audio = fs.readFileSync(file);
    } else {
      const body = new FormData();
      for (const [k, v] of Object.entries(fields)) body.set(k, v);
      const res = await fetch(url, {
        method: "POST",
        body,
        headers: { Authorization: "Bearer " + key },
        redirect: "error",
        signal: AbortSignal.timeout(180000),
      });
      if (!res.ok) throw new Error("Voice Studio HTTP " + res.status + " on scene " + (i + 1));
      audio = Buffer.from(await res.arrayBuffer());
    }
    // Decode and measure before caching. Never truncate the next word to fit a cut.
    const pcm = execFileSync(
      "ffmpeg",
      ["-v", "error", "-i", "pipe:0", "-ac", "1", "-ar", "24000", "-f", "s16le", "pipe:1"],
      { input: audio, maxBuffer: 8 * 1024 * 1024 },
    );
    if (!new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2).some((v) => Math.abs(v) > 32)) {
      throw new Error("Silent voice take on scene " + (i + 1));
    }
    if (!fs.existsSync(file)) fs.writeFileSync(file, audio);
    const duration = pcm.length / 48000;
    console.log("Scene " + (i + 1) + " • " + duration.toFixed(3) + " s");
    takes.push({ file, duration });
  }
  return takes;
}
