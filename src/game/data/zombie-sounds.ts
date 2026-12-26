/*
 * A voice of its own for every zombie: its build gives the pitch and the
 * length, what it is made of gives the colour, and its name sets it apart from
 * the others of the same build.
 */
import {
  click,
  noise,
  saw,
  sine,
  sound,
  square,
  tri,
  type SoundDefinition,
  type SoundLayer,
} from './sound-recipes.ts'
import { ZOMBIES } from './zombies/index.ts'

interface Throat {
  /** Hz at the start of a moan. */
  pitch: number
  /** Seconds. */
  length: number
}

/** What a zombie is made of, heard over its voice. */
type Colour = (throat: Throat) => SoundLayer[]

const COLOURS: readonly (readonly [RegExp, Colour])[] = [
  [
    /burn|volcan|ashen|smoking/,
    ({ length }) =>
      [0.1, 0.32, 0.5, 0.7].map((at) => click(3200, at * length, 0.14)),
  ],
  [
    /frozen|blizzard|ice|crystal|geode|coral|mirror/,
    ({ pitch, length }) => [
      sine(pitch * 17, pitch * 16, length, { gain: 0.05 }),
      sine(pitch * 23, pitch * 22, length * 0.6, { gain: 0.04 }),
    ],
  ],
  [
    /electric|storm|magnetic|radioactive|luminous/,
    ({ pitch, length }) => [
      square(pitch * 9, pitch * 3, length * 0.4, { gain: 0.05 }),
      noise(6000, 2500, length * 0.3, {
        gain: 0.14,
        filter: 'bandpass',
        q: 4,
      }),
    ],
  ],
  [
    /slime|gel|tar|swamp|aquatic|abyssal|putrid|bloated|toxic|biochemical/,
    ({ pitch, length }) =>
      [0.15, 0.45, 0.7].map((at) =>
        sine(pitch * 2, pitch * 5, 0.09, { delay: at * length, gain: 0.14 }),
      ),
  ],
  [
    /stone|lithic|gravel|cave|sand|dune|bony/,
    ({ length }) => [
      noise(280, 90, length, { gain: 0.3 }),
      click(700, length * 0.4, 0.3),
    ],
  ],
  [
    /insect|swarm|hive|egg|parasite|serpent|crawl/,
    ({ pitch, length }) => [
      saw(pitch * 6, pitch * 6.4, length, { gain: 0.05, attack: 0.05 }),
      saw(pitch * 6.15, pitch * 6, length, { gain: 0.05, attack: 0.05 }),
    ],
  ],
  [
    /spectral|ethereal|nebulous|dark|runic|screamer/,
    ({ pitch, length }) => [
      sine(pitch * 4, pitch * 6, length * 1.2, {
        gain: 0.1,
        attack: length * 0.4,
      }),
      sine(pitch * 4.05, pitch * 5.9, length * 1.2, {
        gain: 0.08,
        attack: length * 0.4,
      }),
    ],
  ],
  [
    /vegetal|root|thorny|blooming|fungal|mycelium|resin/,
    ({ length }) => [
      noise(4200, 1800, length * 0.8, {
        gain: 0.07,
        attack: length * 0.3,
        filter: 'highpass',
      }),
    ],
  ],
  [
    /scrap|industrial|armored|chained/,
    ({ pitch, length }) => [
      square(pitch * 7, pitch * 6.8, 0.12, { delay: length * 0.2, gain: 0.05 }),
      click(2600, length * 0.55, 0.22),
    ],
  ],
  [
    /king|alpha|tiger|devourer|carnivorous|mutant/,
    ({ pitch, length }) => [
      sine(pitch * 0.5, pitch * 0.35, length, { gain: 0.45 }),
      noise(pitch * 9, pitch * 4, length, {
        gain: 0.2,
        attack: length * 0.15,
        filter: 'bandpass',
      }),
    ],
  ],
]

/** A stable number in `[0, 1)` out of a name. */
function spread(name: string) {
  let hash = 0
  for (const letter of name) hash = (hash * 31 + letter.charCodeAt(0)) % 9973
  return hash / 9973
}

function throatOf(kind: string, spec: (typeof ZOMBIES)[keyof typeof ZOMBIES]) {
  const { heavy, speed } = spec as { heavy?: boolean; speed: number }
  const [pitch, length] = heavy
    ? [68, 1.1]
    : speed > 4
      ? [210, 0.4]
      : [112, 0.7]
  const own = spread(kind)
  return {
    pitch: pitch * (0.78 + own * 0.5),
    length: length * (0.85 + ((own * 7) % 1) * 0.3),
  }
}

/** A moan, a bite and a last breath for one zombie. */
function soundsOf(
  kind: string,
  { pitch, length }: Throat,
): [string, SoundDefinition][] {
  const colour =
    COLOURS.find(([names]) => names.test(kind))?.[1] ?? (() => [] as const)
  const throat = (from: number, to: number, time: number, gain: number) => [
    saw(from, to, time, { gain, attack: time * 0.2 }),
    tri(from * 1.04, to * 0.95, time, { gain, attack: 0.04 }),
    noise(from * 8, to * 5, time * 0.9, {
      gain: gain * 0.5,
      attack: time * 0.3,
      filter: 'bandpass',
      q: 2,
    }),
    ...colour({ pitch: from, length: time }),
  ]
  return [
    [`voice-${kind}`, sound(throat(pitch, pitch * 0.68, length, 0.2))],
    [
      `attack-${kind}`,
      sound(throat(pitch * 1.6, pitch * 0.8, length * 0.4, 0.28), {
        jitter: 0.14,
      }),
    ],
    [
      `death-${kind}`,
      sound(throat(pitch * 1.3, pitch * 0.35, length * 1.2, 0.26), {
        jitter: 0.1,
      }),
    ],
  ]
}

export const ZOMBIE_SOUNDS: Readonly<Record<string, SoundDefinition>> =
  Object.fromEntries(
    Object.entries(ZOMBIES).flatMap(([kind, spec]) =>
      soundsOf(kind, throatOf(kind, spec)),
    ),
  )
