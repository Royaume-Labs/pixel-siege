import type { SavedGame, SavedKit } from "@/shared/types/saved-game"
import { GAME_STATES } from "@/game/core/constants"
import type { Game } from "@/game/core/game"
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from "@/game/data/shot-effects"
import type { SoundDefinition } from "@/game/data/sounds"
import { attachmentsKey, type AttachmentLoadout } from "@/game/weapons/attachments"
import { shotSound } from "@/game/weapons/attachment-sounds"
import { captureRun, parkedPlayer, placePlayer, type Checkpoint, type Parked } from "@/game/systems/multiplayer/checkpoint"
import type { LinkContext } from "@/game/systems/multiplayer/context"
import { createGuestLink } from "@/game/systems/multiplayer/guest-link"
import { createHostLink } from "@/game/systems/multiplayer/host-link"
import { kitOf } from "@/game/systems/multiplayer/kit"
import { restoreKit } from "@/game/run/kit"
import { waveAnnouncement } from "@/game/run/run-events"
import { fitsTheMap, respawnWave, safeStandOf, snapshotOf, takeUpOnAnotherMap, takeUpRun } from "@/game/run/run-snapshot"
import { fromCheckpoint, restoreRun, restoreRunElsewhere, runPartsOf } from "@/game/run/restore"

/** The players of a session: their link, their saves, their places. */
export class Squad {
  readonly #game: Game
  /** Kits of a resumed game that nobody has taken back yet. */
  #waitingKits: SavedKit[] = []
  /** Players who left the session, by seat. */
  #parked = new Map<number, Parked>()
  #stopTakeOver: (() => void) | null = null
  /** The sound of a shot as the sender's attachments make it, by weapon and loadout: derived once. */
  readonly #shots = new Map<string, SoundDefinition | undefined>()

  constructor(game: Game) {
    this.#game = game
  }

  /** The sound of the shot of `weapon` carrying `attachments`, as another machine says it fires. */
  #shotOf(weapon: string, attachments: AttachmentLoadout): SoundDefinition | undefined {
    const key = `${weapon}:${attachmentsKey(attachments)}`
    let sound = this.#shots.get(key)

    if (sound === undefined && !this.#shots.has(key)) {
      sound = shotSound(weapon, attachments)
      this.#shots.set(key, sound)
    }

    return sound
  }

  /** Plays the run with the others of its session, if it has one. */
  join() {
    const { session } = this.#game

    if (!session?.code || session.code === "LOCAL") return

    const context: LinkContext = {
      gunfire: ({ weapon, attachments, aim, beams, particles }) => {
        // Sent by another machine: only lists are drawn, and short ones.
        if (!Array.isArray(beams) || !Array.isArray(particles)) return

        const from = beams[0]?.from ?? particles[0]

        if (from && [from.x, from.y, from.z].every(Number.isFinite)) {
          this.#game.audio?.weapon(this.#shotOf(weapon, attachments ?? {}), `shot-${weapon}`, from, 0.8)
        }

        // The host alone decides of the glass a shot breaks: its own, or a guest's as it hears of it.
        if (session.isHost) this.#game.fixtures?.shoot(beams)

        this.#game.views.remoteShots?.fire({
          effects: { ...(SHOT_EFFECTS[weapon] ?? DEFAULT_SHOT_EFFECTS), casing: null },
          aim,
          beams: beams.slice(0, 64),
          particles: particles.slice(0, 64),
        })
      },
      ghostRound: (round) => {
        const { x, y, z } = round ?? {}

        if (![x, y, z].every(Number.isFinite)) return

        const ghost = this.#game.ghostRounds?.spawn({
          ...round,
          damage: 0,
          payloads: [],
          source: null,
        })
        if (ghost) ghost.ghost = true
      },
      boom: (x, y, z, radius) => this.#game.views.explosions?.boom(x, y, z, radius),
      session,
      events: this.#game.events,
      player: this.#game.player!,
      world: this.#game.world,
      weapons: this.#game.weaponRegistry,
      enemies: () => this.#game.enemySystem!,
      progression: () => this.#game.progression!,
      loot: () => this.#game.loot!,
      ground: () => this.#game.groundWeapons,
      drop: () => this.#game.arrival.drop,
      dropAction: (from, action) => this.#game.arrival.ask(from, action),
      use: (who) => this.#game.fixtures?.useOf(who),
      fixturesState: () => this.#game.fixtures?.state() ?? "",
      replay: (state) => this.#game.fixtures?.replay(state),
      gateSeconds: () => this.#game.gateHold.told(),
      gateSecondsOf: (seconds) => this.#game.gateHold.hear(seconds),
      rejoin: (id) => {
        const place = this.#parked.get(id) ?? null
        this.#parked.delete(id)
        const kit = place ? place.kit : (this.#waitingKits.shift() ?? null)
        return place || kit ? { kit, place } : null
      },
      restore: ({ kit, place }) => {
        if (kit) restoreKit(this.#game, kit)
        if (place) placePlayer(this.#game.player!, place)
      },
      park: (id, parked) => this.#parked.set(id, parked),
      checkpoint: (others) => {
        const { player, progression } = this.#game

        if (!player || !progression || progression.phase === "idle") return null

        const map = this.#game.world.map

        return {
          ...captureRun(
            runPartsOf(this.#game),
            this.#game.difficulty.id,
            [...this.#parked, ...others, [session.id, parkedPlayer(player)]],
            map ? { id: map.id, version: map.version } : undefined,
          ),
          paused: this.#game.link?.frozen() ?? false,
        }
      },
      end: () => {
        this.#game.publishHud()
        // A menu may be open over the run.
        this.#game.applyState(GAME_STATES.PLAYING)
        this.#game.endRun()
      },
    }
    this.#game.link = session.isHost ? createHostLink(context) : createGuestLink(context)
    this.#stopTakeOver = session.receive((message) => {
      if (message.type === "promoted") this.#takeOver(context, message.present)
    })
  }

  /**
   * The run as it stands, whole, to resume it later: `null` when not the
   * host's, and in a session, whose game the server holds and lists itself.
   */
  save(): SavedGame | null {
    const { player, progression, session } = this.#game
    const online = Boolean(session?.code && session.code !== "LOCAL")

    if (!player || !progression || progression.phase === "idle" || online) return null
    if (this.#game.link?.role === "guest") return null

    return {
      seed: this.#game.seed,
      difficulty: this.#game.difficulty.id,
      wave: progression.wave,
      score: progression.score,
      kills: this.#game.enemySystem?.kills ?? 0,
      ...kitOf(player),
      state: snapshotOf(this.#game),
    }
  }

  /** The first player back finds the run as it froze. */
  resume(saved: Checkpoint) {
    this.#restore(saved, (players) => new Map(players))
    this.#game.progression!.reoffer()
  }

  /**
   * Puts the run of a checkpoint back. Kept on this map, it stands as it
   * froze; kept on another map, or on another version of it, the wave and what
   * each player carried go on, and everybody is set down inside the walls.
   */
  #restore(saved: Checkpoint, park: (players: [number, Parked][]) => Map<number, Parked>) {
    const game = this.#game
    const { player } = game
    const run = runPartsOf(game)
    const kept = fromCheckpoint(game.weaponRegistry, saved)

    if (fitsTheMap(game.world.map, saved.map)) {
      restoreRun(run, kept)
      this.#parked = park(saved.players)
    } else {
      const at = safeStandOf(game, saved.progression.phase)
      const y = game.world.heightAt(at.x, at.z)

      respawnWave(game, restoreRunElsewhere(run, kept, saved.players.length))
      this.#parked = new Map([...park(saved.players)].map(([id, parked]) => [id, { ...parked, x: at.x, y, z: at.z }]))
    }

    const seat = game.session!.id
    const own = this.#parked.get(seat)
    this.#parked.delete(seat)

    if (own) {
      if (own.kit) restoreKit(game, own.kit)
      placePlayer(player!, own)
    }
  }

  /** The host left: this machine goes on with the run for everyone. */
  #takeOver(context: LinkContext, present: readonly number[]) {
    const { link, progression, session, arrival } = this.#game
    const saved = session?.takeCheckpoint() as Checkpoint | undefined

    if (link?.role !== "guest" || !progression) return

    link.dispose()
    this.#game.loot!.requests = null

    if (saved) this.#restore(saved, (players) => new Map(players.filter(([id]) => !present.includes(id))))

    this.#game.link = createHostLink(context)
    progression.skipChoice()
    // Left before the first wave: the arrival goes on, and then the waves.
    if (arrival.drop && arrival.underway) {
      arrival.drop.authoritative = true
      arrival.wavesDue = {}
    } else if (!saved) this.#game.startWaves()
  }

  restore(save: SavedGame) {
    restoreKit(this.#game, save, save.state?.player.held)
    this.#waitingKits = [...(save.guests ?? [])]
    this.#game.progression!.score = save.score
    if (this.#game.enemySystem) this.#game.enemySystem.kills = save.kills ?? 0
  }

  /** A run saved whole goes on from where it was left; one kept on another map, from a safe stand on this one. */
  takeUp(save: SavedGame) {
    const game = this.#game
    const { progression } = game
    const state = save.state!
    const kills = save.kills ?? 0

    this.restore(save)
    if (fitsTheMap(game.world.map, state.map)) takeUpRun(game, state, kills)
    else takeUpOnAnotherMap(game, state, safeStandOf(game, state.progression.phase), kills)
    // Left at the mods: the same ones are offered again, or the break starts once none is left to offer.
    if (progression!.phase === "choosing" && !progression!.offer.length) progression!.skipChoice()
    // Back in the middle of a wave, said as its start was; left at the mods or in the break, the next wave says itself.
    if (progression!.phase === "fighting") game.announcement = waveAnnouncement(progression!.wave)
    game.publishHud()
    if (progression!.phase === "choosing") game.openMods()
  }

  /** Nobody is waited for at the start of a run. */
  clear() {
    this.#waitingKits = []
    this.#parked.clear()
  }

  leave() {
    this.#stopTakeOver?.()
    this.#stopTakeOver = null
    this.#game.link?.dispose()
    this.#game.link = null
  }
}
