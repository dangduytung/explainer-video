"""Write scene subtitles, optionally synthesizing the dialogue with VieNeu."""
import json
from pathlib import Path
import sys

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "core" / "audio"))
from tts_align import write_srt
from vieneu_local import load_speaker


def main():
    folder = Path(sys.argv[1])
    job = json.load(sys.stdin)
    speaker = None if job.get("captionsOnly") else load_speaker()
    subtitles = []
    for i, cue in enumerate(job["cues"], 1):
        if cue.get("splitAt") is not None:
            subtitles.extend(cue["captions"])
        else:
            subtitles.append({**cue["subtitle"], "text": "\n".join(cue["lines"])})
        if speaker is None:
            continue
        np.random.seed(cue["seed"])
        samples = speaker.infer(
            cue.get("spoken", cue["text"]), voice=job["voice"], temperature=job["temperature"]
        )
        if not samples.size or not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.001:
            raise ValueError(f"Invalid audio for scene {i}")
        duration = len(samples) / speaker.sample_rate / cue["tempo"]
        available = cue["end"] - cue["start"] - cue.get("leadIn", 0)
        if duration > available:
            raise ValueError(
                f"Scene {i} needs {duration:.2f}s but has {available:.2f}s. "
                "Extend the scene or adjust its narration and pause."
            )
        speaker.save(samples, str(folder / f"{i}.wav"))
        print(f"Scene {i} of {len(job['cues'])} ready", flush=True)

    write_srt(subtitles, str(folder / "captions.srt"))


if __name__ == "__main__":
    main()
