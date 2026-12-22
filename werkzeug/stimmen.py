"""Spricht Krakeels Sätze mit einer lokalen Stimme und macht einen Papagei daraus.

Die Stimmen sind Platzhalter. Gebraucht werden Piper, NumPy, SciPy und ffmpeg sowie das Modell
de_DE-thorsten-low (CC0): https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/low

    pip install piper-tts numpy scipy
    python werkzeug/stimmen.py de_DE-thorsten-low.onnx            # alle Sätze
    python werkzeug/stimmen.py de_DE-thorsten-low.onnx r5 r6      # nur einzelne

Piper spricht jedes Mal etwas anders. Darum liegen die fertigen Dateien im Repo.
"""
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

SZENEN = Path(__file__).resolve().parent.parent / 'szenen'
SAETZE = {
    'die-wende': {
        'k1': 'Alles an Bord? Proviant? Seile? Rum?',
        'k2': 'Moment mal. Da fehlt doch was.',
        'k3': 'Leer! Aber da steckt ein Zettel.',
        'k4': 'Für Eisenzahn. Sie segeln zum Orakel-Felsen.',
        'k5': 'Ein Verräter! Unter uns!',
        'k6': 'Keiner verlässt das Schiff. Ich behalte euch im Auge.',
    },
    'riff-uebergang': {
        'r1': 'Kurs Süd! Festhalten, ihr Landratten!',
        'r2': 'Riffe voraus! Da passt die Möwe nie durch.',
        'r3': 'Anker runter! Alle in die Boote!',
        'r4': 'Neigt eure Handys! Links! Rechts! Na also.',
        'r5': 'Rums! Das war mal ein Boot.',
        'r6': 'Autsch! Das gibt Splitter.',
        'r7': 'Da geht es durch! Möwe, hinterher!',
        'r8': 'Moment. Warum wird es so dunkel?',
    },
}
LANGSAM = {'k4', 'k6'}
RATE = 44100
PAPAGEI = f'asetrate=16000*1.42,aresample={RATE},atempo=0.75,vibrato=f=9:d=0.18,tremolo=f=34:d=0.35'
HOCHPASS = butter(2, 280, 'hp', fs=RATE, output='sos')


def ffmpeg(*args: str) -> None:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], check=True)


def lade(modell: str) -> PiperVoice:
    stimme = PiperVoice.load(modell)
    laute = stimme.phonemize
    # Das Modell kennt Umlaute nur in zusammengesetzter Form.
    stimme.phonemize = lambda text: [list(unicodedata.normalize('NFC', ''.join(s))) for s in laute(text)]
    return stimme


def sprich(stimme: PiperVoice, name: str, satz: str, ziel: Path) -> None:
    with tempfile.TemporaryDirectory() as ordner:
        roh, hoch, fertig = (str(Path(ordner) / f) for f in ('roh.wav', 'hoch.wav', 'fertig.wav'))
        with wave.open(roh, 'wb') as datei:
            stimme.synthesize_wav(satz, datei, syn_config=SynthesisConfig(length_scale=1.12 if name in LANGSAM else 1.0, noise_scale=.8, noise_w_scale=.9))
        ffmpeg('-i', roh, '-af', PAPAGEI, '-ac', '1', '-c:a', 'pcm_s16le', hoch)
        # Hochpass und Pegel hier statt in ffmpeg: Dessen highpass-Filter hat einen Satz in Rauschen verwandelt.
        x = sosfilt(HOCHPASS, wavfile.read(hoch)[1].astype(np.float64) / 32768)
        x /= np.sqrt((x[abs(x) > .02] ** 2).mean())
        x = np.tanh(x * .32) * .92
        rand = int(.01 * RATE)
        x[:rand] *= np.linspace(0, 1, rand)
        x[-rand:] *= np.linspace(1, 0, rand)
        wavfile.write(fertig, RATE, (x * 32767).astype(np.int16))
        ffmpeg('-i', fertig, '-ac', '1', '-b:a', '56k', str(ziel))


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    stimme, nur = lade(sys.argv[1]), set(sys.argv[2:])
    for szene, saetze in SAETZE.items():
        for name, satz in saetze.items():
            if nur and name not in nur:
                continue
            ziel = SZENEN / szene / 'stimmen' / f'{name}.mp3'
            ziel.parent.mkdir(parents=True, exist_ok=True)
            sprich(stimme, name, satz, ziel)
            print(ziel.relative_to(SZENEN.parent), satz)


if __name__ == '__main__':
    main()
