/*
 * The first wave waits at the gate of the kingdom: no zombie comes while a
 * living player still stands outside the walls. Once every one of them has
 * passed, the gate shuts and the wave starts; the gate opens again only when
 * the run is over. A player left outside too long is set down inside, and so
 * is whoever stands there once the gate is shut. Alone or hosting, the machine
 * decides; a guest replays what the host says.
 */
import { GATE_HOLD } from "@/game/data/gate"
import { standInside } from "@/game/run/run-snapshot"
import type { HudUpdate } from "@/shared/types/hud"
import type { SavedGame } from "@/shared/types/saved-game"
import type { Game } from "@/game/core/game"
import { seatOf } from "@/game/net/seats"
import type { Player } from "@/game/entities/player/player"

/** Metres over the ground under which a body stands on it: aboard or under a canopy, a player is far higher. */
const GROUND = 2

export class GateHold {
  /** The waves are due, and the squad is on the ground. */
  #armed = false
  /** The save the waves start from, when a run was taken up again. */
  #save: SavedGame | undefined
  /** Seconds a living player has stood inside while another stood outside. */
  #grace = 0
  /** What the host said of the grace, on a guest: `-1` while none runs. */
  #told = -1
  /** The gate was told to shut: the wave starts on the next frame, the gate first. */
  #due = false
  readonly #game: Game

  constructor(game: Game) {
    this.#game = game
  }

  /** Whether the first wave waits at the gate: from the moment the waves are due until they start. */
  get waiting() {
    return this.#armed && this.#game.progression?.phase === "idle"
  }

  /** The waves are due, and the squad is on the ground: they wait at the gate, `save` in hand. */
  arm(save?: SavedGame) {
    this.#armed = true
    this.#save = save
    this.#grace = 0
    this.#told = -1
    this.#due = false
  }

  /** Nothing waits: the run is over, or another one starts. */
  reset() {
    this.#armed = false
    this.#save = undefined
    this.#grace = 0
    this.#told = -1
    this.#due = false
  }

  /**
   * The seconds before a player outside is set inside, as the host counts
   * them; `-1` while none runs. Published with the run, so that a guest
   * outside is told as much as the host.
   */
  told(): number {
    return this.#grace > 0 ? Math.max(0, GATE_HOLD.grace - this.#grace) : -1
  }

  /** What the host said of the grace: a guest counts nothing of its own. */
  hear(seconds: number) {
    this.#told = Number.isFinite(seconds) ? seconds : -1
  }

  /**
   * What the interface is told: `null` unless the first wave waits and the
   * local player stands outside; then the seconds before they are set inside,
   * `null` while nobody inside waits for them.
   */
  hud(): HudUpdate["gate"] {
    const { player, link } = this.#game

    if (!this.waiting || !player || !this.#outside(player)) return null

    const seconds = link?.role === "guest" ? this.#told : this.told()

    return {
      seconds: seconds < 0 ? null : seconds,
    }
  }

  /**
   * On the machine that decides: shuts the gate once every living player is
   * in, and starts the wave; sets down inside whoever stands outside once it
   * is shut. A guest replays the host's gate and waves.
   */
  update(dt: number) {
    const game = this.#game
    const { progression, player, link } = game

    if (!progression || !player) return
    if (this.#due) {
      this.#due = false
      progression.start(this.#save?.wave)
      return
    }
    if (link?.role === "guest") return

    const waiting = this.waiting

    // The gate is shut and nobody reopens it: whoever stands outside it, on their feet, is set inside.
    if (!waiting) {
      const fixtures = game.world.map?.fixtures

      if (!fixtures) return
      // A run taken up again with a wave on: its gate shuts now, as it would have behind the squad.
      if (progression.phase !== "idle" && progression.phase !== "completed" && fixtures.entranceOpen) game.fixtures?.shutGate()
      if (fixtures.entranceOpen) return

      for (const who of [player, ...(link?.others ?? [])]) if (who.alive && this.#outside(who) && this.#grounded(who)) this.#setInside(who, 0)

      return
    }

    const squad = [player, ...(link?.others ?? [])]
    const living = squad.filter((who) => who.alive)
    const outside = living.filter((who) => this.#outside(who))

    if (!outside.length) return this.#release(squad)
    // Alone outside, nobody waits for them: the grace runs from the first living player inside.
    if (outside.length === living.length) return

    this.#grace += dt
    if (this.#grace >= GATE_HOLD.grace) this.#release(squad)
  }

  /** The gate shuts now, the wave follows on the next frame; whoever stands outside, living or not, is set inside. */
  #release(squad: readonly Player[]) {
    this.#due = true
    this.#grace = 0
    this.#game.fixtures?.shutGate()
    let rank = 0

    for (const who of squad) {
      if (!this.#outside(who)) continue

      this.#setInside(who, rank++)
    }
  }

  /** North of the gate is inside the walls. */
  #outside(who: Player): boolean {
    const gateZ = this.#game.world.map?.fixtures?.gateZ

    return gateZ !== undefined && who.position.z >= gateZ
  }

  /** On their feet: aboard or under a canopy, a player is far over the ground. */
  #grounded(who: Player): boolean {
    const { x, y, z } = who.position

    return y - this.#game.world.heightAt(x, z) < GROUND
  }

  #setInside(who: Player, rank: number) {
    const inside = this.#game.world.map?.resumeInside

    if (!inside) return
    // Another machine owns where its player stands: the host tells it, as it tells one who takes their seat again.
    if (who !== this.#game.player) this.#game.link?.setDown?.(seatOf(who.id), inside)
    standInside(this.#game, who, rank)
  }
}
