"""
Writes the rock score of the game and renders it to looping MP3s.

    python3 tools/audio/compose-score.py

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
OUT = os.path.join(os.path.dirname(__file__), '../..', 'public/assets/audio/score')
TICKS = 480
EDGE = 0.5

STRINGS, TREMOLO, TIMPANI, CHOIR = 48, 44, 47, 52
TROMBONE, HORN, BRASS, TAIKO, CELLO, BASS = 57, 60, 61, 116, 42, 43
TUBA = 58
# Both guitars are the clean electric one, apart until they are amplified.
LEAD, RHYTHM, PICKED = 27, 28, 34
LEAD_PART, RHYTHM_PART = LEAD, RHYTHM
DRUMS = -1

# Volume, stereo position and reverb of each part.
MIX = {
    STRINGS: (96, 44, 70), TREMOLO: (70, 80, 90), CELLO: (112, 72, 60),
    BASS: (110, 64, 50), HORN: (112, 50, 90), BRASS: (100, 76, 80),
    TROMBONE: (104, 70, 70), CHOIR: (92, 64, 110), TIMPANI: (112, 58, 80),
    TAIKO: (127, 64, 60), DRUMS: (112, 64, 45), TUBA: (112, 60, 60),
    LEAD: (112, 76, 30), RHYTHM: (112, 48, 10), PICKED: (120, 64, 10),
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


def theme(score, part, line, at, velocity=104, shift=0):
    beat = at
    for pitch, length in line:
        if pitch:
            score.note(part, pitch + shift, beat, length, velocity)
        beat += length


def kit(score, bar, style, fill=False):
    """A rock drum kit: kick, snare on two and four, open hats."""
    at = bar * 4
    kicks = {'march': (0, 2, 2.5), 'rock': (0, 1.5, 2, 2.5), 'gallop': (0, 0.75, 1, 2, 2.75, 3),
             'double': tuple(i / 4 for i in range(16))}[style]
    for beat in kicks:
        score.note(DRUMS, 36, at + beat, 0.2, 120 if beat % 1 == 0 else 100)
    for beat in (1, 3):
        score.note(DRUMS, 38, at + beat, 0.4, 124)
    for step in range(8):
        score.note(DRUMS, 46 if style != 'march' else 42, at + step / 2, 0.3, 92 if step % 2 == 0 else 64)
    if fill:
        for index, pitch in enumerate((38, 38, 48, 48, 45, 45, 41, 41)):
            score.note(DRUMS, pitch, at + 2 + index / 4, 0.2, 100 + index * 3)


def power(score, root, beat, length, velocity=108):
    """A power chord on the rhythm guitar, the bass under it."""
    for pitch in (root, root + 7, root + 12):
        score.note(RHYTHM, pitch, beat, length, velocity)
    score.note(PICKED, root - 12, beat, length, velocity)


def rock(tempo, roots, bars, style, riff, lead, war=False):
    """
    One loop in three movements: the lead riff nearly alone with the drums
    building, then the whole band, then the band with the tune on top.
    """
    score = Score(tempo, bars)
    third = bars // 3
    for bar in range(bars):
        root, at = roots[bar % len(roots)], bar * 4
        movement = bar // third
        # The picked riff: a pedal note against a moving one, in sixteenths.
        for index, step in enumerate(riff):
            pitch = root + 12 + step
            score.note(LEAD, pitch, at + index * 4 / len(riff), 3.4 / len(riff), 112 if index % 4 == 0 else 92)
        if movement == 0:
            score.note(PICKED, root - 12, at, 4, 96)
            score.note(TAIKO, 45, at, 0.5, 127)
            if bar >= third // 2:
                for beat in range(4):
                    score.note(DRUMS, 36, at + beat, 0.3, 112)
            if bar == third - 1:
                kit(score, bar, style, fill=True)
        else:
            if style in ('gallop', 'double'):
                for beat in range(4):
                    power(score, root, at + beat, 0.4, 116)
                    power(score, root, at + beat + 0.5, 0.2, 90)
                    power(score, root, at + beat + 0.75, 0.2, 96)
            else:
                for beat, length in ((0, 0.75), (0.75, 0.75), (1.5, 1), (2.5, 0.5), (3, 1)):
                    power(score, root, at + beat, length)
            kit(score, bar, style, fill=bar % 8 == 7)
            if bar % 4 == 0:
                score.note(DRUMS, 49, at, 3, 112)
                if war:
                    braam(score, root, at, 2, 112)
            if war:
                for beat in (0, 1.5, 2, 3.5):
                    score.note(TAIKO, 45, at + beat, 0.5, 112)
        if movement == 2:
            theme(score, LEAD, lead[bar % len(lead)], at, 120, root - E)
    return score


def braam(score, root, at, length, velocity):
    """The blast of low brass of a war film."""
    for part, pitches in ((TROMBONE, (root - 12, root)), (TUBA, (root - 12,))):
        for pitch in pitches:
            score.note(part, pitch, at, length, velocity)


# MIDI numbers: E2 = 40, the low string of the guitar.
E, G, A, C, D, B = 40, 43, 45, 48, 38, 47

# Riffs written for the game, as semitones above the chord.
PEDAL = (12, 0, 7, 0, 10, 0, 7, 0, 12, 0, 7, 0, 8, 0, 7, 0)
CLIMB = (0, 7, 12, 7, 3, 7, 12, 7, 5, 7, 12, 7, 3, 7, 10, 7)
SAW = (0, 0, 12, 0, 0, 10, 0, 0, 8, 0, 0, 7, 0, 5, 3, 1)
SLOW = (0, 7, 12, 7, 10, 7, 8, 7)

# One bar each of the tune that rides on the last movement.
ANTHEM = [[(64, 1.5), (67, 0.5), (71, 2)], [(69, 1), (67, 1), (64, 2)],
          [(64, 1.5), (67, 0.5), (74, 2)], [(72, 1), (71, 1), (67, 2)]]
SCREAM = [[(76, 0.75), (74, 0.75), (71, 0.5), (74, 1), (76, 1)], [(79, 2), (76, 2)],
          [(76, 0.5), (79, 0.5), (81, 1), (79, 1), (76, 1)], [(74, 1), (71, 1), (76, 2)]]

MENU = rock(116, [E, E, C, D], 48, 'rock', PEDAL, ANTHEM, war=True)
CALM = rock(96, [E, E, G, D], 36, 'march', SLOW, ANTHEM)
COMBAT = rock(150, [E, E, G, A, E, E, C, D], 48, 'gallop', CLIMB, SCREAM)
BOSS = rock(160, [E, E, G, E, E, E, C, B], 48, 'double', SAW, SCREAM, war=True)


# How each guitar is pushed through its amplifier: drive, then the cabinet.
AMPS = {
    'LEAD': 'volume=9,asoftclip=type=atan,highpass=f=180,lowpass=f=5200,equalizer=f=1800:t=q:w=1:g=5,'
            'aecho=0.8:0.6:90:0.18,volume=0.34',
    'RHYTHM': 'volume=14,asoftclip=type=tanh,highpass=f=90,lowpass=f=4200,equalizer=f=500:t=q:w=1:g=-4,'
              'equalizer=f=110:t=q:w=1:g=4,volume=0.34',
}


def render(name, score):
    """The guitars are recorded clean, each on its own, then amplified."""
    with tempfile.TemporaryDirectory() as work:
        stems, chains = [], []
        groups = {'LEAD': [LEAD_PART], 'RHYTHM': [RHYTHM_PART],
                  'BAND': [p for p in score.parts if p not in (LEAD_PART, RHYTHM_PART)]}
        for group, parts in groups.items():
            part_score = Score(score.tempo, score.bars)
            part_score.parts = {p: score.parts[p] for p in parts if p in score.parts}
            midi, wave = f'{work}/{group}.mid', f'{work}/{group}.wav'
            part_score.midi(midi)
            subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', '44100', '-F', wave, FONT, midi],
                           check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            index = len(stems) // 2
            stems += ['-i', wave]
            chains.append(f'[{index}:a]{AMPS.get(group, "anull")}[s{index}]')
        mix = ';'.join(chains) + ';[s0][s1][s2]amix=inputs=3:duration=longest:normalize=0,' \
            'highpass=f=30,acompressor=threshold=0.16:ratio=3.5:attack=8:release=160,loudnorm=I=-14:TP=-1.5:LRA=9[out]'
        # The second pass carries the tail of the first: it loops without a seam.
        start, length = score.seconds - EDGE, score.seconds + 2 * EDGE
        full = f'{work}/full.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *stems, '-filter_complex', mix, '-map', '[out]',
                        '-ar', '44100', full], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start:.4f}', '-t', f'{length:.4f}', '-i', full,
                        '-b:a', '128k', f'{OUT}/{name}.mp3'], check=True)
    print(name, round(score.seconds, 1), 's')


if __name__ == '__main__':
    for name, score in (('menu', MENU), ('calm', CALM), ('combat', COMBAT), ('boss', BOSS)):
        render(name, score)
