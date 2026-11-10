from __future__ import annotations

import io
import math
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from touchy_wake_policy import WakeGate, is_touchy_result
from touchy_wake import main, read_controls
from setup_touchy_wake import install_model


def result(text='touchy', confidence=.99):
    return {'text': text, 'result': [{'word': word, 'conf': confidence} for word in text.lower().split()]}


class PhraseTests(unittest.TestCase):
    def test_touchy(self): self.assertTrue(is_touchy_result(result()))
    def test_hey_touchy(self): self.assertTrue(is_touchy_result(result('hey touchy')))
    def test_case(self): self.assertTrue(is_touchy_result(result('Touchy')))
    def test_legacy_blinky_does_not_wake(self): self.assertFalse(is_touchy_result(result('hey blinky')))
    def test_similar_words(self):
        for phrase in ['touch', 'touching', 'touchier', 'touchiness', 'tachi']:
            with self.subTest(phrase=phrase): self.assertFalse(is_touchy_result(result(phrase)))
    def test_sentence_does_not_wake(self):
        for phrase in ['a touchy subject', 'do not touch it', 'open touchy please']:
            with self.subTest(phrase=phrase): self.assertFalse(is_touchy_result(result(phrase)))
    def test_unknown_word_does_not_wake(self): self.assertFalse(is_touchy_result(result('[unk] touchy')))
    def test_low_confidence(self): self.assertFalse(is_touchy_result(result(confidence=.79)))
    def test_missing_word_evidence(self): self.assertFalse(is_touchy_result({'text':'touchy'}))
    def test_bad_confidence(self):
        for confidence in [math.nan, math.inf, -1, 2, None, 'invalid']:
            with self.subTest(confidence=confidence): self.assertFalse(is_touchy_result(result(confidence=confidence)))
    def test_mismatched_words(self): self.assertFalse(is_touchy_result({'text':'touchy','result':[{'word':'touch','conf':1}]}))


class ControlTests(unittest.TestCase):
    def test_disabled_listener_never_opens_microphone(self):
        with patch.dict('os.environ', {'TOUCHY_WAKE_ENABLED': '0'}), patch('touchy_wake.listen') as listen:
            self.assertEqual(main([]), 0)
            listen.assert_not_called()
    def test_nonfinite_clock_is_rejected(self):
        gate=WakeGate()
        for now in [math.nan, math.inf, -math.inf]:
            self.assertFalse(gate.accept(result(), now, 0))
    def test_cooldown(self):
        gate=WakeGate(cooldown=2)
        self.assertTrue(gate.accept(result(), 10, 0))
        self.assertFalse(gate.accept(result(), 11, 0))
        self.assertTrue(gate.accept(result(), 12, 0))
    def test_paused(self):
        gate=WakeGate();gate.control('PAUSE')
        self.assertFalse(gate.accept(result(), 10, gate.snapshot()[1]))
    def test_resume_rejects_buffered_audio(self):
        gate=WakeGate();gate.control('PAUSE');gate.control('RESUME')
        self.assertFalse(gate.accept(result(), 10, 0))
        self.assertTrue(gate.accept(result(), 10, gate.snapshot()[1]))
    def test_stop(self):
        gate=WakeGate();gate.control('STOP')
        self.assertFalse(gate.accept(result(), 10, 0))
    def test_pipe_closure_stops_listener(self):
        gate=WakeGate();read_controls(gate, io.StringIO('PAUSE\nRESUME\n'))
        self.assertTrue(gate.stop.is_set())
    def test_invalid_configuration(self):
        with self.assertRaises(ValueError):WakeGate(confidence=2)
        with self.assertRaises(ValueError):WakeGate(cooldown=-1)
    def test_bad_model_archive_is_not_extracted(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder);archive=root/'bad.zip';archive.write_bytes(b'not the pinned voice model')
            with self.assertRaisesRegex(RuntimeError,'checksum'):
                install_model(root/'models',archive)
            self.assertFalse((root/'models/vosk-model-small-en-us-0.15').exists())


if __name__ == '__main__': unittest.main()
