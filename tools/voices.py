"""Speaks the lines of all scenes with local voices, and turns each voice into its figure: a parrot, a trembling trader, a deep captain.
The words come from src/games/*/lines.ts. The first letter of a line tells who speaks it, see VOICES.

The voices are placeholders. You need Piper, NumPy, SciPy and ffmpeg, and two models (both CC0) in the same folder:
de_DE-thorsten-low: https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/low
de_DE-thorsten_emotional-medium: https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten_emotional/medium

    pip install piper-tts numpy scipy
    python tools/voices.py de_DE-thorsten-low.onnx            # all lines without a recording
    python tools/voices.py de_DE-thorsten-low.onnx r5 r6      # these lines again

Piper speaks a little differently each time. Thus the finished files are in the repo.
"""
import re
import subprocess
import sys
import tempfile
import unicodedata
import wave
from pathlib import Path

import numpy as np
from piper import PiperVoice, SynthesisConfig
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parent.parent
SOUNDS = dict(re.findall(r"'([^']+)': '([^']+)'", (ROOT / 'src/server/voice/sounds.ts').read_text(encoding='utf8')))
THE_TURN = {
    'k1': 'Alles an Bord? Proviant? Seile? Rum?',
    'k2': 'Moment mal. Da fehlt doch was.',
    'k3': 'Leer! Aber da steckt ein Zettel.',
    'k4': 'Für Eisenzahn. Sie segeln zum Orakel-Felsen.',
    'k5': 'Ein Verräter! Unter uns!',
    'k6': 'Keiner verlässt das Schiff. Ich behalte euch im Auge.',
}
SLOW = {'k4', 'k6', 'r12', 'h2', 'h6'}
FURIOUS_LINES = {'b6', 'b7'}
EMOTIONS = 'de_DE-thorsten_emotional-medium.onnx'
AMUSED, FURIOUS, DISGUSTED, DRUNK, NEUTRAL, SLEEPY, SURPRISED, WHISPER = range(8)  # the moods of this model
RATE = 44100
PARROT = f'asetrate=16000*1.42,aresample={RATE},atempo=0.75,vibrato=f=9:d=0.18,tremolo=f=34:d=0.35'
AUNT = f'asetrate=16000*1.62,aresample={RATE},atempo=0.68,vibrato=f=6.5:d=0.30,tremolo=f=27:d=0.45'
TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
HUMAN = f'aresample={RATE},{TRIM}'
# A shorter throat makes a woman of the man. When the model is furious it already speaks high.
WOMAN = f'asetrate=22050*1.16,aresample={RATE},atempo=0.93'
CALM_WOMAN = f'{WOMAN},rubberband=pitch=1.2:formant=preserved'
HALL = 'aecho=0.85:0.8:75|140|230:0.20|0.13|0.07'
CAVE = 'aecho=0.9:0.85:80|160:0.13|0.07'
# (mood or None for the model of Krakeel, effect, speed, lowest frequency)
VOICES = {
    'b': (AMUSED, CALM_WOMAN, 1.0, 280),
    's': (None, HUMAN, 1.45, 280),
    't': (SURPRISED, f'asetrate=22050*1.13,aresample={RATE},atempo=0.96,vibrato=f=7:d=0.42,tremolo=f=7:d=0.5,{TRIM}', 1.0, 260),
    'e': (DISGUSTED, f'asetrate=22050*0.80,aresample={RATE},atempo=1.12,tremolo=f=38:d=0.22,{TRIM}', 1.0, 90),
    'm': (NEUTRAL, f'asetrate=22050*0.93,aresample={RATE},atempo=1.06,equalizer=f=1500:t=q:w=1.2:g=7,{TRIM}', 1.0, 180),
    'a': (None, AUNT, 1.0, 300),
    'o': (AMUSED, f'asetrate=22050*0.84,aresample={RATE},atempo=1.02,{TRIM},{CAVE}', 1.0, 80),
    'g': (NEUTRAL, f'{CALM_WOMAN},{TRIM},{HALL}', 1.0, 240),
    'p': (DRUNK, f'asetrate=22050*0.90,aresample={RATE},atempo=1.10,{TRIM}', 1.0, 140),
}
HUSH = 'Pssst! '
KRAKEEL = (None, PARROT, 1.0, 280)


def ffmpeg(*args: str) -> None:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], check=True)


def load(model: str) -> PiperVoice:
    voice = PiperVoice.load(model)
    piper = voice.phonemize
    whole = lambda text: [unicodedata.normalize('NFC', ''.join(s)) for s in piper(text)]
    # espeak writes three signs that are not in the words that the models have learned from. With them "nicht" becomes "nit", and "Glück" becomes "Glick".
    # The models have learned the soft ch as two signs. The oldest model knows only the first one, and says it too weakly before a t.
    two_signs = '\u0327' in voice.config.phoneme_id_map
    soft_ch = lambda sounds: sounds.replace('ç', 'c\u0327') if two_signs else sounds.replace('çt', 'cct').replace('ç', 'c')
    learned = lambda sounds: soft_ch(sounds).replace('ʏ', 'y').replace('ʲ', '')

    def correct(text: str) -> list[list[str]]:
        """Finds the sound of each word from SOUNDS in the sentence, and puts the correct one there. In a sentence a word can lose its stress."""
        spoken = whole(text)
        for word in {w for w in re.findall(r'[^\W\d_]+', text) if w in SOUNDS}:
            wrong = ''.join('[ˈˌ]?' if c in 'ˈˌ' else re.escape(c) for c in ''.join(whole(word)))
            spoken = [re.sub(rf'(?<![^\s]){wrong}(?!\w)', SOUNDS[word], s) for s in spoken]
            if not any(SOUNDS[word] in s for s in spoken):
                print(f'The sound of "{word}" is not in: {text}', file=sys.stderr)
        return [list(learned(s)) for s in spoken]

    voice.phonemize = correct
    return voice


def all_lines() -> dict[Path, dict[str, str]]:
    """Folder of the recordings: name and words of each line. No comment of the game starts like a line."""
    found = {ROOT / 'scenes/the-turn/voices': THE_TURN}
    for file in sorted(ROOT.glob('src/games/*/lines.ts')):
        text = file.read_text(encoding='utf8')
        found[file.parent / 'voices'] = {name: line for name, line in re.findall(r"\b([a-z]\d+): '((?:[^'\\]|\\.)*)'", text)}
    return found


def voice_of(name: str) -> tuple:
    mood, effect, speed, lowest = VOICES.get(name[0], KRAKEEL)
    if name in FURIOUS_LINES:
        mood, effect = FURIOUS, WOMAN
    return mood, effect, speed * (1.12 if name in SLOW else 1.0), lowest


def hush() -> np.ndarray:
    """"Pssst!" without a vowel: a short p, a long hiss, a t. The models always put a vowel into it, and then it is another word."""
    noise = np.random.default_rng(7).normal(size=RATE)
    band = lambda low, high, seconds: sosfilt(butter(3, (low, high), 'bp', fs=RATE, output='sos'), noise)[2000:2000 + int(seconds * RATE)]
    fall = lambda x: x * np.exp(-np.linspace(0, 5, len(x)))
    level = lambda x, loud: x / np.sqrt((x ** 2).mean()) * loud
    p, s, t = fall(band(400, 2500, .02)), band(4800, 9500, .62), fall(band(3000, 9000, .06))
    s = s * np.interp(np.linspace(0, 1, len(s)), (0, .08, .35, .85, 1), (0, .7, 1, .8, 0))
    return np.concatenate([level(p, .5), level(s, .55), np.zeros(int(.045 * RATE)), level(t, .6), np.zeros(int(.3 * RATE))])


def speak(krakeel: PiperVoice, emotions: PiperVoice, name: str, line: str, target: Path) -> None:
    mood, effect, speed, lowest = voice_of(name)
    voice = krakeel if mood is None else emotions
    with tempfile.TemporaryDirectory() as folder:
        raw, high, done = (str(Path(folder) / f) for f in ('raw.wav', 'high.wav', 'done.wav'))
        with wave.open(raw, 'wb') as file:
            # With more noise the voice is more lively, but the sounds are less clear.
            voice.synthesize_wav(line.replace('’', "'").removeprefix(HUSH), file, syn_config=SynthesisConfig(speaker_id=mood, length_scale=speed, noise_scale=.5, noise_w_scale=.6))
        ffmpeg('-i', raw, '-af', effect, '-ac', '1', '-c:a', 'pcm_s16le', high)
        # High-pass and level are here, not in ffmpeg: Its highpass filter changed one line into noise.
        x = sosfilt(butter(2, lowest, 'hp', fs=RATE, output='sos'), wavfile.read(high)[1].astype(np.float64) / 32768)
        x /= np.sqrt((x[abs(x) > .02] ** 2).mean())
        if line.startswith(HUSH):
            x = np.concatenate([hush(), x])
        x = np.tanh(x * .32) * .92
        # The start is short: With a longer one a "p" at the start is gone.
        start, edge = int(.002 * RATE), int(.01 * RATE)
        x[:start] *= np.linspace(0, 1, start)
        x[-edge:] *= np.linspace(1, 0, edge)
        wavfile.write(done, RATE, (x * 32767).astype(np.int16))
        ffmpeg('-i', done, '-ac', '1', '-b:a', '56k', str(target))


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    krakeel, emotions, only = load(sys.argv[1]), load(str(Path(sys.argv[1]).with_name(EMOTIONS))), set(sys.argv[2:])
    for folder, lines in all_lines().items():
        for name, line in lines.items():
            target = folder / f'{name}.mp3'
            if name not in only if only else target.exists():
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            speak(krakeel, emotions, name, line, target)
            print(target.relative_to(ROOT), line)


if __name__ == '__main__':
    main()
