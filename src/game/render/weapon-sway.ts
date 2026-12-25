/*
 * The life of a held weapon in first person: it lags behind the look, bobs
 * with the stride, cants into a slide, tucks into a roll, rocks in a crawl
 * and floats through a jump. Visual only.
 */
import type { Player } from '../entities/player/player.ts'

/** How fast the weapon catches up with where it should be. */
const FOLLOW_RATE = 14
/** Radians of lag per radian per second of look, and its ceiling. */
const LOOK_LAG = 0.014
const LOOK_LAG_LIMIT = 0.09
/** Stride: radians of bob per metre walked, and metres of swing. */
const STRIDE = 1.7
const BOB = 0.016
/** Radians of rocking per metre crawled. */
const CRAWL_STRIDE = 4
/** Share of the motion left down the sights. */
const AIMED_SHARE = 0.12

const clamp = (value: number, limit: number) =>
  Math.max(-limit, Math.min(value, limit))

export class WeaponSway {
  x = 0
  y = 0
  pitch = 0
  yaw = 0
  roll = 0
  #phase = 0
  #last: { yaw: number; pitch: number } | null = null

  update(dt: number, player: Player, aiming: boolean) {
    if (dt <= 0) return
    const movement = player.movement
    const last = (this.#last ??= { yaw: player.yaw, pitch: player.pitch })
    const turn = (player.yaw - last.yaw) / dt
    const climb = (player.pitch - last.pitch) / dt
    last.yaw = player.yaw
    last.pitch = player.pitch

    const vx = movement?.velocity?.x ?? 0
    const vz = movement?.velocity?.z ?? 0
    const speed = Math.hypot(vx, vz)
    const side = vx * Math.cos(player.yaw) - vz * Math.sin(player.yaw)
    const sliding = movement?.evade?.kind.startsWith('slide') ?? false
    const grounded = movement?.onGround ?? true
    const evade = movement?.evade
    const rolling = evade?.kind.startsWith('roll') ?? false
    const tuck = rolling
      ? Math.sin((evade!.time / evade!.duration) * Math.PI)
      : 0
    const prone = player.posture === 'prone'
    const stride =
      grounded && !sliding && !rolling && !prone ? Math.min(1, speed / 7) : 0
    this.#phase += dt * speed * (prone ? CRAWL_STRIDE : STRIDE)
    // Elbow after elbow: the weapon rocks from one side to the other.
    const crawl = prone ? Math.sin(this.#phase) * Math.min(1, speed) : 0

    const share = aiming ? AIMED_SHARE : 1
    const follow = 1 - Math.exp(-dt * FOLLOW_RATE)
    const ease = (from: number, to: number) =>
      from + (to * share - from) * follow
    this.x = ease(
      this.x,
      Math.sin(this.#phase) * BOB * stride + crawl * 0.05 - side * 0.0025,
    )
    this.y = ease(
      this.y,
      -Math.abs(Math.cos(this.#phase)) * BOB * stride -
        (sliding ? 0.05 : 0) -
        tuck * 0.14 -
        Math.abs(crawl) * 0.03 -
        clamp((player.vy ?? 0) * 0.006, 0.06),
    )
    this.pitch = ease(
      this.pitch,
      clamp(-climb * LOOK_LAG, LOOK_LAG_LIMIT) - tuck * 0.45,
    )
    this.yaw = ease(this.yaw, clamp(-turn * LOOK_LAG, LOOK_LAG_LIMIT))
    this.roll = ease(
      this.roll,
      (sliding ? 0.3 : 0) +
        tuck * 0.35 +
        crawl * 0.12 -
        side * 0.008 +
        clamp(turn * 0.008, 0.06),
    )
  }
}
