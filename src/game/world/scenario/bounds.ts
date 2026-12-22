/** Half side of a scenario map in metres: it spans 240 x 240. */
export const HALF_EXTENT = 120

/**
 * Height of the lowest natural ground. The relief sits above zero so that
 * anything dug below it (a lake bed) keeps a positive height: the movement
 * code clamps supports to zero.
 */
export const GROUND_BASE = 6
