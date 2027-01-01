/*
 * The gate of the kingdom at the start of a run: the first wave waits until
 * the squad has passed it. Time is seconds.
 */
import { deepFreeze } from "@/shared/utils/deep-freeze"

export const GATE_HOLD = deepFreeze({
  /**
   * Seconds a living player inside the walls waits for the others before the
   * gate shuts anyway and those outside are set down inside: nobody is locked
   * out, and nobody waits for ever. Alone outside, nobody waits: no grace runs.
   */
  grace: 60,
})
