/*
 * The curves of a crate's opening, in seconds: its fall, the shake it is told to open with,
 * the flare of its seam, the flash and the bolt of a strike. Pure functions of time, read by
 * the room as it draws each frame and pinned by its tests.
 */
import * as THREE from "three"

/** Sections of the bolt of a strike, bent anew each frame it lives. */
export const BOLT_SECTIONS = 13

/** Seconds the crate falls before it touches the floor, the share of its fall it hops back (a twentieth), and when it stands still. */
const LAND_SECONDS = 0.62
const HOP_SECONDS = LAND_SECONDS * 2 * Math.sqrt(0.05)
export const SETTLED_SECONDS = LAND_SECONDS + HOP_SECONDS

/** Height of the crate `seconds` into its fall from `from`: gravity, one small hop, then still. Nothing is squashed. */
export const fallHeight = (seconds: number, from: number): number => {
  const gravity = (2 * from) / LAND_SECONDS ** 2

  if (seconds <= 0) return from
  if (seconds < LAND_SECONDS) return Math.max(0, from - (gravity * seconds ** 2) / 2)

  const since = seconds - LAND_SECONDS
  return since < HOP_SECONDS ? (gravity * since * (HOP_SECONDS - since)) / 2 : 0
}

/** The crate faces the camera a fifth of a turn aside, as in the shop, and turns no more once it has landed. */
const FACING = Math.PI - Math.PI / 5
const SPIN = 0.45

/** Yaw of the crate `seconds` into the scene: a tumble in the air (by `SPIN`) that ends in its pose as it touches the floor. */
export const crateYaw = (seconds: number): number => {
  const falling = Math.max(0, 1 - Math.max(seconds, 0) / LAND_SECONDS)
  return FACING - SPIN * falling ** 2
}

/**
 * The shake of a crate told to open: how long it trembles before its lid
 * moves, and how far at its hardest, in metres aside and in radians of turn.
 */
export const SHAKE_SECONDS = 0.45
const SHAKE_ASIDE = 0.035
const SHAKE_TURN = 0.04
/** How long the shake is whole before it eases to still. */
const SHAKE_HELD = 0.25

/** How whole the shake is, `since` the crate was told to open: nothing before, whole a quarter of a second, then still by `SHAKE_SECONDS`. */
export const shakeWhole = (since: number): number => (since <= 0 ? 0 : 1 - THREE.MathUtils.smoothstep(since, SHAKE_HELD, SHAKE_SECONDS))

/** How far aside the crate stands on a frame of its shake: from side to side about nineteen times a second, harder and softer, dying with the shake. */
export const shakeAside = (since: number): number =>
  SHAKE_ASIDE * shakeWhole(since) * Math.sin(since * Math.PI * 2 * 19) * (0.65 + 0.35 * Math.sin(since * Math.PI * 2 * 7.3))

/** How far the crate turns on a frame of its shake, aside from the pose of the shop: slower than it slides, never in step with it. */
export const shakeTurn = (since: number): number => SHAKE_TURN * shakeWhole(since) * Math.sin(since * Math.PI * 2 * 15 + 1)

/** The glow of the seam during the shake, over what the flare of the opening is: whole as soon as the crate is told, until its lid has moved for a frame, gone 0.1 s later, that the flare takes over without a dip. */
export const shakeGlow = (since: number): number => (since < 0 ? 0 : 1 - THREE.MathUtils.smoothstep(since, SHAKE_SECONDS + 0.05, SHAKE_SECONDS + 0.15))

/** The flare of the seam rises in 0.05 s and ebbs in 0.4 s: it is whole at 0.11 s and gone in two seconds. */
const FLARE_RISE = 0.05
const FLARE_DECAY = 0.4
const FLARE_AT = FLARE_RISE * Math.log(1 + FLARE_DECAY / FLARE_RISE)
const FLARE_TOP = (1 - Math.exp(-FLARE_AT / FLARE_RISE)) * Math.exp(-FLARE_AT / FLARE_DECAY)

/** The flare of the seam light, `since` after the crate opens or a bonus strikes: nothing at once, whole at 0.11 s. */
export const flare = (since: number): number => (since <= 0 ? 0 : ((1 - Math.exp(-since / FLARE_RISE)) * Math.exp(-since / FLARE_DECAY)) / FLARE_TOP)

/** The beam out of the seam: nothing in its first 0.2 s, whole from 0.8 s after the crate opens. */
export const beamLevel = (sinceOpen: number): number => THREE.MathUtils.smoothstep(sinceOpen, 0.2, 0.8)

/** A strike of a bonus: when the flash of the room is at its fullest, when its bolt is gone, and when all is back. */
const FLASH_AT = 0.08
const BOLT_SECONDS = 0.45
export const BONUS_SECONDS = 0.6

/** The flash of the room's lights, `since` after a strike: nothing at once, whole at 0.08 s, gone by 0.6 s. */
export const bonusFlash = (since: number): number => {
  if (since <= 0 || since >= BONUS_SECONDS) return 0

  return since < FLASH_AT ? since / FLASH_AT : (1 + Math.cos((Math.PI * (since - FLASH_AT)) / (BONUS_SECONDS - FLASH_AT))) / 2
}

/** The bolt of a strike, `since` after: nothing at once, whole from 0.02 s to 0.25 s, gone by 0.45 s. */
export const boltLevel = (since: number): number => {
  if (since <= 0 || since >= BOLT_SECONDS) return 0

  return Math.min(since / 0.02, 1) * Math.min((BOLT_SECONDS - since) / 0.2, 1)
}

/** A share from 0 to 1 that `seed` fixes once and for all: the bolt quivers from frame to frame with no generator of chance. */
const quiver = (seed: number) => ((Math.imul(seed + 0x9e3779b9, 0x85ebca6b) >>> 8) & 0xffff) / 0x10000

/** How whole the bolt is on a frame: it flickers, from a third to whole. */
export const boltFlicker = (frame: number): number => 0.35 + 0.65 * quiver(frame)

/** How far section `at` of the bolt strays from its line, as a share of how far it may there: one side, then the other, never twice the same. */
export const boltOffset = (at: number, frame: number): number => (at % 2 === 0 ? 1 : -1) * (0.15 + 0.85 * quiver(at * 101 + frame * 7919))

/** How far down its line section `at` of the bolt sits: at lengths no two of which are alike, as a bolt falls, from its very top to its very foot. */
export const boltDrop = (at: number): number => (at + 0.4 * (quiver(at * 7 + 3) - 0.5) * Math.sin((Math.PI * at) / (BOLT_SECTIONS - 1))) / (BOLT_SECTIONS - 1)

/** What the light of an open crate keeps, `since` it opened: whole for a second, that the beam reach its full, then two fifths: seen from above, its open top would blaze. */
export const afterglow = (since: number): number => 1 - 0.6 * THREE.MathUtils.smoothstep(since, 1, 2.2)
