import { PLAYER_POSTURES } from "@/game/core/constants"
import type { Player } from "@/game/entities/player/player"

/** Soldier clip standing for each state clip of the game. */
export const SOLDIER_CLIPS: Readonly<Record<string, string>> = Object.freeze({
  "anim-idle-breathing": "idle",
  "anim-idle-crouched": "crouch_idle",
  "anim-idle-prone": "downed",
  "anim-turn-in-place": "walk",
  "anim-run-forward": "run",
  "anim-sprint": "sprint",
  "anim-walk-backward": "walk_backward",
  "anim-run-strafe-left": "strafe_left",
  "anim-run-strafe-right": "strafe_right",
  "anim-crouch-walk": "crouch_walk",
  "anim-crouch-strafe-left": "crouch_walk",
  "anim-crouch-strafe-right": "crouch_walk",
  "anim-crawl-forward": "crawl",
  "anim-crawl-backward": "crawl",
  "anim-crawl-strafe": "crawl",
  "anim-jump-airborne": "jump",
  "anim-jump-descent": "fall",
  "anim-jump-landing": "land",
  "anim-roll-forward": "roll",
  "anim-roll-backward": "roll",
  "anim-slide-glide": "slide",
  "anim-impact-reaction": "hit_front",
  "anim-fall-backward": "death_backward",
  "anim-gesture-fist-bump": "salute",
  "anim-gesture-middle-finger": "dance",
})

/** The player state clip selection reads. */
export type CharacterClipState = Pick<Player, "posture" | "moving" | "grounded" | "vy" | "yaw"> &
  Partial<Pick<Player, "alive" | "hurtT" | "landingTimer" | "gesture">> & {
    movement?: {
      sprinting?: boolean
      evade?: {
        kind: string
        time: number
        duration: number
      } | null
    } | null
  }

/** Body turn towards the side of a slide, in radians. */
export const SLIDE_TURN = 1.25
/** Share of a slide spent turning into it, and out of it. */
const SLIDE_TURN_SHARE = 1 / 6

/** Heading offset of the third-person body during a side slide. */
export const slideTurn = (evade: CharacterClipState["movement"]) => {
  const slide = evade?.evade
  // Only the side slides turn the body: the other goes where it looks.
  if (!slide?.kind.startsWith("slide-")) return 0

  const progress = slide.time / slide.duration
  const ease = Math.min(1, progress / SLIDE_TURN_SHARE, (1 - progress) / SLIDE_TURN_SHARE)
  return (slide.kind === "slide-left" ? 1 : -1) * SLIDE_TURN * ease
}

/** Intention below this share of a direction does not pick a sideways gait. */
const STRAFE_THRESHOLD = 0.1

/**
 * Gait direction of a moving player, from its velocity in its own frame:
 * `forward`, `backward`, `left` or `right`. Forward wins on diagonals.
 */
const gaitDirection = (
  { yaw }: Pick<Player, "yaw">,
  velocity: {
    x: number
    z: number
  },
) => {
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  const forward = -velocity.x * sin - velocity.z * cos
  const right = velocity.x * cos - velocity.z * sin

  if (Math.abs(forward) >= Math.abs(right) - STRAFE_THRESHOLD) {
    return forward < 0 ? "backward" : "forward"
  }

  return right < 0 ? "left" : "right"
}

// Upright gaits run; sprinting forward swaps in `anim-sprint`.
const STANDING_GAITS = Object.freeze({
  forward: "anim-run-forward",
  backward: "anim-walk-backward",
  left: "anim-run-strafe-left",
  right: "anim-run-strafe-right",
})
const CROUCHED_GAITS = Object.freeze({
  forward: "anim-crouch-walk",
  backward: "anim-crouch-walk",
  left: "anim-crouch-strafe-left",
  right: "anim-crouch-strafe-right",
})
const PRONE_GAITS = Object.freeze({ forward: "anim-crawl-forward", backward: "anim-crawl-backward", left: "anim-crawl-strafe", right: "anim-crawl-strafe" })

/**
 * Clip the third-person representation plays for a player state.
 *
 * @param [velocity] Ground velocity in m/s.
 */
export const selectCharacterClip = (
  player: CharacterClipState,
  velocity: {
    x: number
    z: number
  } = { x: 0, z: 0 },
): {
  name: string
  loop: boolean
} => {
  const { posture, moving, grounded } = player
  const loop = (name: string) => ({ name, loop: true })
  const once = (name: string) => ({ name, loop: false })

  if (player.alive === false) return once("anim-fall-backward")

  const evade = player.movement?.evade?.kind

  if (evade) {
    return evade.startsWith("roll") ? once(`anim-${evade}`) : loop("anim-slide-glide")
  }
  // Standing still, what happens to the body shows before its idle.
  if (!moving && grounded && posture === PLAYER_POSTURES.STANDING) {
    if (player.gesture) return once(player.gesture.clip)
    if ((player.hurtT ?? 0) > 0) return once("anim-impact-reaction")
    if ((player.landingTimer ?? 0) > 0) return once("anim-jump-landing")
  }

  switch (posture) {
    case PLAYER_POSTURES.CROUCHED:
      return loop(moving ? CROUCHED_GAITS[gaitDirection(player, velocity)] : "anim-idle-crouched")
    case PLAYER_POSTURES.PRONE:
      return loop(moving ? PRONE_GAITS[gaitDirection(player, velocity)] : "anim-idle-prone")
    case PLAYER_POSTURES.SLIDING:
      return loop("anim-slide-glide")
    case PLAYER_POSTURES.ROLLING:
      return once("anim-roll-forward")
    default:
      if (!grounded) {
        return player.vy > 0 ? loop("anim-jump-airborne") : once("anim-jump-descent")
      }
      if (!moving) return loop("anim-idle-breathing")

      {
        const gait = gaitDirection(player, velocity)
        return loop(gait === "forward" && player.movement?.sprinting ? "anim-sprint" : STANDING_GAITS[gait])
      }
  }
}
