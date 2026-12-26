"""Records the texts of the guided tours (data/tours.json) for devices without a voice of their own for a language.

Catalan is spoken by the voice Ona of FestCat (Universitat Politecnica de Catalunya, LGPL 2.1) in Festival, the others by SVOX
Pico (Apache 2.0). On Ubuntu: apt install festival festvox-ca-ona-hts libttspico-utils ffmpeg. The voices are lowered a little,
as an old man tells it. Writes data/voice/<language>/<tour>-<stop>.mp3 and data/voice/times.json with the start of each sentence.
"""
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

DATA = Path(__file__).parent.parent / 'data'
PICO = {'en': 'en-GB', 'de': 'de-DE', 'es': 'es-ES'}
PAUSE, RATE, LOWER = 0.42, 22050, 0.8


def sentences(text):
    """The same split as in src/speaker.js."""
    out = []
    for part in re.split(r'\s+(?=[A-ZÀ-Þ¡¿\d])', text):
        if out and (not re.search(r'[.!?]$', out[-1]) or re.search(r'(^|\s)\d{1,2}\.$', out[-1])):
            out[-1] += ' ' + part
        else:
            out.append(part)
    return out


def speak(text, lang, path):
    raw = path.with_suffix('.raw.wav')
    if lang == 'ca':
        plain = re.sub(r'(\d)\.(\d{3})', r'\1\2', text)
        path.with_suffix('.txt').write_bytes(plain.encode('iso-8859-15', 'replace'))
        subprocess.run(['text2wave', '-eval', '(voice_upc_ca_ona_hts)', path.with_suffix('.txt'), '-o', raw], check=True)
    else:
        plain = re.sub(r'(\d)\.(\d{3})', r'\1\2', re.sub(r'(\d),(\d{3})', r'\1\2', text))
        subprocess.run(['pico2wave', '-l', PICO[lang], '-w', raw, plain], check=True)
    trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'{trim},rubberband=pitch={LOWER},loudnorm=I=-17,aresample={RATE}', '-ac', '1', path], check=True)
    with wave.open(str(path)) as w:
        return w.readframes(w.getnframes())


def main():
    data = json.loads((DATA / 'tours.json').read_text(encoding='utf8'))
    texts = {'hello': data['words']['hello']}
    texts['dimoni'] = json.loads((DATA / 'dimoni.json').read_text(encoding='utf8'))['tell']
    texts |= {f'{t["id"]}-{i}': s['text'] for t in data['tours'] for i, s in enumerate(t['stops'], 1)}
    times = {}
    if len(sys.argv) > 1:  # only the tours (or `hello`, `dimoni`) named on the command line
        texts = {k: v for k, v in texts.items() if k.rsplit('-', 1)[0] in sys.argv[1:]}
        times = json.loads((DATA / 'voice' / 'times.json').read_text(encoding='utf8'))
    with tempfile.TemporaryDirectory() as tmp:
        part = Path(tmp) / 'part.wav'
        for lang in data['languages']:
            (DATA / 'voice' / lang).mkdir(parents=True, exist_ok=True)
            for key, text in texts.items():
                sound, starts = b'', []
                for s in sentences(text[lang]):
                    starts.append(round(len(sound) / 2 / RATE, 2))
                    sound += speak(s, lang, part) + bytes(int(PAUSE * RATE) * 2)
                whole = Path(tmp) / 'whole.wav'
                with wave.open(str(whole), 'wb') as w:
                    w.setparams((1, 2, RATE, 0, 'NONE', ''))
                    w.writeframes(sound)
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', whole, '-b:a', '32k', DATA / 'voice' / lang / f'{key}.mp3'], check=True)
                times[f'{lang}/{key}'] = starts
                print(lang, key, len(starts), round(len(sound) / 2 / RATE, 1), 's')
    (DATA / 'voice' / 'times.json').write_text(json.dumps(times), encoding='utf8')


if __name__ == '__main__':
    main()
