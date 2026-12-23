/**
 * Props that break, with the shots each one takes. Anything not listed here
 * stands whatever hits it. A shot on the glass of a light puts it out
 * without harming what carries it.
 */
export const FRAGILE_PROPS = Object.freeze({
  lamp: 3,
  bin: 1,
  mailbox: 2,
  bench: 2,
  crate: 3,
  'bus-shelter': 4,
  'park-lamp': 3,
  'traffic-light': 3,
  floodlight: 6,
  atm: 4,
  'neon-sign': 2,
  'burning-barrel': 2,
  campfire: 2,
})

/** Posts fall over when felled; the rest is crushed where it stands. */
export const TOPPLING_PROPS = Object.freeze([
  'lamp',
  'park-lamp',
  'traffic-light',
  'floodlight',
])
