"""Speaks the lines of Krakeel with a local voice and makes a parrot of it. The shouts of the pirates (s1, s2, ...) stay a human voice.
Berta (b1, b2, ...) has another model, because she must be able to be angry.

The voices are placeholders. You need Piper, NumPy, SciPy and ffmpeg, and two models (both CC0) in the same folder:
de_DE-thorsten-low: https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/low
de_DE-thorsten_emotional-medium: https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten_emotional/medium

    pip install piper-tts numpy scipy
    python tools/voices.py de_DE-thorsten-low.onnx            # all lines
    python tools/voices.py de_DE-thorsten-low.onnx r5 r6      # only some lines

Piper speaks a little differently each time. Thus the finished files are in the repo.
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

ROOT = Path(__file__).resolve().parent.parent
LINES = {
    'scenes/the-turn/voices': {
        'k1': 'Alles an Bord? Proviant? Seile? Rum?',
        'k2': 'Moment mal. Da fehlt doch was.',
        'k3': 'Leer! Aber da steckt ein Zettel.',
        'k4': 'Für Eisenzahn. Sie segeln zum Orakel-Felsen.',
        'k5': 'Ein Verräter! Unter uns!',
        'k6': 'Keiner verlässt das Schiff. Ich behalte euch im Auge.',
    },
    'src/games/harbor/voices': {
        'b1': 'Noch eine Landratte? Mach die Tür zu, es zieht!',
        'b2': 'Na, wer bist du denn? Setz dich, aber fass nichts an!',
        'b3': 'Schon wieder einer! Hoffentlich kannst du bezahlen.',
        'b4': 'Rein mit dir! Aber Stiefel abputzen!',
        'b5': 'Wer Arbeit sucht: Da hängt der Zettel!',
        'b6': 'So, ihr Piratenpack! Könnt ihr nicht rausgehen mit eurem Krach?',
        'b7': 'Bezahlt hat hier auch noch keiner! Raus mit euch!',
        'h1': 'Na, ihr Landratten? Hat Berta euch rausgeworfen?',
        'h2': 'Ich bin Krakeel, der Papagei. Und ich kenne ein Geheimnis.',
        'h3': 'Das Gold der Roten Margarete! Ich weiß, wo es liegt.',
        'h4': 'Ihr braucht nur noch ein Schiff. Und ich habe zufällig eins!',
        'h5': 'Tada! Die Rostige Möwe! Das beste Schiff im ganzen Hafen!',
        'h6': 'Na gut. Sie ist ein Wrack.',
        'h7': 'Also, jeder schnappt sich eine Planke! Dann flicken wir sie.',
    },
    'src/games/shipyard/voices': {
        'w1': 'Malt eure Planke an! Aus der schönsten bauen wir den Rumpf.',
        'w2': 'Jetzt ein Segel! Passend zum Rumpf. Oder absichtlich nicht.',
        'w3': 'Eine Flagge! Alle anderen Piraten sollen zittern!',
        'w4': 'Und vorne dran eine Galionsfigur! So schön wie ich!',
        'w5': 'Pinsel weg! Wählt das beste Teil. Aber nicht euer eigenes!',
        'w6': 'Und? Welches nageln wir an?',
        'w7': 'Schön ist anders. Aber eins davon müssen wir nehmen.',
        'w8': 'Die Kerze ist fast aus! Beeilung!',
        'w9': 'Gleich viele Nägel! Dann entscheidet die Münze.',
        'w10': 'Gleich viele Nägel! Der Nagel vom Kapitän zählt doppelt.',
        'w11': 'Keiner malt? Dann mache ich das eben selbst!',
        'w12': 'Hält! Und die Dublonen hast du dir verdient.',
        'w13': 'Sitzt! Hier sind deine Dublonen.',
        'w14': 'Angenagelt! Dafür gibt es Dublonen.',
        'w15': 'Tada! Die Rostige Möwe! Jetzt ist sie wirklich ein Schiff!',
        'w16': 'Kapitän wird man nicht durch Malen. Kapitän ist, wer das Ruder hält.',
        'w17': 'Dann taufe ich sie eben selbst!',
        'w18': 'Alle an Bord! Und dann ab ins Wasser!',
    },
    'src/games/reef-slalom/voices': {
        'r1': 'Kurs Süd! Festhalten, ihr Landratten!',
        'r14': 'Der kürzeste Weg zum Schatz geht durch die Haizahn-Riffe.',
        'r2': 'Hier ist es viel zu eng! Da passt die Möwe nie durch.',
        'r3': 'Anker runter! Alle in die Boote!',
        'r9': 'Sucht uns einen Weg! Wer am weitesten kommt, kriegt Dublonen!',
        'r21': 'Und Anker hoch! Die Möwe folgt euch.',
        'r4': 'Neigt eure Handys! Links! Rechts! Vor! Zurück! Na also.',
        'r15': 'Die Strömung wird stärker! Da braut sich was zusammen.',
        'r20': 'Kracks! Eine Planke weg. Nach der dritten geht ihr baden!',
        'r5': 'Rums! Das war mal ein Boot.',
        'r6': 'Autsch! Das gibt Splitter.',
        'r19': 'Kopf hoch! Die Möwe holt dich wieder an Bord.',
        'r16': 'Huiuiui, das war knapp!',
        'r17': 'Da passte keine Feder mehr dazwischen!',
        'r18': 'Puh! Ich verliere noch meine Federn.',
        'r10': 'Nur noch einer! Zeig uns den Weg nach draußen!',
        'r22': 'Da vorne ist das offene Meer! Halt durch!',
        'r7': 'Der Weg ist frei! Und da kommt schon die Möwe!',
        'r11': 'Versprochen ist versprochen. Hier, deine Dublonen!',
        'r12': 'Oh nein. Kein Boot mehr übrig.',
        'r23': 'Dann muss die Möwe allein da durch. Haltet euch fest!',
        'r13': 'Puh! Geschafft. Aber nur gerade so.',
        'r8': 'Moment. Warum wird es so dunkel?',
        's1': 'Ahoi, Leute!',
        's2': 'Hilfe!',
        's3': 'Vorsicht!',
        's4': 'Noch mal gut gegangen!',
        's5': 'Glück gehabt!',
        's6': 'Oh nein, mein Boot!',
        's7': 'Verflixt!',
        's8': 'Ja! Geschafft!',
        's9': 'Hurra, wir sind durch!',
    },
}
SLOW = {'k4', 'k6', 'r12', 'h2', 'h6'}
ANGRY = {'b6', 'b7'}
BERTA = 'de_DE-thorsten_emotional-medium.onnx'
AMUSED, FURIOUS = 0, 1  # the moods of this model
RATE = 44100
PARROT = f'asetrate=16000*1.42,aresample={RATE},atempo=0.75,vibrato=f=9:d=0.18,tremolo=f=34:d=0.35'
HUMAN = f'aresample={RATE},silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse'
# A shorter throat makes a woman of the man. When the model is furious it already speaks high.
WOMAN = f'asetrate=22050*1.16,aresample={RATE},atempo=0.93'
CALM_WOMAN = f'{WOMAN},rubberband=pitch=1.2:formant=preserved'
HIGHPASS = butter(2, 280, 'hp', fs=RATE, output='sos')


def ffmpeg(*args: str) -> None:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], check=True)


def load(model: str) -> PiperVoice:
    voice = PiperVoice.load(model)
    phonemize = voice.phonemize
    # The model knows umlauts only in the composed form.
    voice.phonemize = lambda text: [list(unicodedata.normalize('NFC', ''.join(s))) for s in phonemize(text)]
    return voice


def speak(voice: PiperVoice, name: str, line: str, target: Path) -> None:
    with tempfile.TemporaryDirectory() as folder:
        raw, high, done = (str(Path(folder) / f) for f in ('raw.wav', 'high.wav', 'done.wav'))
        with wave.open(raw, 'wb') as file:
            mood = (FURIOUS if name in ANGRY else AMUSED) if name.startswith('b') else None
            voice.synthesize_wav(line.replace('’', "'"), file, syn_config=SynthesisConfig(speaker_id=mood, length_scale=1.45 if name.startswith('s') else 1.12 if name in SLOW else 1.0, noise_scale=.8, noise_w_scale=.9))
        effect = HUMAN if name.startswith('s') else PARROT if mood is None else WOMAN if name in ANGRY else CALM_WOMAN
        ffmpeg('-i', raw, '-af', effect, '-ac', '1', '-c:a', 'pcm_s16le', high)
        # High-pass and level are here, not in ffmpeg: Its highpass filter changed one line into noise.
        x = sosfilt(HIGHPASS, wavfile.read(high)[1].astype(np.float64) / 32768)
        x /= np.sqrt((x[abs(x) > .02] ** 2).mean())
        x = np.tanh(x * .32) * .92
        edge = int(.01 * RATE)
        x[:edge] *= np.linspace(0, 1, edge)
        x[-edge:] *= np.linspace(1, 0, edge)
        wavfile.write(done, RATE, (x * 32767).astype(np.int16))
        ffmpeg('-i', done, '-ac', '1', '-b:a', '56k', str(target))


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    voice, berta, only = load(sys.argv[1]), load(str(Path(sys.argv[1]).with_name(BERTA))), set(sys.argv[2:])
    for folder, lines in LINES.items():
        for name, line in lines.items():
            if only and name not in only:
                continue
            target = ROOT / folder / f'{name}.mp3'
            target.parent.mkdir(parents=True, exist_ok=True)
            speak(berta if name.startswith('b') else voice, name, line, target)
            print(target.relative_to(ROOT), line)


if __name__ == '__main__':
    main()
