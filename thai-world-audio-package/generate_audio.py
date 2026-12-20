from __future__ import annotations

import hashlib
import re
from pathlib import Path

# This script lives in: Thai-Language-World/thai-world-audio-package/
PACKAGE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = PACKAGE_DIR.parent

# Read the prepared App.jsx from the audio package.
APP_FILE = PACKAGE_DIR / "src" / "App.jsx"

# IMPORTANT: save recordings into the REAL Vite project's public folder.
OUTPUT_DIR = PROJECT_DIR / "public" / "audio"

STRING_RE = re.compile(
    r"""(?P<quote>['"`])(?P<body>(?:\\.|(?! (?P=quote) )[\s\S])*)(?P=quote)""",
    re.VERBOSE,
)
THAI_RE = re.compile(r"[\u0E00-\u0E7F]")

MALE_PARTICLES = ("\u0e04\u0e23\u0e31\u0e1a",)
FEMALE_PARTICLES = ("\u0e04\u0e48\u0e30", "\u0e04\u0e30")


def js_unescape(value: str) -> str:
    return (
        value.replace(r"\n", "\n")
        .replace(r"\r", "\r")
        .replace(r"\t", "\t")
        .replace(r"\'", "'")
        .replace(r'\"', '"')
        .replace(r"\\", "\\")
    )


def choose_variant(value: str, gender: str) -> str:
    parts = [
        part.strip()
        for part in re.split(r"\s+/\s+", value.strip())
        if part.strip()
    ]
    if len(parts) != 2:
        return value.strip()

    male_version, female_version = parts

    # Handle data written as "ประโยคครับ / ค่ะ" or
    # "ประโยคครับ / ประโยคค่ะ".
    if female_version in FEMALE_PARTICLES:
        base = male_version
        for particle in MALE_PARTICLES:
            if base.endswith(particle):
                base = base[: -len(particle)]
                break
        return base + female_version if gender == "female" else male_version

    if any(male_version.endswith(p) for p in MALE_PARTICLES) and any(
        female_version.endswith(p) for p in FEMALE_PARTICLES
    ):
        return female_version if gender == "female" else male_version

    # For other explicit male/female pairs, preserve the supplied order.
    return female_version if gender == "female" else male_version


def collect_texts(source: str) -> set[str]:
    found: set[str] = set()

    for match in STRING_RE.finditer(source):
        body = js_unescape(match.group("body"))

        # Skip JavaScript template strings containing expressions.
        if "${" in body:
            continue

        # Data tables may contain multiple entries separated by newlines or pipes.
        pieces = re.split(r"[\n|]+", body)

        for piece in pieces:
            text = re.sub(r"\s+", " ", piece).strip()
            if not text or not THAI_RE.search(text):
                continue
            if re.search(r"[A-Za-z]", text):
                continue
            if len(text) > 240:
                continue
            found.add(text)

    return found


def main() -> int:
    if not APP_FILE.exists():
        print(f"Cannot find prepared app file: {APP_FILE}")
        return 1

    try:
        from pythaitts import TTS
    except ImportError:
        print("PyThaiTTS is not installed.")
        print("Install it with your Python 3.11 executable and: -m pip install pythaitts")
        return 1

    source = APP_FILE.read_text(encoding="utf-8")
    texts = collect_texts(source)

    if not texts:
        print("No Thai text was found in the prepared src/App.jsx.")
        return 1

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Project folder: {PROJECT_DIR}")
    print(f"Source file: {APP_FILE}")
    print(f"Audio output: {OUTPUT_DIR}")
    print(f"Found {len(texts)} Thai text items.")
    print("Loading the MakHam TTS model. The first run may download model files.")

    try:
        tts = TTS(pretrained="makham")
    except Exception as exc:
        print(f"Could not load MakHam TTS: {exc}")
        return 1

    failures: list[tuple[str, str, str]] = []
    total = len(texts) * 2
    completed = 0

    for gender, speaker in (
        ("female", "newvoice_female"),
        ("male", "newvoice_male"),
    ):
        for original in sorted(texts):
            phrase = choose_variant(original, gender)
            if not phrase:
                continue

            digest = hashlib.sha256(phrase.encode("utf-8")).hexdigest()
            destination = OUTPUT_DIR / f"{digest}-{gender}.wav"

            if not destination.exists():
                try:
                    tts.tts(
                        phrase,
                        speaker_idx=speaker,
                        filename=str(destination),
                    )
                except Exception as exc:
                    failures.append((gender, phrase, str(exc)))

            completed += 1
            if completed % 20 == 0 or completed == total:
                print(f"Processed {completed}/{total}")

    (OUTPUT_DIR / "AUDIO-LICENSE.txt").write_text(
        "Thai speech recordings generated locally with PyThaiTTS / MakHamTTS.\n"
        "Check the current PyThaiTTS and MakHamTTS license terms before "
        "redistributing recordings or using them commercially.\n"
        "PyThaiTTS: https://github.com/PyThaiNLP/PyThaiTTS\n"
        "MakHamTTS: https://huggingface.co/pythainlp/MakHamTTS\n",
        encoding="utf-8",
    )

    print(f"Finished. Audio files are in: {OUTPUT_DIR}")

    if failures:
        print(f"{len(failures)} recordings could not be generated:")
        for gender, phrase, error in failures[:20]:
            print(f"[{gender}] {phrase}: {error}")
        return 2

    print("Both female and male recordings were generated successfully.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
