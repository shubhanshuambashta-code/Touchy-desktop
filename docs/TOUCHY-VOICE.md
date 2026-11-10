# Use “Touchy” to wake the desktop app

The updated source recognizes **Touchy** and **Hey Touchy** using local Vosk speech recognition. The listener runs on Windows x64 or supported Linux installations while the desktop app is running. It opens and focuses the command bar, then sends the existing wake event to begin voice input.

Say **“Touchy”**, pause until the microphone starts, then speak your request. The wake phrase should be a separate short utterance; this implementation does not buffer a whole “Touchy, do this task” sentence into the command recorder.

The website remains a browser simulation. Opening the website does not start this desktop listener or activate the microphone.

## Set up the source edition

Complete the normal Windows or Linux setup first. The platform requirement files now include `vosk==0.3.45` and sounddevice. For an existing installation, use its virtual environment:

Windows, from the Touchy folder:

```powershell
.\.venv\Scripts\python.exe -m pip install vosk==0.3.45 sounddevice
.\.venv\Scripts\python.exe python/setup_touchy_wake.py
.\.venv\Scripts\python.exe python/touchy_wake.py --check
bun run dev:no-docker -- --no-mobile
```

Linux:

```sh
.venv/bin/python -m pip install vosk==0.3.45 sounddevice
.venv/bin/python python/setup_touchy_wake.py
.venv/bin/python python/touchy_wake.py --check
bun run dev:no-docker -- --no-mobile
```

The updated source archive already includes the English recognition model. Setup reuses it when present. If missing, `setup_touchy_wake.py` downloads the publisher’s roughly 40 MB model archive, verifies its SHA-256 checksum, and installs it under `python/wake_models/`. It does not open the microphone.

`--check` loads the actual recognition model and checks that “touchy” and “hey” are in its vocabulary. It also does not open the microphone. Normal listener startup uses the selected/default physical input device. Linux needs an appropriate PortAudio/audio installation; use your distribution’s packages when required.

## Configure voice input

Wake detection is local and needs no AI key. Once woken, the command bar uses the existing configured voice provider. Add the appropriate AssemblyAI or Sarvam credentials through the desktop app’s settings or private .env. The downstream speech/AI provider may process command audio or request data according to its configuration.

The app must be running, and the relevant microphone permissions must be enabled on your machine. Closing the command window hides it; Exit in the system tray stops the desktop process. This change does not add OS login/startup entries.

## Wake settings

Add these values to your private .env as needed, then restart the desktop app:

```dotenv
TOUCHY_WAKE_ENABLED=1
TOUCHY_WAKE_CONFIDENCE=0.80
TOUCHY_WAKE_COOLDOWN=2.0
# Optional microphone index or name:
# TOUCHY_WAKE_DEVICE=1
# Optional alternate Vosk model directory:
# TOUCHY_WAKE_MODEL=/absolute/path/to/vosk-model-small-en-us-0.15
```

Set `TOUCHY_WAKE_ENABLED=0` to disable wake listening. The keyboard and tray remain available. Recognition pauses while the app records, speaks, or runs a task; audio captured before a pause is not replayed as a new wake event after resuming. The child listener exits when the desktop closes its input pipe.

To inspect input-device names and indexes without starting capture:

```sh
python python/touchy_wake.py --list-devices
```

To run the listener manually for diagnosis:

```sh
python python/touchy_wake.py
```

Only complete “touchy” or “hey touchy” recognition results above the configured confidence are accepted. Similar words, arbitrary sentence fragments, and the old “Hey Blinky” phrase are not deliberately accepted. The full speech vocabulary is used to avoid forcing unrelated audio into a one-word grammar. Accuracy still depends on accent, distance, noise, and microphone setup.

## What was checked

- 20 policy/control tests cover phrase matching, confidence, cooldown, pause/resume, stale audio, stop/pipe closure, and archive verification.
- The real model loaded on Windows with Python 3.14 and contains the required words.
- Eleven local synthetic WAV checks accepted Touchy and Hey Touchy, including slower/faster Touchy speech, and rejected Hey Blinky, touch, touching, coffee, open my notes, do not touch it, and a touchy subject.
- The desktop frontend typecheck/build passed.

No microphone was opened during these checks. Native Tauri launch and real human-microphone testing on Windows/Linux remain unverified in this workspace, which lacks the Rust/Bun native toolchain. Treat the synthetic checks as integration evidence, not a guarantee for every voice or room.

## Sources

Implementation follows the publisher’s [microphone example](https://github.com/alphacep/vosk-api/blob/master/python/example/test_microphone.py), [Python API](https://github.com/alphacep/vosk-api/blob/master/python/vosk/__init__.py), [supported-platform documentation](https://alphacephei.com/vosk/install), and [model listing](https://alphacephei.com/vosk/models).
