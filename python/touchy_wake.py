"""Offline Touchy / Hey Touchy listener for Windows and Linux.

Only WAKE_WORD_DETECTED is written to stdout, preserving the Tauri IPC contract.
Audio is processed locally and is not persisted or sent to a service.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import queue
import sys
import threading
import time
import wave

from touchy_wake_policy import WakeGate

DEFAULT_MODEL = Path(__file__).resolve().parent / 'wake_models' / 'vosk-model-small-en-us-0.15'


def load_recognizer(model_path: Path, sample_rate: int):
    try:
        from vosk import KaldiRecognizer, Model, SetLogLevel
    except ImportError as error:
        raise RuntimeError('Install voice dependencies: python -m pip install vosk sounddevice') from error
    if not model_path.is_dir():
        raise RuntimeError(f'Wake model not found: {model_path}. Run python python/setup_touchy_wake.py')
    SetLogLevel(-1)
    model = Model(str(model_path))
    for word in ('touchy', 'hey'):
        if model.vosk_model_find_word(word) < 0:
            raise RuntimeError(f'The selected model does not contain the required word: {word}')
    # Keep the full vocabulary: a forced one-word grammar can misclassify
    # ordinary words such as 'touch' as the wake phrase.
    recognizer = KaldiRecognizer(model, sample_rate)
    recognizer.SetWords(True)
    return recognizer


def emit_result(recognizer, gate: WakeGate, generation: int, final: bool = False, now: float | None = None) -> bool:
    result = json.loads(recognizer.FinalResult() if final else recognizer.Result())
    if gate.accept(result, time.monotonic() if now is None else now, generation):
        print('WAKE_WORD_DETECTED', flush=True)
        print('[Touchy voice] Wake phrase detected. Opening voice input.', file=sys.stderr, flush=True)
        return True
    return False


def read_controls(gate: WakeGate, stream) -> None:
    try:
        for line in stream:
            gate.control(line)
    finally:
        # The desktop owns stdin. Exit when its pipe closes instead of leaving
        # an orphaned microphone listener after the desktop process exits.
        gate.stop.set()


def check_audio(path: Path, model_path: Path, gate: WakeGate) -> int:
    """Exercise the actual recognizer using a WAV file without opening a microphone."""
    with wave.open(str(path), 'rb') as audio:
        if audio.getnchannels() != 1 or audio.getsampwidth() != 2 or audio.getcomptype() != 'NONE':
            raise RuntimeError('Test audio must be uncompressed mono 16-bit PCM WAV.')
        recognizer = load_recognizer(model_path, audio.getframerate())
        detected = 0
        seconds = 0.0
        while data := audio.readframes(4000):
            seconds += len(data) / (2 * audio.getframerate())
            if recognizer.AcceptWaveform(data):
                detected += emit_result(recognizer, gate, 0, now=seconds)
        detected += emit_result(recognizer, gate, 0, final=True, now=seconds)
        print(f'[Touchy voice] Audio check complete: {detected} wake event(s).', file=sys.stderr)
    return 0


def listen(model_path: Path, gate: WakeGate, device: str | None = None) -> int:
    try:
        import sounddevice as sd
    except ImportError as error:
        raise RuntimeError('Install microphone support: python -m pip install sounddevice') from error
    device_value = int(device) if device and device.isdigit() else device
    info = sd.query_devices(device_value, 'input')
    if any(name in info['name'].lower() for name in ('stereo mix', 'loopback', 'what u hear')):
        raise RuntimeError('Select a physical microphone with TOUCHY_WAKE_DEVICE; loopback capture is not a voice input.')
    sample_rate = int(info['default_samplerate'])
    recognizer = load_recognizer(model_path, sample_rate)
    audio_queue: queue.Queue[tuple[bytes, int]] = queue.Queue(maxsize=8)
    threading.Thread(target=read_controls, args=(gate, sys.stdin), daemon=True).start()

    def callback(indata, frames, timing, status):
        paused, generation = gate.snapshot()
        if paused or gate.stop.is_set():
            return
        try:
            audio_queue.put_nowait((bytes(indata), generation))
        except queue.Full:
            # Discard an old frame rather than growing an unbounded queue.
            try:
                audio_queue.get_nowait()
            except queue.Empty:
                pass
            try:
                audio_queue.put_nowait((bytes(indata), generation))
            except queue.Full:
                pass

    stream_options = dict(device=device_value, samplerate=sample_rate, blocksize=int(sample_rate * .1),
                          channels=1, dtype='int16', callback=callback)
    if sys.platform.startswith('linux'):
        stream_options['latency'] = 'high'
    print(f'[Touchy voice] Local listener ready. Say "Touchy" or "Hey Touchy". Device: {info["name"]}',
          file=sys.stderr, flush=True)
    active_generation = gate.snapshot()[1]
    if gate.stop.is_set():
        return 0
    with sd.RawInputStream(**stream_options):
        while not gate.stop.is_set():
            paused, generation = gate.snapshot()
            if generation != active_generation:
                recognizer.Reset()
                active_generation = generation
            try:
                data, captured_generation = audio_queue.get(timeout=.1)
            except queue.Empty:
                continue
            if paused or captured_generation != generation:
                continue
            if recognizer.AcceptWaveform(data):
                if emit_result(recognizer, gate, captured_generation):
                    recognizer.Reset()
    print('[Touchy voice] Listener stopped.', file=sys.stderr, flush=True)
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description='Local Touchy wake-phrase listener')
    parser.add_argument('--model', type=Path, default=Path(os.getenv('TOUCHY_WAKE_MODEL', str(DEFAULT_MODEL))))
    parser.add_argument('--confidence', type=float, default=float(os.getenv('TOUCHY_WAKE_CONFIDENCE', '.80')))
    parser.add_argument('--cooldown', type=float, default=float(os.getenv('TOUCHY_WAKE_COOLDOWN', '2.0')))
    parser.add_argument('--device', default=os.getenv('TOUCHY_WAKE_DEVICE') or None)
    parser.add_argument('--check', action='store_true', help='Load model and validate vocabulary without microphone access')
    parser.add_argument('--audio', type=Path, help='Check a mono PCM WAV without microphone access')
    parser.add_argument('--list-devices', action='store_true')
    args = parser.parse_args(argv)
    try:
        gate = WakeGate(args.confidence, args.cooldown)
        if args.list_devices:
            import sounddevice as sd
            print(sd.query_devices())
            return 0
        if args.check:
            load_recognizer(args.model.resolve(), 16000)
            print('Touchy wake model is ready. Vocabulary: touchy, hey touchy. Microphone was not opened.')
            return 0
        if args.audio:
            return check_audio(args.audio, args.model.resolve(), gate)
        if os.getenv('TOUCHY_WAKE_ENABLED', '1').strip().lower() in {'0', 'false'}:
            print('[Touchy voice] Wake listening is disabled.', file=sys.stderr)
            return 0
        return listen(args.model.resolve(), gate, args.device)
    except KeyboardInterrupt:
        return 0
    except Exception as error:
        print(f'[Touchy voice] {error}', file=sys.stderr, flush=True)
        return 1


if __name__ == '__main__':
    raise SystemExit(main())
