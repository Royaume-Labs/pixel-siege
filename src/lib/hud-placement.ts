import { clamp } from "@/lib/format"

/** A zone on one axis: where its corner stands from the start edge of the scene, its size as drawn, the size of the scene. */
export interface HudAxis {
  offset: number
  size: number
  stage: number
}

/**
 * The share of a zone between the two edges of the scene, on one axis: `0` against the start edge, `100` against the end edge,
 * `50` centred. The room left around the zone is split by that share on any screen, so that the zone stays where the player left it
 * when the window, the screen or the format changes.
 */
export const hudFit = ({ offset, size, stage }: HudAxis): number => {
  const room = stage - size
  return room > 0 ? clamp((offset / room) * 100, 0, 100) : 0
}

/** Where the corner of the zone stands for a share, on a scene of the size given. */
export const hudOffset = (fit: number, size: number, stage: number): number => (clamp(fit, 0, 100) / 100) * Math.max(0, stage - size)
