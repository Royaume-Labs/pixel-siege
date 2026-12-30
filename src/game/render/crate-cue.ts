/*
 * The cue in the slit of a crate that waits: the glow the crate already has,
 * lit while its button is hovered, held or keyed, and fading out once let go.
 * It rises fast and fades slower, each frame a share of the way left. Nothing
 * new is drawn: the room only reads a level.
 */

/** How strong the cue is over the light of the seam, how fast it rises and how it fades (a share of the way left, a second). */
export const CUE = { level: 1.6, rise: 6, fade: 2.5 }

/** Reads the cue of a crate that waits: asked by its page while the button is hovered or held. */
export const createCrateCue = () => {
  /** Asked while the button is hovered, held or keyed. */
  let asked = false
  let level = 0

  /** The cue is asked while `on`. */
  const cue = (on: boolean) => {
    asked = on
  }

  /** The level of the cue this frame; nothing once the crate no longer waits. */
  const read = (dt: number, waiting: boolean) => {
    const wanted = waiting && asked ? CUE.level : 0

    level = waiting ? level + (wanted - level) * Math.min(1, dt * (wanted ? CUE.rise : CUE.fade)) : 0
    return level
  }

  return { cue, read }
}
