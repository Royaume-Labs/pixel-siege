/*
 * What a blow throws into the air, read off what the bestiary says of it, so
 * that the picture and the words cannot drift apart.
 */
import type { ZombieSpec } from './zombie-spec.ts'

export type BlowKind = 'bolt' | 'jet' | 'wave'

const WORDS: readonly (readonly [BlowKind, RegExp])[] = [
  ['bolt', /^Un projectile/],
  ['jet', /^Un jet/],
  ['wave', /onde/],
]

export function blowKind(spec: ZombieSpec, clip: string): BlowKind | null {
  const text = spec.lore.blows[clip]?.[1]
  if (!text) return null
  return WORDS.find(([, words]) => words.test(text))?.[0] ?? null
}

/** The stuff a blow is made of, by the name of its clip. */
const COLOURS: readonly (readonly [RegExp, number])[] = [
  [/fire|ember|cinder|lava|magma|furnace|immol/, 0xff7a1e],
  [/ice|frost|snow|blizzard/, 0xbfe8ff],
  [/blood|gut/, 0xc0182a],
  [
    /acid|venom|toxic|poison|slime|mucus|bile|chemical|rot|swamp|gamma|isotope|fume/,
    0x8fe03a,
  ],
  [/water|brine/, 0x3aa8e8],
  [/light|thunder|ball_lightning|prism|spectrum/, 0xffe766],
  [/void|shadow|soul|death|rune|spirit|nebula|corrupt/, 0xa35cff],
  [
    /sand|dune|mud|rock|stone|boulder|gravel|quake|bone|tremor|slam|stab/,
    0xb59a74,
  ],
  [/smoke|ash|steam|breath|gust/, 0x8d8d95],
]

export function blowColour(clip: string, otherwise: number) {
  return COLOURS.find(([name]) => name.test(clip))?.[1] ?? otherwise
}
