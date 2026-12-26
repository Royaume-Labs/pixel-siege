"""
Writes the orchestral score of the game and renders it to looping MP3s.

    python3 scripts/compose-score.py

Needs fluidsynth, ffmpeg and the FluidR3 GM soundfont (MIT licence), all from
`apt-get install fluidsynth fluid-soundfont-gm ffmpeg`. The music is original.
Every file holds its loop plus half a second on each side: the game loops from
0.5 s to the end minus 0.5 s, which hides the padding of the MP3 encoder.
"""
import os
import struct
import subprocess
import tempfile

FONT = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
OUT = os.path.join(os.path.dirname(__file__), '..', 'public/assets/audio/score')
TICKS = 480
EDGE = 0.5

STRINGS, TREMOLO, TIMPANI, CHOIR = 48, 44, 47, 52
TROMBONE, HORN, BRASS, TAIKO, CELLO, BASS = 57, 60, 61, 116, 42, 43
DRUMS = -1

# Volume, stereo position and reverb of each part.
MIX = {
    STRINGS: (96, 44, 70), TREMOLO: (70, 80, 90), CELLO: (112, 72, 60),
    BASS: (110, 64, 50), HORN: (112, 50, 90), BRASS: (100, 76, 80),
    TROMBONE: (104, 70, 70), CHOIR: (92, 64, 110), TIMPANI: (112, 58, 80),
    TAIKO: (127, 64, 70), DRUMS: (100, 64, 70),
}


def varlen(value):
    data = [value & 0x7F]
    while value > 0x7F:
        value >>= 7
        data.insert(0, (value & 0x7F) | 0x80)
    return bytes(data)


class Score:
    def __init__(self, tempo, bars):
        self.tempo, self.bars = tempo, bars
        self.seconds = bars * 4 * 60 / tempo
        self.parts = {}

    def note(self, part, pitch, beat, length, velocity=96):
        self.parts.setdefault(part, []).append((pitch, beat, length, velocity))

    def midi(self, path, times=3):
        tracks = [b'\x00\xff\x51\x03' + struct.pack('>I', int(6e7 / self.tempo))[1:]]
        channel = 0
        for part, notes in self.parts.items():
            if part == DRUMS:
                here = 9
                head = b''
            else:
                here = channel
                channel += 2 if channel == 8 else 1
                head = bytes([0, 0xC0 | here, part])
            volume, pan, reverb = MIX[part]
            for control, value in ((7, volume), (10, pan), (91, reverb)):
                head += bytes([0, 0xB0 | here, control, value])
            events = []
            for cycle in range(times):
                offset = cycle * self.bars * 4
                for pitch, beat, length, velocity in notes:
                    start = round((offset + beat) * TICKS)
                    events.append((start, 1, pitch, velocity))
                    events.append((start + round(length * TICKS) - 4, 0, pitch, 0))
            data, last = head, 0
            for tick, on, pitch, velocity in sorted(events):
                data += varlen(tick - last) + bytes([(0x90 if on else 0x80) | here, pitch, velocity])
                last = tick
            tracks.append(data)
        with open(path, 'wb') as out:
            out.write(b'MThd' + struct.pack('>IHHH', 6, 1, len(tracks), TICKS))
            for data in tracks:
                data += b'\x00\xff\x2f\x00'
                out.write(b'MTrk' + struct.pack('>I', len(data)) + data)


def chord(score, part, root, intervals, beat, length, velocity):
    for interval in intervals:
        score.note(part, root + interval, beat, length, velocity)


MINOR, MAJOR = (0, 3, 7), (0, 4, 7)


def theme(score, part, line, at, velocity=104, shift=0):
    beat = at
    for pitch, length in line:
        if pitch:
            score.note(part, pitch + shift, beat, length, velocity)
        beat += length


def drums(score, bar, level, fill=False):
    """The war drums: a taiko gallop, timpani on the root, a snare march."""
    at = bar * 4
    hits = {0: 127, 0.75: 80, 1.5: 100, 2: 118, 2.75: 80, 3: 96, 3.5: 108}
    if level < 2:
        hits = {0: 110, 1.5: 70, 2: 96}
    for beat, velocity in hits.items():
        score.note(TAIKO, 50 if beat % 2 == 0 else 55, at + beat, 0.5, velocity)
        if level >= 2 and beat in (0, 2):
            score.note(DRUMS, 36, at + beat, 0.5, 115)
    if level >= 2:
        for step in range(16):
            if step % 4 == 2 or (fill and step >= 8):
                score.note(DRUMS, 38, at + step / 4, 0.2, 60 + step * 3)


def war(tempo, roots, kinds, melody, level, bars=16, ostinato=True):
    """One epic loop: a chord per bar, its ostinato, choir, brass and drums."""
    score = Score(tempo, bars)
    for bar in range(bars):
        root, kind, at = roots[bar % len(roots)], kinds[bar % len(roots)], bar * 4
        second = bar >= bars // 2
        score.note(BASS, root - 12, at, 4, 100)
        chord(score, CHOIR, root + 12, kind, at, 4, 96 if second else 72)
        chord(score, TREMOLO, root + 24, kind[1:], at, 4, 56)
        if level >= 2:
            chord(score, TROMBONE, root, (0, 7), at, 1.5, 100)
            chord(score, TROMBONE, root, (0, 7), at + 2.5, 0.5, 92)
        if ostinato:
            step = 0.25 if level >= 2 else 0.5
            shape = (0, 0, 7, 0, 12, 0, 7, 0) if level >= 2 else (0, 7, 12, 7)
            for index in range(int(4 / step)):
                pitch = root + shape[index % len(shape)]
                accent = 108 if index % 4 == 0 else 78
                score.note(CELLO, pitch, at + index * step, step * 0.8, accent)
                if second:
                    score.note(STRINGS, pitch + 12, at + index * step, step * 0.7, accent - 8)
        score.note(TIMPANI, root - 12, at, 1, 112)
        if bar % 4 == 3:
            for index in range(8):
                score.note(TIMPANI, root - 12, at + 3 + index / 8, 0.12, 60 + index * 8)
        drums(score, bar, level, fill=bar % 8 == 7)
    for bar in (0, bars // 2):
        score.note(DRUMS, 49, bar * 4, 4, 105)
    theme(score, HORN, melody, 0, 100)
    theme(score, HORN, melody, bars * 2, 110)
    theme(score, BRASS, melody, bars * 2, 100, 12)
    theme(score, STRINGS, melody, bars * 2, 92, 24)
    return score


# MIDI numbers: D3 = 50. Melodies are eight bars of (pitch, beats).
D, Bb, F, C, G, A, Eb, Ab = 50, 46, 53, 48, 43, 45, 51, 44

MENU = war(
    84, [D, Bb, F, C], [MINOR, MAJOR, MAJOR, MAJOR],
    [(62, 3), (65, 1), (70, 2), (69, 2), (72, 3), (69, 1), (67, 4),
     (69, 3), (74, 1), (74, 2), (77, 2), (81, 3), (77, 1), (76, 4)],
    level=1,
)
CALM = war(
    100, [D, D, Bb, C], [MINOR, MINOR, MAJOR, MAJOR],
    [(57, 2), (62, 2), (65, 3), (64, 1), (62, 2), (58, 2), (60, 4),
     (62, 2), (65, 2), (69, 3), (67, 1), (65, 2), (62, 2), (64, 4)],
    level=1,
)
COMBAT = war(
    140, [D, D, Bb, C, D, D, G, A], [MINOR, MINOR, MAJOR, MAJOR, MINOR, MINOR, MINOR, MAJOR],
    [(62, 1.5), (65, 0.5), (69, 2), (67, 1), (65, 1), (64, 1), (65, 1),
     (70, 3), (69, 1), (67, 2), (72, 2), (74, 1.5), (72, 0.5), (69, 2),
     (65, 1), (67, 1), (69, 2), (70, 2), (67, 2), (69, 3), (73, 1)],
    level=2,
)
BOSS = war(
    152, [C, C, Ab, G, C, Eb, Ab, G], [MINOR, MINOR, MAJOR, MAJOR, MINOR, MAJOR, MAJOR, MAJOR],
    [(60, 1), (60, 0.5), (63, 0.5), (67, 2), (68, 1), (67, 1), (63, 2),
     (68, 3), (72, 1), (71, 2), (67, 2), (72, 1.5), (74, 0.5), (75, 2),
     (75, 2), (79, 2), (80, 3), (79, 1), (74, 2), (71, 2)],
    level=2,
)


def render(name, score):
    with tempfile.TemporaryDirectory() as work:
        midi, wave = f'{work}/{name}.mid', f'{work}/{name}.wav'
        score.midi(midi)
        subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', '44100', '-F', wave, FONT, midi],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # The second pass carries the tail of the first: it loops without a seam.
        start, length = score.seconds - EDGE, score.seconds + 2 * EDGE
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.4f}', '-t', f'{length:.4f}', '-i', wave,
                        '-af', 'highpass=f=30,acompressor=threshold=0.18:ratio=3:attack=20:release=250,'
                        'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', '44100', '-b:a', '128k', f'{OUT}/{name}.mp3'], check=True)
    print(name, round(score.seconds, 1), 's')


if __name__ == '__main__':
    for name, score in (('menu', MENU), ('calm', CALM), ('combat', COMBAT), ('boss', BOSS)):
        render(name, score)
