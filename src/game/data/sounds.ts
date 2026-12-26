/*
 * Every sound of the game, as synthesis recipes: there is no audio file to
 * load or to license. The audio system picks an id, the synth plays it.
 */
import { ARSENAL } from './arsenal.ts'
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export type SoundBus = 'effects' | 'ambience' | 'interface'

export type Wave = 'noise' | 'sine' | 'square' | 'sawtooth' | 'triangle'

export interface SoundLayer {
  wave: Wave
  /** Hz at the start, then at the end; for noise, the filter cutoff. */
  from: number
  to: number
  /** Seconds. */
  duration: number
  delay: number
  attack: number
  gain: number
  filter: 'lowpass' | 'highpass' | 'bandpass'
  q: number
}

export interface SoundDefinition {
  bus: SoundBus
  layers: readonly SoundLayer[]
  /** Random pitch spread, so a repeated sound does not tire. */
  jitter: number
}

export interface LoopDefinition {
  bus: SoundBus
  wave: Wave
  frequency: number
  filter: SoundLayer['filter']
  q: number
  gain: number
  /** Swell per second and its depth, in `[0, 1]`. */
  rate: number
  depth: number
}

type Extra = Partial<
  Pick<SoundLayer, 'delay' | 'attack' | 'gain' | 'filter' | 'q'>
>

function layer(
  wave: Wave,
  from: number,
  to: number,
  duration: number,
  extra: Extra = {},
): SoundLayer {
  return {
    wave,
    from,
    to,
    duration,
    delay: 0,
    attack: 0.003,
    gain: 0.5,
    filter: 'lowpass',
    q: 0.8,
    ...extra,
  }
}

const noise = (from: number, to: number, duration: number, extra?: Extra) =>
  layer('noise', from, to, duration, extra)
const sine = (from: number, to: number, duration: number, extra?: Extra) =>
  layer('sine', from, to, duration, extra)
const square = (from: number, to: number, duration: number, extra?: Extra) =>
  layer('square', from, to, duration, { gain: 0.2, ...extra })
const saw = (from: number, to: number, duration: number, extra?: Extra) =>
  layer('sawtooth', from, to, duration, { gain: 0.25, ...extra })
const tri = (from: number, to: number, duration: number, extra?: Extra) =>
  layer('triangle', from, to, duration, extra)

/** A metallic or wooden click, `delay` seconds in. */
const click = (pitch: number, delay: number, gain = 0.35) =>
  noise(pitch, pitch * 0.8, 0.05, {
    delay,
    // A narrow band keeps little of the noise: made up for here.
    gain: gain * 2.2,
    filter: 'bandpass',
    q: 2.5,
  })

/** A melody of short notes. */
const notes = (
  pitches: readonly number[],
  step: number,
  wave: Wave = 'square',
) =>
  pitches.map((pitch, index) =>
    layer(wave, pitch, pitch, step * 1.4, { delay: index * step, gain: 0.18 }),
  )

function sound(
  layers: readonly SoundLayer[],
  { bus = 'effects', jitter = 0.06 }: { bus?: SoundBus; jitter?: number } = {},
): SoundDefinition {
  return { bus, layers, jitter }
}

const ui = (layers: readonly SoundLayer[]) =>
  sound(layers, { bus: 'interface', jitter: 0 })

/** Ground and wall materials: each has a step and an impact. */
export const MATERIALS = deepFreeze([
  'grass',
  'dirt',
  'sand',
  'snow',
  'stone',
  'wood',
  'metal',
  'water',
  'glass',
] as const)

export type Material = (typeof MATERIALS)[number]

const STEPS: Record<Material, SoundDefinition> = {
  grass: sound([noise(2400, 900, 0.09, { gain: 0.22 })], { jitter: 0.15 }),
  dirt: sound(
    [noise(900, 300, 0.09, { gain: 0.3 }), sine(90, 60, 0.07, { gain: 0.2 })],
    { jitter: 0.15 },
  ),
  sand: sound([noise(1600, 700, 0.13, { gain: 0.2, attack: 0.02 })], {
    jitter: 0.15,
  }),
  snow: sound(
    [
      noise(3200, 1500, 0.06, { gain: 0.18, filter: 'bandpass', q: 1.5 }),
      noise(2600, 1200, 0.08, { delay: 0.045, gain: 0.16 }),
    ],
    { jitter: 0.15 },
  ),
  stone: sound([click(1800, 0, 0.3), noise(700, 250, 0.06, { gain: 0.25 })], {
    jitter: 0.12,
  }),
  wood: sound([tri(190, 120, 0.08, { gain: 0.3 }), click(900, 0, 0.25)], {
    jitter: 0.12,
  }),
  metal: sound(
    [
      square(420, 400, 0.11, { gain: 0.07 }),
      sine(1240, 1200, 0.14, { gain: 0.1 }),
      click(2600, 0, 0.2),
    ],
    { jitter: 0.1 },
  ),
  water: sound(
    [
      noise(1500, 400, 0.2, { gain: 0.3, attack: 0.02 }),
      sine(380, 700, 0.07, { delay: 0.05, gain: 0.08 }),
    ],
    { jitter: 0.2 },
  ),
  glass: sound([click(4200, 0, 0.3), click(5600, 0.03, 0.2)], { jitter: 0.2 }),
}

const IMPACTS: Record<Material, SoundDefinition> = {
  grass: sound([noise(1800, 300, 0.11, { gain: 0.35 })]),
  dirt: sound([
    noise(1200, 200, 0.14, { gain: 0.45 }),
    sine(110, 50, 0.1, { gain: 0.3 }),
  ]),
  sand: sound([noise(2200, 500, 0.16, { gain: 0.3, attack: 0.008 })]),
  snow: sound([noise(3000, 600, 0.12, { gain: 0.3 })]),
  stone: sound([
    click(2500, 0, 0.55),
    noise(1500, 300, 0.12, { gain: 0.3 }),
    click(3800, 0.05, 0.15),
  ]),
  wood: sound([tri(260, 90, 0.12, { gain: 0.45 }), click(1300, 0, 0.4)]),
  metal: sound([
    sine(1900, 1780, 0.3, { gain: 0.22 }),
    sine(2730, 2600, 0.22, { gain: 0.12 }),
    click(3200, 0, 0.45),
  ]),
  water: sound([
    noise(2400, 300, 0.25, { gain: 0.4 }),
    sine(600, 200, 0.12, { gain: 0.15 }),
  ]),
  glass: sound([
    noise(7000, 2500, 0.18, { gain: 0.3, filter: 'highpass' }),
    sine(3300, 3200, 0.12, { delay: 0.02, gain: 0.12 }),
    sine(4700, 4600, 0.1, { delay: 0.07, gain: 0.1 }),
  ]),
}

/** A gunshot: a crack, a body and a low thump. */
const shot = (crack: number, body: number, thump: number, length: number) =>
  sound([
    noise(crack, crack * 0.25, length * 0.35, { gain: 0.6 }),
    noise(body, body * 0.2, length, { gain: 0.45 }),
    sine(thump, thump * 0.4, length * 0.8, { gain: 0.55 }),
  ])

/** Magazine out, magazine in, then the bolt. */
const reload = (pitch: number, length: number) =>
  sound(
    [
      click(pitch, 0, 0.4),
      noise(pitch / 2, pitch / 3, 0.1, { delay: 0.05, gain: 0.2 }),
      click(pitch * 0.8, length * 0.55, 0.45),
      click(pitch * 1.4, length * 0.85, 0.5),
      click(pitch * 1.1, length * 0.92, 0.4),
    ],
    { jitter: 0.02 },
  )

const SHOTS = {
  pistol: shot(5000, 1800, 170, 0.16),
  smg: shot(6000, 2400, 190, 0.1),
  duals: shot(5500, 2100, 200, 0.12),
  rifle: shot(4500, 1500, 140, 0.18),
  shotgun: shot(3500, 900, 110, 0.38),
  sniper: shot(7000, 1200, 120, 0.55),
  minigun: shot(4000, 1600, 130, 0.09),
  railgun: sound([
    saw(2400, 90, 0.45, { gain: 0.35, filter: 'lowpass' }),
    sine(1200, 40, 0.5, { gain: 0.4 }),
    noise(8000, 800, 0.2, { gain: 0.35 }),
  ]),
  rocket: sound([
    noise(600, 2600, 0.5, { gain: 0.45, attack: 0.04 }),
    sine(130, 45, 0.3, { gain: 0.55 }),
  ]),
  flamer: sound([noise(1400, 800, 0.16, { gain: 0.3, attack: 0.03 })], {
    jitter: 0.25,
  }),
  tesla: sound(
    [
      saw(160, 90, 0.16, { gain: 0.3, filter: 'highpass' }),
      square(1900, 700, 0.08, { gain: 0.12 }),
      noise(6000, 3000, 0.12, { gain: 0.3, filter: 'bandpass', q: 3 }),
    ],
    { jitter: 0.3 },
  ),
  axe: sound([
    noise(500, 2200, 0.18, { gain: 0.35, attack: 0.05, filter: 'bandpass' }),
  ]),
  // Thrown by hand: a whoosh, the blast has its own sound.
  'shield-broken': sound([
    click(5200, 0, 0.5),
    noise(6000, 900, 0.28, { gain: 0.4, filter: 'highpass' }),
    tri(900, 120, 0.35, { gain: 0.35 }),
  ]),
  grenade: sound([
    noise(700, 2000, 0.22, { gain: 0.3, attack: 0.06, filter: 'bandpass' }),
  ]),
  molotov: sound([
    noise(500, 1600, 0.3, { gain: 0.3, attack: 0.08, filter: 'bandpass' }),
  ]),
}

const RELOADS = {
  pistol: reload(2400, 0.8),
  smg: reload(2200, 1),
  duals: reload(2600, 1.1),
  rifle: reload(1900, 1.3),
  shotgun: reload(1500, 1.1),
  sniper: reload(1700, 1.6),
  minigun: reload(1100, 2),
  railgun: sound([
    sine(120, 900, 1.2, { gain: 0.2, attack: 0.4 }),
    click(1400, 1.2),
  ]),
  rocket: reload(900, 1.5),
  flamer: sound([
    noise(500, 1800, 0.9, { gain: 0.18, attack: 0.3 }),
    click(1200, 0, 0.4),
    click(1600, 0.9, 0.4),
  ]),
  tesla: sound([
    saw(80, 500, 1, { gain: 0.16, attack: 0.3 }),
    click(1800, 1, 0.4),
  ]),
  axe: sound([click(1500, 0, 0.3)]),
  grenade: sound([click(2600, 0, 0.4), click(1800, 0.2, 0.4)]),
  molotov: sound([click(900, 0, 0.35), click(2200, 0.25, 0.3)]),
}

/** A catalogue weapon sounds as its base does. */
function asBase<V>(sounds: Record<string, V>) {
  const borrowed = ARSENAL.map(({ id, base }) => [id, sounds[base]])
  return { ...sounds, ...(Object.fromEntries(borrowed) as Record<string, V>) }
}

/** A voice: a rough tone sliding under a breath. */
const voice = (from: number, to: number, length: number, gain = 0.25) =>
  sound(
    [
      saw(from, to, length, { gain, attack: length * 0.2 }),
      saw(from * 1.03, to * 0.96, length, { gain: gain * 0.7, attack: 0.05 }),
      noise(from * 8, to * 5, length * 0.9, {
        gain: gain * 0.5,
        attack: length * 0.3,
        filter: 'bandpass',
        q: 2,
      }),
    ],
    { jitter: 0.18 },
  )

/** How each kind of enemy sounds. */
export const VOICES = deepFreeze([
  'walker',
  'quick',
  'heavy',
  'flying',
] as const)
export type Voice = (typeof VOICES)[number]

const PREFIXED = <K extends string>(
  prefix: string,
  table: Record<K, SoundDefinition>,
) =>
  Object.fromEntries(
    Object.entries(table).map(([id, value]) => [`${prefix}-${id}`, value]),
  )

export const SOUNDS: Readonly<Record<string, SoundDefinition>> = deepFreeze({
  ...PREFIXED('step', STEPS),
  ...PREFIXED('impact', IMPACTS),
  ...PREFIXED('shot', asBase(SHOTS)),
  ...PREFIXED('reload', asBase(RELOADS)),
  'reload-done': sound([click(2000, 0, 0.45), click(2800, 0.07, 0.4)]),
  'weapon-empty': sound([click(3000, 0, 0.5)]),
  'weapon-switch': sound([click(1200, 0, 0.3), click(2100, 0.09, 0.35)]),
  'weapon-drop': sound([tri(200, 90, 0.14), click(1100, 0.08, 0.3)]),

  jump: sound([noise(500, 1500, 0.14, { gain: 0.2, attack: 0.03 })]),
  'super-jump': sound([
    sine(180, 720, 0.28, { gain: 0.25 }),
    noise(600, 3000, 0.3, { gain: 0.2, attack: 0.05 }),
  ]),
  land: sound([noise(700, 150, 0.14), sine(100, 50, 0.12)]),
  'land-hard': sound([
    noise(1000, 100, 0.3, { gain: 0.6 }),
    sine(80, 35, 0.28, { gain: 0.7 }),
  ]),
  slam: sound([
    noise(1800, 80, 0.7, { gain: 0.7 }),
    sine(70, 25, 0.7, { gain: 0.8 }),
  ]),
  dash: sound([noise(400, 3500, 0.25, { gain: 0.35, attack: 0.06 })]),
  breath: sound(
    [
      noise(900, 1400, 0.35, {
        gain: 0.09,
        attack: 0.15,
        filter: 'bandpass',
        q: 1.5,
      }),
    ],
    { jitter: 0.1 },
  ),
  hurt: sound([
    saw(210, 110, 0.22, { gain: 0.3 }),
    noise(900, 200, 0.12, { gain: 0.35 }),
  ]),
  heartbeat: ui([
    sine(62, 45, 0.11, { gain: 0.6 }),
    sine(55, 40, 0.11, { delay: 0.18, gain: 0.45 }),
  ]),
  death: sound([
    saw(220, 50, 1.2, { gain: 0.3 }),
    noise(700, 100, 1, { gain: 0.3, delay: 0.1 }),
  ]),
  respawn: sound(notes([330, 440, 660], 0.09, 'triangle')),
  view: ui([click(2500, 0, 0.2)]),
  interact: sound([click(1400, 0, 0.3), sine(500, 650, 0.08, { gain: 0.15 })]),
  denied: ui([square(140, 120, 0.16)]),

  explosion: sound([
    noise(2500, 60, 1.1, { gain: 0.8 }),
    sine(90, 24, 0.9, { gain: 0.9 }),
    noise(6000, 1500, 0.25, { gain: 0.4 }),
    noise(800, 100, 1.4, { delay: 0.12, gain: 0.3, attack: 0.1 }),
  ]),
  'area-levelled': sound([
    noise(900, 40, 2.6, { gain: 0.8, attack: 0.05 }),
    sine(48, 20, 2.4, { gain: 0.8 }),
    noise(2600, 300, 1.6, { delay: 0.3, gain: 0.3 }),
  ]),
  'missile-launch': sound([
    noise(200, 3000, 2.2, { gain: 0.6, attack: 0.6 }),
    saw(50, 190, 2.2, { gain: 0.25, attack: 0.5 }),
  ]),
  'glass-break': sound(
    [
      noise(8000, 3000, 0.3, { gain: 0.4, filter: 'highpass' }),
      sine(3900, 3700, 0.14, { delay: 0.03, gain: 0.14 }),
      sine(5200, 5000, 0.12, { delay: 0.09, gain: 0.12 }),
      click(6500, 0.17, 0.25),
      click(4800, 0.26, 0.2),
    ],
    { jitter: 0.2 },
  ),
  'prop-hit': sound([tri(230, 110, 0.1), click(1700, 0, 0.4)]),
  'prop-break': sound([
    noise(3000, 200, 0.4, { gain: 0.55 }),
    tri(200, 60, 0.25, { gain: 0.4 }),
    click(2100, 0.1, 0.35),
    click(1300, 0.2, 0.3),
  ]),
  'door-breach': sound([
    noise(1600, 120, 0.45, { gain: 0.7 }),
    tri(150, 45, 0.3, { gain: 0.6 }),
    click(900, 0.12, 0.4),
  ]),

  'chest-open': sound([
    saw(140, 260, 0.4, { gain: 0.12, attack: 0.08 }),
    click(900, 0, 0.4),
    ...notes([523, 659, 784, 1047], 0.08, 'triangle'),
  ]),
  'pickup-spawn': sound([sine(500, 900, 0.14, { gain: 0.15 })]),
  'pickup-take': sound(notes([660, 990], 0.06)),
  'pickup-fade': sound([sine(500, 200, 0.2, { gain: 0.08 })]),

  'voice-walker': voice(110, 75, 0.7),
  'voice-quick': voice(260, 180, 0.35, 0.2),
  'voice-heavy': voice(65, 40, 1.1, 0.4),
  'voice-flying': sound(
    [
      square(700, 1100, 0.18, { gain: 0.08 }),
      square(1100, 600, 0.22, { delay: 0.18, gain: 0.08 }),
    ],
    { jitter: 0.2 },
  ),
  'death-walker': voice(160, 45, 0.6, 0.3),
  'death-quick': voice(380, 80, 0.4, 0.25),
  'death-heavy': voice(95, 28, 1.4, 0.45),
  'death-flying': sound([
    square(1200, 90, 0.5, { gain: 0.14 }),
    noise(2000, 200, 0.45, { gain: 0.3 }),
  ]),
  flesh: sound(
    [noise(900, 250, 0.09, { gain: 0.45 }), sine(150, 70, 0.08, { gain: 0.3 })],
    { jitter: 0.2 },
  ),
  dismember: sound(
    [
      noise(2600, 200, 0.22, { gain: 0.55 }),
      click(1100, 0.02, 0.5),
      noise(700, 150, 0.3, { delay: 0.08, gain: 0.4 }),
    ],
    { jitter: 0.15 },
  ),
  'enemy-attack': voice(190, 90, 0.25, 0.3),
  'enemy-spawn': sound([
    noise(200, 1200, 0.8, { gain: 0.3, attack: 0.4 }),
    saw(45, 110, 0.8, { gain: 0.2, attack: 0.3 }),
  ]),
  'boss-spawn': sound([
    noise(3000, 60, 1.6, { gain: 0.7 }),
    saw(40, 55, 2.4, { gain: 0.4, attack: 0.3 }),
    saw(60, 82, 2.4, { gain: 0.3, attack: 0.6 }),
  ]),
  'boss-stage': sound([
    ...voice(130, 45, 1.5, 0.45).layers,
    sine(50, 30, 1.2, { gain: 0.7 }),
  ]),
  'orb-fire': sound([
    sine(300, 820, 0.22, { gain: 0.2 }),
    saw(150, 90, 0.2, { gain: 0.15 }),
  ]),
  'orb-impact': sound([
    noise(1800, 200, 0.22, { gain: 0.4 }),
    sine(500, 90, 0.2, { gain: 0.3 }),
  ]),
  'status-on': sound([sine(900, 300, 0.3, { gain: 0.14 })]),
  'status-off': sound([sine(300, 700, 0.2, { gain: 0.08 })]),

  'wave-start': ui([
    saw(196, 196, 0.5, { gain: 0.2, attack: 0.04 }),
    saw(294, 294, 0.8, { delay: 0.28, gain: 0.22, attack: 0.04 }),
    sine(98, 98, 1.1, { delay: 0.28, gain: 0.3 }),
  ]),
  'wave-clear': ui(notes([392, 494, 587, 784], 0.11)),
  'mod-pick': ui(notes([523, 784, 1047], 0.07, 'triangle')),
  victory: ui(notes([523, 659, 784, 1047, 784, 1047, 1319], 0.14)),
  defeat: ui([
    saw(220, 210, 0.5, { gain: 0.2 }),
    saw(165, 155, 0.6, { delay: 0.4, gain: 0.22 }),
    saw(110, 70, 1.4, { delay: 0.9, gain: 0.25 }),
  ]),
  'run-start': ui([
    noise(300, 2500, 0.6, { gain: 0.25, attack: 0.3 }),
    sine(110, 220, 0.7, { gain: 0.25, attack: 0.2 }),
  ]),
  pause: ui([sine(520, 390, 0.12, { gain: 0.2 })]),
  resume: ui([sine(390, 520, 0.12, { gain: 0.2 })]),
  'ui-click': ui([click(2200, 0, 0.3), sine(700, 700, 0.05, { gain: 0.12 })]),
  'ui-hover': ui([sine(1100, 1100, 0.03, { gain: 0.06 })]),
  'ui-back': ui([sine(500, 350, 0.08, { gain: 0.16 })]),
  'ui-change': ui([click(3200, 0, 0.18)]),
  'targeting-open': ui(notes([880, 880], 0.12)),
  countdown: ui([square(660, 660, 0.09, { gain: 0.14 })]),
  discovery: ui(notes([392, 523, 659, 784], 0.11, 'triangle')),
  'launcher-ready': ui(notes([440, 880], 0.12, 'triangle')),
  aim: sound([click(1600, 0, 0.3)]),

  thunder: sound(
    [
      noise(5000, 100, 0.35, { gain: 0.5 }),
      noise(600, 50, 2.8, { delay: 0.1, gain: 0.7, attack: 0.08 }),
      sine(55, 25, 2.2, { delay: 0.15, gain: 0.5 }),
    ],
    { bus: 'ambience', jitter: 0.25 },
  ),
  bird: sound(
    [
      sine(2600, 3400, 0.09, { gain: 0.07 }),
      sine(3000, 2500, 0.08, { delay: 0.14, gain: 0.06 }),
      sine(2800, 3600, 0.1, { delay: 0.27, gain: 0.06 }),
    ],
    { bus: 'ambience', jitter: 0.3 },
  ),
  cricket: sound(
    [0, 0.05, 0.1, 0.15].map((delay) =>
      sine(4300, 4300, 0.03, { delay, gain: 0.04 }),
    ),
    { bus: 'ambience', jitter: 0.08 },
  ),
  gull: sound(
    [
      tri(1500, 1100, 0.25, { gain: 0.07, attack: 0.06 }),
      tri(1400, 900, 0.3, { delay: 0.3, gain: 0.06, attack: 0.05 }),
    ],
    { bus: 'ambience', jitter: 0.2 },
  ),
  'city-horn': sound(
    [
      square(330, 325, 0.5, { gain: 0.025, attack: 0.04 }),
      square(415, 410, 0.5, { gain: 0.02, attack: 0.04 }),
    ],
    { bus: 'ambience', jitter: 0.12 },
  ),
  'train-horn': sound(
    [
      saw(233, 233, 1.4, { gain: 0.2, attack: 0.15 }),
      saw(311, 311, 1.4, { gain: 0.16, attack: 0.15 }),
    ],
    { jitter: 0.02 },
  ),
  'train-wheel': sound([click(600, 0, 0.45), click(520, 0.14, 0.4)]),

  'drop-light': sound([square(880, 880, 0.18, { gain: 0.16 })]),
  'drop-radio': sound([
    noise(2400, 2400, 0.12, { gain: 0.3, filter: 'bandpass', q: 3 }),
    square(1200, 1200, 0.07, { delay: 0.14, gain: 0.08 }),
  ]),
  'drop-door': sound([
    noise(900, 200, 1.1, { gain: 0.45, attack: 0.1 }),
    sine(70, 45, 0.4, { delay: 1, gain: 0.6 }),
  ]),
  'drop-jump': sound([noise(400, 3000, 0.9, { gain: 0.6, attack: 0.2 })]),
  'drop-chute': sound([
    noise(1800, 150, 0.6, { gain: 0.8 }),
    sine(90, 40, 0.3, { gain: 0.5 }),
  ]),
  'drop-land': sound([
    sine(100, 35, 0.3, { gain: 0.7 }),
    noise(800, 100, 0.25, { gain: 0.4 }),
  ]),
  /** One bar of the original theme of the jump. */
  'drop-riff': sound(
    [
      saw(110, 110, 0.19, { delay: 0.0, gain: 0.12, filter: 'lowpass', q: 4 }),
      square(220, 220, 0.08, { delay: 0.0, gain: 0.05 }),
      saw(110, 110, 0.19, { delay: 0.21, gain: 0.12, filter: 'lowpass', q: 4 }),
      square(220, 220, 0.08, { delay: 0.21, gain: 0.05 }),
      saw(165, 165, 0.19, { delay: 0.42, gain: 0.12, filter: 'lowpass', q: 4 }),
      square(330, 330, 0.08, { delay: 0.42, gain: 0.05 }),
      saw(110, 110, 0.19, { delay: 0.63, gain: 0.12, filter: 'lowpass', q: 4 }),
      square(220, 220, 0.08, { delay: 0.63, gain: 0.05 }),
      saw(146.8, 146.8, 0.19, {
        delay: 0.84,
        gain: 0.12,
        filter: 'lowpass',
        q: 4,
      }),
      square(293.6, 293.6, 0.08, { delay: 0.84, gain: 0.05 }),
      saw(110, 110, 0.19, { delay: 1.05, gain: 0.12, filter: 'lowpass', q: 4 }),
      square(220, 220, 0.08, { delay: 1.05, gain: 0.05 }),
      saw(130.8, 130.8, 0.19, {
        delay: 1.26,
        gain: 0.12,
        filter: 'lowpass',
        q: 4,
      }),
      square(261.6, 261.6, 0.08, { delay: 1.26, gain: 0.05 }),
      saw(123.5, 123.5, 0.19, {
        delay: 1.47,
        gain: 0.12,
        filter: 'lowpass',
        q: 4,
      }),
      square(247.0, 247.0, 0.08, { delay: 1.47, gain: 0.05 }),
      sine(120, 40, 0.16, { delay: 0.0, gain: 0.55 }),
      sine(120, 40, 0.16, { delay: 0.42, gain: 0.55 }),
      sine(120, 40, 0.16, { delay: 0.84, gain: 0.55 }),
      sine(120, 40, 0.16, { delay: 1.26, gain: 0.55 }),
      noise(3000, 1200, 0.12, { delay: 0.42, gain: 0.25, filter: 'bandpass' }),
      noise(3000, 1200, 0.12, { delay: 1.26, gain: 0.25, filter: 'bandpass' }),
    ],
    { jitter: 0 },
  ),
})

const loop = (
  wave: Wave,
  frequency: number,
  filter: SoundLayer['filter'],
  gain: number,
  { q = 0.8, rate = 0, depth = 0, bus = 'ambience' as SoundBus } = {},
): LoopDefinition => ({
  bus,
  wave,
  frequency,
  filter,
  q,
  gain,
  rate,
  depth,
})

/** Continuous beds: their volume follows the world around the player. */
export const LOOPS = deepFreeze({
  rotor: loop('noise', 260, 'lowpass', 0.55, { rate: 11, depth: 0.95 }),
  airplane: loop('noise', 190, 'lowpass', 0.6, { rate: 0.6, depth: 0.2 }),
  freefall: loop('noise', 900, 'bandpass', 0.45, {
    q: 0.5,
    rate: 2.3,
    depth: 0.3,
  }),
  wind: loop('noise', 420, 'bandpass', 0.3, { q: 0.7, rate: 0.13, depth: 0.7 }),
  rain: loop('noise', 2600, 'highpass', 0.16, { rate: 0.4, depth: 0.15 }),
  storm: loop('noise', 300, 'lowpass', 0.35, { rate: 0.21, depth: 0.6 }),
  dust: loop('noise', 1800, 'bandpass', 0.18, {
    q: 1.6,
    rate: 0.3,
    depth: 0.6,
  }),
  snow: loop('noise', 900, 'bandpass', 0.1, { q: 3, rate: 0.08, depth: 0.8 }),
  city: loop('noise', 160, 'lowpass', 0.3, { rate: 0.07, depth: 0.4 }),
  surf: loop('noise', 700, 'lowpass', 0.35, { rate: 0.11, depth: 0.95 }),
  water: loop('noise', 1100, 'bandpass', 0.28, {
    q: 1.2,
    rate: 1.7,
    depth: 0.35,
  }),
  fire: loop('noise', 500, 'lowpass', 0.4, {
    rate: 7,
    depth: 0.5,
    bus: 'effects',
  }),
  lava: loop('noise', 130, 'lowpass', 0.6, {
    rate: 2.3,
    depth: 0.7,
    bus: 'effects',
  }),
} satisfies Record<string, LoopDefinition>)

export type LoopId = keyof typeof LOOPS

/** Crackle of a fire, played at random over its loop. */
export const CRACKLE: SoundDefinition = deepFreeze(
  sound([click(3400, 0, 0.2)], { jitter: 0.5 }),
)
