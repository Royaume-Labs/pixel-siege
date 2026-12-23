/**
 * Props that break, with the shots each one takes. Anything not listed here
 * stands whatever hits it. `lamp` is the street lamp: its bulb is glass, and
 * one shot there puts it out without felling the post.
 */
export const FRAGILE_PROPS = Object.freeze({
  lamp: 3,
  bin: 1,
  mailbox: 2,
  bench: 2,
  crate: 3,
  'bus-shelter': 4,
})
