"""Regression checks for renamed app windows; no desktop or provider required."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from computer_use import vercel_engine


class TouchyIdentityTests(unittest.TestCase):
    def test_touchy_window_is_not_saved_as_an_automation_target(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with patch.object(vercel_engine, 'ROOT', root):
                vercel_engine.remember_window({'id': '1', 'app_name': 'TOUCHY.EXE'})
            self.assertFalse((root / 'data').exists())

    def test_original_window_remains_excluded(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            with patch.object(vercel_engine, 'ROOT', root):
                vercel_engine.remember_window({'id': '1', 'app_name': 'blinky.exe'})
            self.assertFalse((root / 'data').exists())

    def test_editor_window_remains_a_valid_target(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            editor = {'id': 'editor-1', 'app_name': 'code.exe', 'title': 'Project notes'}
            with patch.object(vercel_engine, 'ROOT', root):
                vercel_engine.remember_window(editor)
            saved = json.loads((root / 'data/agent-tools/last-desktop-target.json').read_text())
            self.assertEqual(saved, editor)


if __name__ == '__main__':
    unittest.main()
