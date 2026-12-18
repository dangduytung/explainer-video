import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import util from "node:util";

// Keep the channel's voice separate from the defaults of the service owner.
// Only the audio command reads this file. Never load unrelated settings into process.env.
export function studioSettings(env = process.env, root = fileURLToPath(new URL("../", import.meta.url))) {
  const read = (file) => {
    if (!util.parseEnv)
      throw new Error("Update Node.js to a version with util.parseEnv for local voice settings.");
    return util.parseEnv(fs.readFileSync(file, "utf8"));
  };
  const localFile = path.join(root, ".env");
  const local = fs.existsSync(localFile) ? read(localFile) : {};
  const sharedFile = env.EXPLAINER_VOICE_ENV || local.EXPLAINER_VOICE_ENV;
  // Resolve URL and key as a pair so an override cannot send a shared key to another host.
  const useShared = sharedFile && !env.OMNIVOICE_URL && !env.OMNIVOICE_API_KEY;
  const service = useShared ? read(path.resolve(root, sharedFile)) : env;
  const { OMNIVOICE_URL: url, OMNIVOICE_API_KEY: key } = service;
  const profile =
    env.EXPLAINER_VOICE_PROFILE_ID || local.EXPLAINER_VOICE_PROFILE_ID || service.OMNIVOICE_PROFILE_ID;
  if (!url || !key || !profile) {
    throw new Error("Missing Voice Studio URL, key or profile. See projects/README.md.");
  }
  return { url, key, profile };
}

export async function studioTakes(cues, speed, cache) {
  const { url, key, profile } = studioSettings();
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
