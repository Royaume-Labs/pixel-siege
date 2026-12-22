/** Half side of a scenario map in metres: it spans 1024 x 1024. */
export const HALF_EXTENT = 512

/**
 * Height of the lowest natural ground. The relief sits above zero so that
 * anything dug below it (a lake bed) keeps a positive height: the movement
 * code clamps supports to zero.
 */
export const GROUND_BASE = 6
