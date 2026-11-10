"""Pure wake-phrase matching and pause/cooldown policy, independent of audio APIs."""
from __future__ import annotations

import math
import re
import threading
from typing import Any

WAKE_PHRASES = frozenset({'touchy', 'hey touchy'})


def is_touchy_result(result: dict[str, Any], minimum_confidence: float = 0.80) -> bool:
    text = re.sub(r'[^a-z\s]', ' ', str(result.get('text', '')).lower())
    text = ' '.join(text.split())
    if text not in WAKE_PHRASES:
        return False
    words = result.get('result')
    if not isinstance(words, list) or len(words) != len(text.split()):
        return False
    if [word.get('word') for word in words if isinstance(word, dict)] != text.split():
        return False
    try:
        confidence = [float(word['conf']) for word in words]
    except (KeyError, TypeError, ValueError):
        return False
    return all(math.isfinite(value) and minimum_confidence <= value <= 1 for value in confidence)


class WakeGate:
    def __init__(self, confidence: float = .80, cooldown: float = 2.0):
        if not 0 <= confidence <= 1 or not math.isfinite(confidence):
            raise ValueError('Confidence must be between 0 and 1.')
        if cooldown < 0 or not math.isfinite(cooldown):
            raise ValueError('Cooldown must be a finite non-negative number.')
        self.confidence = confidence
        self.cooldown = cooldown
        self._paused = False
        self._generation = 0
        self._last_wake = -math.inf
        self._lock = threading.Lock()
        self.stop = threading.Event()

    def snapshot(self) -> tuple[bool, int]:
        with self._lock:
            return self._paused, self._generation

    def control(self, command: str) -> None:
        command = command.strip().upper()
        with self._lock:
            if command == 'PAUSE':
                self._paused = True
                self._generation += 1
            elif command == 'RESUME':
                self._paused = False
                self._generation += 1
            elif command == 'STOP':
                self.stop.set()

    def accept(self, result: dict[str, Any], now: float, generation: int) -> bool:
        with self._lock:
            if not math.isfinite(now) or self.stop.is_set() or self._paused or generation != self._generation:
                return False
            if now - self._last_wake < self.cooldown:
                return False
            if not is_touchy_result(result, self.confidence):
                return False
            self._last_wake = now
            return True
