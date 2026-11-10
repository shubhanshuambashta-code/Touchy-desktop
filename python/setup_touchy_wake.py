"""Download the pinned small offline wake-phrase model; no microphone access."""
from __future__ import annotations

import argparse
import hashlib
from pathlib import Path
import shutil
import tempfile
import urllib.request
import zipfile

MODEL_NAME = 'vosk-model-small-en-us-0.15'
MODEL_URL = f'https://alphacephei.com/vosk/models/{MODEL_NAME}.zip'
MODEL_SHA256 = '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498'
DEFAULT_DESTINATION = Path(__file__).resolve().parent / 'wake_models'


def install_model(destination: Path, archive: Path | None = None) -> Path:
    destination = destination.resolve()
    model = destination / MODEL_NAME
    if (model / 'am/final.mdl').is_file() and (model / 'graph/HCLr.fst').is_file():
        return model
    if model.exists():
        raise RuntimeError(f'An incomplete model exists at {model}; move it aside before retrying setup.')
    destination.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.touchy-wake-', dir=destination) as temp:
        staging = Path(temp)
        if archive is None:
            archive = staging / 'model.zip'
            print(f'Downloading the offline Touchy voice model from {MODEL_URL}')
            with urllib.request.urlopen(MODEL_URL, timeout=60) as response, archive.open('wb') as output:
                shutil.copyfileobj(response, output)
        with archive.open('rb') as stream:
            digest = hashlib.file_digest(stream, 'sha256').hexdigest()
        if digest != MODEL_SHA256:
            raise RuntimeError('Voice-model checksum mismatch; the model was not installed.')
        with zipfile.ZipFile(archive) as compressed:
            for entry in compressed.infolist():
                target = (staging / entry.filename).resolve()
                if not target.is_relative_to(staging.resolve()):
                    raise RuntimeError('Voice-model archive contains an invalid path.')
                if not entry.filename.startswith(MODEL_NAME + '/'):
                    raise RuntimeError('Unexpected content in the voice-model archive.')
            compressed.extractall(staging)
        (staging / MODEL_NAME).rename(model)
    return model


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive', type=Path, help='Use an already downloaded, checksum-verified archive')
    parser.add_argument('--destination', type=Path, default=DEFAULT_DESTINATION)
    args = parser.parse_args()
    print(f'Touchy offline voice model ready: {install_model(args.destination, args.archive)}')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
