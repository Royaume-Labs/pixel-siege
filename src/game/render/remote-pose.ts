/*
 * The pose of a player on another machine: the snapshots say where they
 * stand a few times a second, while the frames draw them far more often.
 * This carries the drawn pose from one snapshot to the next, so the body
 * glides instead of stepping. Visual only.
 */
import type { Player } from '@/game/entities/player/player'

/** Share of the gap to the last snapshot closed each second. */
const FOLLOW_RATE = 12
/** A gap no stride covers: the body is placed there at once. */
const SNAP_DISTANCE = 4

/** Radians from `from` to `to`, by the shortest way around the circle. */
const shortestTurn = (from: number, to: number) => {
  const full = Math.PI * 2
  const gap = (to - from) % full

  return gap > Math.PI ? gap - full : gap < -Math.PI ? gap + full : gap
}

/** Where a remote player is drawn, brought smoothly to where they stand. */
export class RemotePose {
  #x = 0
  #y = 0
  #z = 0
  #yaw = 0
  #seen = false

  /**
   * Writes into `out` where to draw the player this frame: the last place
   * drawn, brought nearer to where they stand.
   */
  update(
    dt: number,
    player: Player,
    out: {
      x: number
      y: number
      z: number
      yaw: number
    },
  ) {
    if (!this.#seen) {
      this.#seen = true
      this.#x = player.position.x
      this.#y = player.position.y
      this.#z = player.position.z
      this.#yaw = player.yaw
    } else if (dt > 0) {
      // A respawn or a restore: the body does not cross the kingdom on foot.
      const k =
        Math.hypot(player.position.x - this.#x, player.position.y - this.#y, player.position.z - this.#z) > SNAP_DISTANCE ? 1 : 1 - Math.exp(-dt * FOLLOW_RATE)

      this.#x += (player.position.x - this.#x) * k
      this.#y += (player.position.y - this.#y) * k
      this.#z += (player.position.z - this.#z) * k
      this.#yaw += shortestTurn(this.#yaw, player.yaw) * k
    }

    out.x = this.#x
    out.y = this.#y
    out.z = this.#z
    out.yaw = this.#yaw
    return out
  }
}
