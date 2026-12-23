/** Half side of the playable map in metres: it spans 3584 x 3584. */
export const HALF_EXTENT = 1792

/** Scenery only, drawn past the playable map so no void shows beyond it. */
export const APRON = 256

/**
 * Height of the lowest natural ground. The relief sits above zero so that
 * anything dug below it (a lake bed) keeps a positive height: the movement
 * code clamps supports to zero.
 */
export const GROUND_BASE = 6
