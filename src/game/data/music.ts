/*
 * The score of the game, written for it. These bars are synthesis recipes on
 * the music bus, heard where no recording (`SCORE`) is loaded. The audio system
 * chains the bars of one track for as long as its moment lasts.
 */
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'
import {
  noise,
  saw,
  sine,
  sound,
  square,
  tri,
  type SoundDefinition,
  type SoundLayer,
} from './sound-recipes.ts'

export interface Track {
  /** Length of one bar. */
  seconds: number
  bars: readonly SoundDefinition[]
}

const STEPS = 8

const kick = (delay: number, gain = 0.5) => sine(130, 42, 0.16, { delay, gain })
const snare = (delay: number, gain = 0.22) =>
  noise(2800, 1100, 0.13, { delay, gain, filter: 'bandpass' })
const hat = (delay: number, gain = 0.07) =>
  noise(8000, 7000, 0.04, { delay, gain, filter: 'highpass' })

/** Note `semitones` away from `root`. */
const note = (root: number, semitones: number) => root * 2 ** (semitones / 12)

/** A held chord, one voice per interval. */
const pad = (root: number, intervals: readonly number[], length: number) =>
  intervals.map((interval) =>
    tri(note(root, interval), note(root, interval), length, {
      gain: 0.07,
      attack: length * 0.3,
    }),
  )

/** One note per eighth; `null` is a rest. */
function line(
  root: number,
  pattern: readonly (number | null)[],
  step: number,
  voice: (pitch: number, delay: number) => SoundLayer,
) {
  return pattern.flatMap((interval, index) =>
    interval === null ? [] : [voice(note(root, interval), index * step)],
  )
}

function track(
  tempo: number,
  chords: readonly number[],
  write: (root: number, step: number, bar: number) => SoundLayer[],
): Track {
  const step = 60 / tempo / 2
  return {
    seconds: step * STEPS,
    bars: chords.map((chord, bar) =>
      sound(write(note(55, chord), step, bar), { bus: 'music', jitter: 0 }),
    ),
  }
}

/** A march on the snare: a roll that swells into the next bar. */
const roll = (step: number) =>
  [6, 6.5, 7, 7.25, 7.5, 7.75].map((at, i) => snare(at * step, 0.08 + i * 0.03))

/** Low brass: two saws a hair apart. */
const brass = (root: number, delay: number, length: number) =>
  [1, 1.006, 1.5].map((ratio) =>
    saw(root * ratio, root * ratio, length, {
      delay,
      gain: 0.055,
      attack: 0.07,
    }),
  )

const bass = (length: number, gain: number) => (pitch: number, delay: number) =>
  saw(pitch, pitch, length, { delay, gain, q: 3 })
const lead = (length: number, gain: number) => (pitch: number, delay: number) =>
  square(pitch, pitch, length, { delay, gain, attack: 0.01 })

export const MUSIC = deepFreeze({
  /** Slow and grave: the kingdom as it is found. */
  menu: track(66, [0, -4, -7, -5], (root, step, bar) => [
    ...pad(root * 2, bar === 3 ? [0, 4, 7] : [0, 3, 7], step * STEPS),
    sine(root, root, step * STEPS, { gain: 0.16, attack: 0.3 }),
    ...line(
      root * 4,
      [0, null, null, 7, null, 3, null, null],
      step,
      (pitch, delay) =>
        tri(pitch, pitch, step * 3, { delay, gain: 0.09, attack: 0.05 }),
    ),
  ]),
  /** Between two fights: a held breath. */
  calm: track(72, [0, 0, -2, -5], (root, step, bar) => [
    ...pad(root * 2, [0, 7, 10], step * STEPS),
    kick(0, 0.16),
    ...[3, 3.5, 4].map((at) => snare(at * step, 0.05)),
    ...(bar % 2
      ? [
          sine(root * 8, root * 8, step * 4, {
            delay: step * 4,
            gain: 0.035,
            attack: 0.2,
          }),
        ]
      : []),
  ]),
  /** The horde is there. */
  combat: track(138, [0, 0, -4, -2], (root, step, bar) => [
    ...[0, 3, 4].map((at) => kick(at * step)),
    snare(2 * step),
    ...(bar === 3 ? roll(step) : [snare(6 * step)]),
    ...brass(root * 2, 0, step * 3),
    ...(bar % 2 ? brass(root * 2, step * 5, step * 2.5) : []),
    ...Array.from({ length: STEPS }, (_, i) => hat(i * step)),
    ...line(root, [0, 0, 12, 0, 0, 10, 0, 7], step, bass(step * 0.9, 0.11)),
    ...(bar % 2
      ? line(
          root * 4,
          [7, null, 3, null, 5, 3, 0, null],
          step,
          lead(step * 1.5, 0.045),
        )
      : []),
  ]),
  /** The king is awake. */
  boss: track(152, [0, 1, 0, -2], (root, step) => [
    ...[0, 2, 4, 6].map((at) => kick(at * step, 0.6)),
    snare(2 * step, 0.3),
    snare(6 * step, 0.3),
    snare(7 * step, 0.16),
    ...line(root / 2, [0, 0, 0, 6, 0, 0, 7, 6], step, bass(step * 0.95, 0.16)),
    ...pad(root * 2, [0, 6, 12], step * STEPS),
    ...line(
      root * 4,
      [12, null, 13, null, 12, null, 6, 7],
      step,
      lead(step * 1.3, 0.05),
    ),
  ]),
  /** The jump: a driving riff of its own. */
  drop: track(126, [0, 0, 5, 3], (root, step) => [
    ...[0, 2, 4, 6].map((at) => kick(at * step, 0.55)),
    snare(2 * step, 0.28),
    snare(6 * step, 0.28),
    ...Array.from({ length: STEPS }, (_, i) => hat(i * step, 0.09)),
    ...line(root * 2, [0, 0, 7, 0, 5, 0, 3, 2], step, bass(step * 0.8, 0.12)),
    ...line(
      root * 4,
      [0, null, 7, null, 5, null, 3, null],
      step,
      lead(step, 0.04),
    ),
  ]),
}) satisfies Record<string, Track>

export type MusicId = keyof typeof MUSIC

/**
 * The rock recordings, written by `tools/audio/compose-score.py`. A moment
 * without one, or whose file has not arrived, plays its synthesized bars.
 */
export const SCORE: Readonly<Partial<Record<MusicId, string>>> = deepFreeze({
  menu: '/assets/audio/score/menu.mp3',
  calm: '/assets/audio/score/calm.mp3',
  combat: '/assets/audio/score/combat.mp3',
  boss: '/assets/audio/score/boss.mp3',
})
