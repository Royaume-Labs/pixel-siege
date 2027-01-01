/*
 * The arrival by air of a run: aboard, in the air, then on foot until everyone
 * is down and the first wave starts.
 */
import type { HudUpdate } from "@/shared/types/hud"
import type { SavedGame } from "@/shared/types/saved-game"
import { clamp } from "@/shared/utils/math"
import type { RunOptions } from "@/game/core/game-options"
import type { Game } from "@/game/core/game"
import { BRIEFING, DROP } from "@/game/data/drop"
import { PLAYER_LOOK, PLAYER_VIEWS } from "@/game/entities/player/player-state"
import { DropView } from "@/game/render/drop-view"
import { seatOf } from "@/game/net/seats"
import { ASK_GRACE, DropSystem } from "@/game/systems/drop/drop-system"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { standInside } from "@/game/run/run-snapshot"

export class Arrival {
  /** Under way, then kept until the run ends. */
  drop: DropSystem | null = null
  view: DropView | null = null
  /** The squad is down: the run goes on without it. */
  done = false
  /** The waves start once everyone has landed. */
  wavesDue: { save?: SavedGame } | null = null
  readonly #game: Game
  #look = { yaw: 0, pitch: 0 }
  readonly #lookDelta = { x: 0, y: 0 }
  #seen = { light: "", stage: "", flare: false, low: false, out: false }
  /** Stands and jumps asked before the light allowed them, by seat. */
  readonly #asks = new Map<
    number,
    {
      action: "stand" | "jump"
      left: number
    }
  >()

  constructor(game: Game) {
    this.#game = game
  }

  /** Whether the squad is still aboard, in the air or gathering. */
  get underway() {
    return this.drop !== null && !this.done
  }

  /** Stand up or jump, whichever is offered. */
  act() {
    const drop = this.drop

    if (!drop) return

    const asked = drop.prompt(drop.localId)

    if (!asked) return

    if (this.#game.link?.role === "guest") {
      this.#game.link.ask?.(asked)
    } else {
      this.ask(drop.localId, asked)
    }
  }

  /** Skip the arrival, or vote to in a session. */
  skip() {
    const drop = this.drop

    if (!drop?.skippable || this.done) return

    if (this.#game.link?.role === "guest") this.#game.link.ask?.("skip")
    else this.ask(drop.localId, "skip")
  }

  arm(seed: string, drop: RunOptions["drop"]) {
    if (!drop || !this.#game.onMap || !this.#game.player) return

    const session = this.#game.session
    // Who joins a run already under way starts on the ground, inside the walls: the gate is shut behind the squad.
    if (session?.takeUnderway()) return standInside(this.#game, this.#game.player)

    const online = Boolean(session?.code && session.code !== "LOCAL")
    const { x, z } = this.#game.player.position
    this.drop = new DropSystem({
      mode: online ? "online" : "solo",
      seed,
      localId: online ? session!.id : 0,
      skippable: drop.skippable,
      zone: { x, y: this.#game.world.heightAt(x, z), z },
      authoritative: this.#game.link?.role !== "guest",
    })
    this.#look = { yaw: 0, pitch: 0 }
    this.#seen = { light: "red", stage: "", flare: false, low: false, out: false }

    if (!this.#game.modelFactory || !this.#game.sceneManager) return

    const world = this.#game.world
    const view = new DropView({
      modelFactory: this.#game.modelFactory,
      quality: this.#game.quality,
      system: this.drop,
      heightAt: (ax, az) => world.heightAt(ax, az),
      freeAt: (x, z) => !world.collideCircle({ x, z }, 0.6, world.heightAt(x, z), 2).hit,
    })
    this.view = view
    this.#game.sceneManager.add(view.group)
    void view.load().catch((error) => {
      this.#game.views.characterLoadError = error
    })
  }

  ask(from: number, action: "stand" | "jump" | "skip") {
    const drop = this.drop

    if (!drop) return

    drop.add(from)
    if (action === "skip") drop.vote(from)
    // Their clock runs a little ahead of ours: kept until the light allows it.
    else if (!this.#do(from, action)) this.#asks.set(from, { action, left: ASK_GRACE })
  }

  #do(from: number, action: "stand" | "jump") {
    const drop = this.drop!

    return action === "stand" ? drop.stand(from) : drop.jump(from)
  }

  /** What was asked a little early is done as soon as it can be. */
  #serveAsks(dt: number) {
    for (const [id, ask] of this.#asks) {
      if (this.#do(id, ask.action) || (ask.left -= dt) <= 0) this.#asks.delete(id)
    }
  }

  /** Aboard and in the air: nobody walks, shoots or is attacked yet. */
  update(dt: number) {
    const drop = this.drop!
    const player = this.#game.player!
    const views = this.#game.views
    // The clock waits for the models and for the map, or the first scene would be missed; the session does not: the others follow this clock, or the host's.
    if ((this.view && !this.view.loaded) || (views.worldReady && !views.worldShown)) {
      this.#game.link?.update(dt)
      return
    }

    const others = this.#game.link?.others ?? []

    for (const other of others) drop.add(seatOf(other.id))

    if (drop.authoritative && this.#game.link) {
      for (const id of drop.jumpers.keys()) {
        if (id !== drop.localId && !others.some((o) => seatOf(o.id) === id)) {
          drop.remove(id)
          this.#asks.delete(id)
        }
      }
    }

    drop.update(dt)
    this.#serveAsks(dt)

    const input = this.#game.input
    const was = drop.grounded

    if (!was) {
      const delta = input.consumeLook(this.#lookDelta)

      if (delta) {
        const look = this.#look
        look.yaw -= delta.x * PLAYER_LOOK.sensitivity
        look.pitch = clamp(look.pitch - delta.y * PLAYER_LOOK.sensitivity, -1.2, 1.2)
      }

      if (input.wasPressed(INPUT_ACTIONS.JUMP)) {
        this.act()
      } else if (input.wasPressed(INPUT_ACTIONS.INTERACT)) {
        this.skip()
      }
    }

    const { stage } = drop.stage(drop.localId)

    // Under the canopy the view is the player's, switched by its key as on the ground.
    if ((stage === "canopy" || stage === "landing") && input.wasPressed(INPUT_ACTIONS.TOGGLE_VIEW)) this.#game.toggleView()

    if (stage === "canopy" && input) {
      const held = (action: string) => (input.isDown(action) ? 1 : 0)
      const side = held(INPUT_ACTIONS.RIGHT) - held(INPUT_ACTIONS.LEFT)
      const ahead = held(INPUT_ACTIONS.FORWARD) - held(INPUT_ACTIONS.BACKWARD)
      // The canopy flies one way, north: looking around does not turn it. The
      // camera hangs the other way round, so ahead is towards it.
      drop.steerBy(-side, ahead, dt)
    }

    this.#moveAboard()
    this.#game.link?.update(dt)

    if (!this.#game.player || !this.drop) return

    this.#game.teammates.hide()

    if (drop.grounded) this.#walk(dt)
    // The look travels with the pose; the skins are the server's word.
    const { skins } = this.#game
    this.view?.update(
      dt,
      [
        { id: drop.localId, position: player.position, look: player.look, skins },
        ...others.map((o) => ({ id: seatOf(o.id), position: o.position, look: o.look, skins: this.#game.session?.skinsOf(seatOf(o.id)) })),
      ],
      this.#look,
      this.#game.cameraManager!.camera,
      player.view === PLAYER_VIEWS.FIRST_PERSON,
    )
    const flying = !drop.grounded
    if (this.#game.views.character) this.#game.views.character.group.visible = !flying
    if (this.#game.views.weapon) this.#game.views.weapon.group.visible = !flying
    this.#game.views.updateSurroundings()
    // The mist would hide the land from that high.
    if (flying && this.#game.renderer?.fog) this.#game.renderer.fog.density *= 0.3
    this.#game.sound.update(dt)
    this.#sound()
    this.#lowVision()

    const since = drop.sinceLanded
    if (drop.skipped) this.#end()
    else if (since !== null && drop.grounded && since >= DROP.wavesAfter) {
      this.#end()
    }
    if (this.#game.player) this.#game.updateHud(dt)
  }

  /** The goggles come off by themselves near the ground, once. */
  #lowVision() {
    const drop = this.drop!
    const player = this.#game.player!

    if (this.#seen.low) return

    const { stage } = drop.stage(drop.localId)

    if (stage !== "canopy" && stage !== "landing" && stage !== "landed") return

    const { x, y, z } = player.position

    if (y - this.#game.world.heightAt(x, z) > DROP.lowAltitude) return

    this.#seen.low = true
    this.#game.nightVision = false
  }

  /** Where the others see the local player, and where they land. */
  #moveAboard() {
    const drop = this.drop!
    const player = this.#game.player!

    if (drop.grounded) return

    const { x, z } = drop.target()
    const air = drop.airPosition(this.#game.world.heightAt(x, z))
    const at = air ?? drop.aircraft()
    player.position.x = at.x
    player.position.y = at.y
    player.position.z = at.z
  }

  /** Down before the others: the player walks while they still fall. */
  #walk(dt: number) {
    const player = this.#game.player!

    if (!this.#seen.stage.startsWith("walk")) {
      this.#seen.stage = "walk"
      this.#putDown()
    }

    this.#game.movementSystem?.update(dt)
    this.#game.cameraController?.update(dt, player)
    this.#game.views.character?.update?.(dt, player)
    this.#game.views.weapon?.update(dt, player, this.#game.views.weaponState, this.#game.cameraManager?.camera)
  }

  /** Free ground by the flare, facing it. */
  #putDown() {
    const drop = this.drop!
    const player = this.#game.player!
    const target = drop.target()
    let { x, z } = target

    for (let step = 0; step < 60; step++) {
      const angle = step * 2.4
      const radius = step * 0.8
      x = target.x + Math.cos(angle) * radius
      z = target.z + Math.sin(angle) * radius
      const y = this.#game.world.heightAt(x, z)

      if (!this.#game.world.collideCircle({ x, z }, 0.6, y, 2).hit) break
    }

    player.position.x = x
    player.position.z = z
    player.position.y = this.#game.world.heightAt(x, z)
    // Where the player likes to stand: the eyes or behind the shoulder.
    player.setViewMode(this.#game.viewMode)
    player.yaw = Math.atan2(x - drop.zone.x, z - drop.zone.z)
    player.pitch = 0
  }

  #end() {
    const drop = this.drop!
    // Skipped: nobody walked down, everyone is put there.
    if (!this.#seen.stage.startsWith("walk")) this.#putDown()
    this.done = true
    // Skipped before the ground: the goggles stay off.
    if (!this.#seen.low) this.#game.nightVision = false
    // The crowd seen from the air near the squad becomes the first zombies.
    const squad = [this.#game.player!, ...(this.#game.link?.others ?? [])]
    const spots = drop.skipped
      ? []
      : (this.view?.hordeNear(this.#game.player!.position, 12, 45) ?? [])
          .filter(({ x, z }) => squad.every(({ position }) => Math.hypot(position.x - x, position.z - z) >= 12))
          .slice(0, 24)
    // Whoever joins from now on starts on the ground.
    drop.skip()
    this.view?.clear()
    this.#game.cameraController?.reset()
    const due = this.wavesDue
    this.wavesDue = null

    if (!due) return

    this.#game.startWaves(due.save)
    // A run taken up from a save brings its own zombies: the crowd below adds none.
    if (!due.save?.state) this.#game.progression?.surge(spots)
  }

  /** The sounds of the arrival. */
  #sound() {
    const drop = this.drop!
    const { audio } = this.#game

    if (!audio) return

    const seen = this.#seen
    const { stage } = drop.stage(drop.localId)
    const aboard = ["seated", "standing", "queued", "running"].includes(stage)
    const solo = drop.mode === "solo"
    audio.bed("rotor", solo && aboard ? 0.8 : 0)
    audio.bed("airplane", !solo && aboard ? 0.8 : 0)
    audio.bed("freefall", stage === "freefall" ? 1 : stage === "canopy" ? 0.3 : 0)

    if (drop.cabinTime < 0) return
    // The frame the player leaves the door, asked or pushed: the music lands on it.
    if (!seen.out && stage === "exiting") {
      seen.out = true
      this.#game.events.emit("drop-jumped")
    }

    if (drop.light !== seen.light) {
      seen.light = drop.light
      audio.play("drop-light")
      if (drop.light === "orange") audio.play("drop-door")
      // Eyes are needed from here on.
      if (drop.light !== "red") this.#game.nightVision = true
    }

    if (!seen.flare && drop.cabinTime >= DROP[drop.mode].flare) {
      seen.flare = true
      audio.play("drop-radio")
    }

    if (!seen.stage.startsWith("walk") && stage !== seen.stage) {
      seen.stage = stage
      if (stage === "exiting") audio.play("drop-jump")
      if (stage === "canopy") audio.play("drop-chute")
      if (stage === "landing") audio.play("drop-land")
    }
  }

  hud(): HudUpdate["drop"] {
    const drop = this.drop

    if (!drop || this.done) return null

    const { stage } = drop.stage(drop.localId)
    const opening = drop.cabinTime < 0
    return {
      mode: drop.mode,
      stage,
      opening,
      light: drop.light,
      countdown: Math.ceil(drop.countdown),
      prompt: drop.prompt(drop.localId),
      line: opening ? (BRIEFING[Math.floor((drop.time / drop.opening) * BRIEFING.length)] ?? null) : null,
      flare: drop.cabinTime >= DROP[drop.mode].flare && drop.cabinTime < DROP[drop.mode].flare + 4,
      jumpOrder: drop.mode === "solo" && drop.light === "green" && stage === "seated",
      fade: this.view?.fade ?? 0,
      skip: drop.skippable ? { votes: drop.votes.size, players: drop.jumpers.size } : null,
    }
  }

  reset() {
    this.view?.dispose()
    this.view = null
    this.drop = null
    this.wavesDue = null
    this.done = false
  }
}
