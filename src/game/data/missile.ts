/** Tuning of the missile launcher placed on scenario maps. */
export const MISSILE = Object.freeze({
  /** Distance to the launcher centre within which it can be used. */
  useRadius: 14,
  liftoffSeconds: 3.5,
  liftoffHeight: 45,
  /** Flight time is `base + distance / speed`. */
  flightBaseSeconds: 6,
  flightSpeed: 150,
  rearmSeconds: 20,
  blastRadius: 30,
  /** Buildings and solid props closer than this are levelled. */
  levelRadius: 18,
  /** Damage at the centre, falling to zero at `blastRadius`. */
  damage: 220,
})
