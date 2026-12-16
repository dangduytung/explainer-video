"""Offline regression checks for routing and estimated subtitle cues."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from core.audio import tts_align


class VoiceTests(unittest.TestCase):
    def test_gtts_rejects_named_voice_before_contacting_any_provider(self):
        with TemporaryDirectory() as tmp, patch.object(tts_align, "synthesize_edge_tts") as edge:
            with self.assertRaisesRegex(ValueError, "vi-gtts"):
                tts_align.generate_voiceover(
                    "Thử giọng", str(Path(tmp) / "check.wav"), lang="vi-gtts", voice="Hải Đăng"
                )
            edge.assert_not_called()

    def test_sentence_boundaries_and_decimals(self):
        text = "Độ mặn là 3.5%. Bạn biết không? Thật thú vị!"
        cues = tts_align.estimate_cues(text, 6)
        self.assertEqual([c["text"] for c in cues], ["Độ mặn là 3.5%.", "Bạn biết không?", "Thật thú vị!"])
        for previous, current in zip(cues, cues[1:]):
            self.assertLessEqual(previous["end"], current["start"])

    def test_short_track_and_chinese_punctuation(self):
        cues = tts_align.estimate_cues("一。二？三！", 0.7)
        self.assertEqual([c["text"] for c in cues], ["一。", "二？", "三！"])
        self.assertTrue(all(0 <= c["start"] < c["end"] <= 0.7 for c in cues))
