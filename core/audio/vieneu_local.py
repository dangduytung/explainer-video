"""Vietnamese narration worker. Keep model dependencies in the project's .venv."""

import argparse
import os
from pathlib import Path
import sys
import wave


def load_speaker(download=False):
    cache = Path(__file__).resolve().parents[2] / ".venv" / "voice-cache"
    os.environ["HF_HOME"] = str(cache)
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    if not download:
        os.environ["HF_HUB_OFFLINE"] = "1"

    from vieneu import Vieneu
    return Vieneu(mode="v3turbo", backend="onnx", precision="int8")


def main():
    parser = argparse.ArgumentParser(description="Load VieNeu presets or read UTF-8 narration from stdin")
    parser.add_argument("--setup", action="store_true", help="Download model files and list voices")
    parser.add_argument("--voice", default="Hải Đăng")
    parser.add_argument("--out-wav")
    args = parser.parse_args()
    if not args.setup and not args.out_wav:
        parser.error("--out-wav is required for narration")

    speaker = load_speaker(download=args.setup)
    if args.setup:
        for label, voice_id in speaker.list_preset_voices():
            print(voice_id, label)
        return

    import numpy as np
    text = sys.stdin.read().strip()
    samples = speaker.infer(text, voice=args.voice)
    if not samples.size or not np.isfinite(samples).all() or np.max(np.abs(samples)) < 0.001:
        raise RuntimeError("VieNeu returned empty or invalid speech")
    pcm = (np.clip(samples, -1, 1) * 32767).astype("<i2")
    with wave.open(args.out_wav, "wb") as wav:
        wav.setparams((2, 2, speaker.sample_rate, 0, "NONE", "not compressed"))
        wav.writeframes(np.repeat(pcm, 2).tobytes())


if __name__ == "__main__":
    main()
