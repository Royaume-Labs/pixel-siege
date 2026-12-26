/*
 * What a shot looks like: muzzle flash, tracer, kick of the weapon and ejected
 * casing. Visual only. A weapon takes the look of its class, so that a new one
 * needs no entry; `OVERRIDES` holds what makes a weapon stand out.
 */
import { WEAPONS } from './weapons.ts'
import { deepFreeze } from '../../shared/utils/deep-freeze.ts'

export interface FlashLook {
  /** Length of the flame in front of the muzzle, in metres. */
  length: number
  /** Radius of the petals around the muzzle, in metres. */
  width: number
  petals: number
  /** Core and outer colours. */
  core: number
  outer: number
  /** Intensity of the brief light it casts, 0 for none. */
  light: number
  seconds: number
  /** Incandescent bits thrown forward. */
  sparks: number
  /** Puffs of smoke left at the muzzle. */
  smoke: number
}

export interface TracerLook {
  colour: number
  width: number
  length: number
  /** Metres per second; `Infinity` draws the whole line at once. */
  speed: number
  /** A jagged lightning bolt instead of a straight line. */
  arc?: boolean
}

export interface KickLook {
  /** Metres the weapon comes back. */
  back: number
  /** Radians the muzzle climbs. */
  rise: number
  /** Metres the bolt or slide travels. */
  bolt: number
}

export interface ShotEffects {
  flash: FlashLook | null
  tracer: TracerLook | null
  kick: KickLook
  casing: number | null
  /** Throws a stream of fire out of the muzzle. */
  flame?: boolean
  /**
   * Metres the weapon moves in the view down the sights, where its aim clip
   * alone would block the screen; `null` for a weapon with no sights.
   */
  aim?: readonly [x: number, y: number, z: number] | null
}

const BRASS = 0xd9a441
const SHELL = 0xb3261e

const flash = (look: Partial<FlashLook>): FlashLook => ({
  length: 0.2,
  width: 0.07,
  petals: 4,
  core: 0xfff6d0,
  outer: 0xff8a1e,
  light: 3,
  seconds: 0.05,
  sparks: 3,
  smoke: 1,
  ...look,
})

const tracer = (look: Partial<TracerLook> = {}): TracerLook => ({
  colour: 0xffc247,
  width: 0.05,
  length: 3.5,
  speed: 100,
  ...look,
})

type Family = Pick<ShotEffects, 'flash' | 'tracer' | 'casing' | 'flame'>

const BULLET: Family = { flash: flash({}), tracer: tracer(), casing: BRASS }

/** The handguns whose aim clip brings the hands up to the eye. */
const ARMS_OUT: ShotEffects['aim'] = [0, -0.02, -0.35]

/** A harmless puff of the colour of what comes out. */
const puff = (colour: number): Family => ({
  flash: flash({
    core: 0xffffff,
    outer: colour,
    length: 0.14,
    light: 0,
    sparks: 4,
    smoke: 2,
  }),
  tracer: tracer({ colour, width: 0.07, length: 0.7, speed: 70 }),
  casing: null,
})

const energy = (colour: number): Family => ({
  flash: flash({
    core: 0xffffff,
    outer: colour,
    petals: 6,
    width: 0.14,
    smoke: 0,
    seconds: 0.08,
  }),
  tracer: tracer({ colour, width: 0.09, speed: Infinity }),
  casing: null,
})

const LAUNCHED: Family = {
  flash: flash({
    length: 0.4,
    width: 0.28,
    petals: 6,
    light: 5,
    seconds: 0.08,
    sparks: 8,
    smoke: 8,
  }),
  tracer: null,
  casing: null,
}

/** By display category of the weapon. */
const BY_TYPE: Readonly<Record<string, Family>> = {
  PISTOLET: {
    ...BULLET,
    flash: flash({ length: 0.12, width: 0.05 }),
  },
  REVOLVER: {
    ...BULLET,
    flash: flash({ length: 0.22, width: 0.1, petals: 5, light: 4, smoke: 3 }),
    casing: null,
  },
  'DOUBLE PISTOLETS': {
    ...BULLET,
    flash: flash({ length: 0.14, width: 0.05 }),
  },
  MITRAILLETTE: {
    ...BULLET,
    flash: flash({ length: 0.14, width: 0.05, petals: 3 }),
    tracer: tracer({ width: 0.035, length: 2.6 }),
  },
  'FUSIL D’ASSAUT': {
    ...BULLET,
    flash: flash({ length: 0.26, width: 0.075 }),
  },
  'FUSIL À POMPE': {
    flash: flash({
      length: 0.26,
      width: 0.15,
      petals: 7,
      light: 5,
      seconds: 0.07,
      sparks: 9,
      smoke: 4,
    }),
    tracer: tracer({ width: 0.025, length: 1.6, speed: 90 }),
    casing: SHELL,
  },
  'FUSIL DE PRÉCISION': {
    ...BULLET,
    flash: flash({
      length: 0.45,
      width: 0.11,
      petals: 3,
      light: 5,
      seconds: 0.07,
      sparks: 6,
      smoke: 5,
    }),
    tracer: tracer({ colour: 0xfff0b0, width: 0.07, length: 8, speed: 180 }),
  },
  MITRAILLEUSE: {
    ...BULLET,
    flash: flash({ length: 0.34, width: 0.13, petals: 5 }),
    tracer: tracer({ colour: 0xff9a3c, width: 0.035 }),
  },
  'MITRAILLEUSE LOURDE': {
    ...BULLET,
    flash: flash({ length: 0.4, width: 0.15, petals: 5, light: 4 }),
    tracer: tracer({ colour: 0xff9a3c, width: 0.035 }),
  },
  'CANON À RAIL': energy(0x6fd8ff),
  // A bolt: no flash, no casing, a short streak.
  ARBALÈTE: {
    flash: null,
    tracer: tracer({ colour: 0xd8c8a0, width: 0.04, length: 1.2, speed: 90 }),
    casing: null,
  },
  'CANON TESLA': {
    ...energy(0x8fb4ff),
    tracer: tracer({
      colour: 0x8fb4ff,
      width: 0.045,
      speed: Infinity,
      arc: true,
    }),
  },
  'LANCE-ROQUETTES': LAUNCHED,
  LANCEUR: LAUNCHED,
  // The flames and the thrown objects are their own effect.
  'LANCE-FLAMMES': { flash: null, tracer: null, casing: null, flame: true },
  MÊLÉE: { flash: null, tracer: null, casing: null },
  'CORPS À CORPS': { flash: null, tracer: null, casing: null },
  'ARME DE JET': { flash: null, tracer: null, casing: null },
}

/** Weapons whose look is not the one of their category, by id. */
const OVERRIDES: Readonly<Record<string, Partial<ShotEffects>>> = {
  'suppressed-machine-gun': {
    flash: flash({ length: 0.07, width: 0.035, light: 0.6, sparks: 0 }),
  },
  // Akimbo: one gun in each hand, no sights to look down.
  duals: { aim: null },
  pistol: { aim: ARMS_OUT },
  'compact-pistol': { aim: ARMS_OUT },
  'magnum-revolver': { aim: ARMS_OUT },
  'magic-wand': { ...energy(0xc58bff), aim: [-0.1, 0.05, -0.1] },
  'shrink-ray-cannon': energy(0x7cff8a),
  'disco-ray': energy(0xff5ad1),
  'confetti-cannon': puff(0xff4fa0),
  'bubble-gun': puff(0x9fe4ff),
  'water-balloon-launcher': puff(0x3aa0ff),
  'snowball-launcher': puff(0xf2f6fa),
  'banana-launcher': puff(0xf5d327),
  'duck-launcher': puff(0xf2b21e),
  'plunger-launcher': puff(0xc96a4a),
  'toilet-paper-launcher': { ...puff(0xf4f4f4), aim: [0, -0.13, -0.3] },
  'sauce-launcher': puff(0xd02818),
  'ketchup-launcher': puff(0xd02818),
  'fart-cannon': puff(0x8fbf3f),
  'drain-unclogger-cannon': puff(0x8a6a48),
  'propulsion-cannon': puff(0xbfe8ff),
  shuriken: { flash: null, tracer: null, casing: null, aim: null },
}

/** The harder the recoil of the weapon, the further it kicks. */
function kickOf(recoil: number): KickLook {
  return {
    back: Math.min(0.14, 0.03 + recoil * 0.35),
    rise: Math.min(0.13, 0.018 + recoil * 0.4),
    bolt: 0.025,
  }
}

export const SHOT_EFFECTS: Readonly<Record<string, ShotEffects>> = deepFreeze(
  Object.fromEntries(
    WEAPONS.map(({ id, type, recoil, melee }) => [
      id,
      {
        ...(melee ? BY_TYPE['MÊLÉE']! : (BY_TYPE[type] ?? BULLET)),
        kick: kickOf(recoil),
        ...OVERRIDES[id],
      },
    ]),
  ),
)

/** A look for a weapon the catalogue does not know yet. */
export const DEFAULT_SHOT_EFFECTS: ShotEffects = deepFreeze({
  ...BULLET,
  kick: kickOf(0.1),
})
