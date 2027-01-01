/*
 * What moves in the buildings of the map during a run: the doors, the gates
 * and the panes. Alone, the player decides; in a session the host does and the
 * others replay what its snapshots say. A view of the map animates them when
 * one stands, and this system does when none does: never both.
 */
import type { Game } from "@/game/core/game"
import type { Player } from "@/game/entities/player/player"
import type { MapFixtures } from "@/game/world/map-definition"

/** What a beam of a shot tells: where it left and where it ended. */
export interface ShotBeam {
  from: {
    x: number
    y: number
    z: number
  }
  to: {
    x: number
    y: number
    z: number
  }
}

/** What the player may act on, as the interface says it: a door to open or to shut, a gate to lower or to raise. */
export interface FixturePrompt {
  kind: "door" | "gate"
  /** Whether it stands open now. */
  open: boolean
}

export class FixturesSystem {
  readonly #game: Game
  readonly #fixtures: MapFixtures
  /** Whether a view of the map animates the fixtures: it says so once it stands. */
  #drawn = false
  /** The state last applied from the host, so that a snapshot alone does not move a door twice. */
  #replayed = ""
  /** Filled at each ask, never made: the interface copies it at once. */
  readonly #prompt: FixturePrompt = { kind: "door", open: false }

  constructor(game: Game, fixtures: MapFixtures) {
    this.#game = game
    this.#fixtures = fixtures
    // A run starts from the map as built, whatever the last one left open.
    fixtures.apply("", true)
  }

  /** The state of every door, gate and pane, to be kept with a run. */
  state(): string {
    return this.#fixtures.state()
  }

  /** Puts a kept state back, everything already in place. */
  restore(state: string | undefined) {
    this.#replayed = ""
    this.#fixtures.apply(state ?? "", true)
  }

  /** The view of the map took the animation: `update` leaves the fixtures to it from now on. */
  drawn(drawn = true) {
    this.#drawn = drawn
  }

  /** The door or the lever within the player's reach, as the interface shows it, or `null`. Read at once: the answer is reused. */
  prompt(player: Player): FixturePrompt | null {
    const reach = this.#fixtures.near(player.position.x, player.position.z, player.position.y)
    const prompt = this.#prompt

    if (reach?.door) Object.assign(prompt, { kind: "door", open: reach.door.goal === 1 })
    else if (reach?.gate) Object.assign(prompt, { kind: "gate", open: reach.gate.goal === 1 })
    else return null

    return prompt
  }

  /** The action key: alone or hosting, the door swings here; a guest asks the host, which decides. */
  use(player: Player): boolean {
    if (!this.prompt(player)) return false

    if (this.#game.link?.role === "guest") this.#game.link.use?.()
    else this.useOf(player)

    return true
  }

  /** What the use of a player comes to on the machine that decides: the door or the lever within their reach. */
  useOf(player: Player) {
    this.#fixtures.use(player.position.x, player.position.z, player.position.y)
  }

  /** Each beam breaks the first whole pane it meets: on the machine that decides. */
  shoot(beams: readonly ShotBeam[]) {
    for (const { from, to } of beams) {
      const x = to.x - from.x
      const y = to.y - from.y
      const z = to.z - from.z
      const reach = Math.hypot(x, y, z)

      if (reach > 0) this.#fixtures.shoot(from.x, from.y, from.z, x / reach, y / reach, z / reach, reach)
    }
  }

  /** A zombie that walks into a door opens it: on the machine that runs the zombies. */
  push(x: number, z: number) {
    this.#fixtures.push(x, z)
  }

  /** The state the host published, replayed when it changed. */
  replay(state: unknown) {
    if (typeof state !== "string" || state === this.#replayed) return

    this.#replayed = state
    this.#fixtures.apply(state)
  }

  update(dt: number) {
    if (!this.#drawn) this.#fixtures.update(dt)
  }

  /**
   * The squad is in: the gate of the kingdom shuts behind it. Nothing opens
   * it again before the run is over, whoever stands outside: the gate hold
   * sets them inside.
   */
  shutGate() {
    this.#fixtures.setEntrance(false)
  }

  /** The run is over: the gate of the kingdom opens again. */
  dispose() {
    this.#fixtures.setEntrance(true)
  }
}
