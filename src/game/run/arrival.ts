/*
 * The arrival by air of a run: aboard, in the air, then on foot until everyone
 * is down and the first wave starts.
 */
import type { HudUpdate } from '../../shared/types/hud.ts'
import type { SavedGame } from '../../shared/types/saved-game.ts'
import { clamp } from '../../shared/utils/math.ts'
import type { RunOptions } from '../core/game-options.ts'
import type { Game } from '../core/game.ts'
import { BRIEFING, DROP } from '../data/drop.ts'
import { BASE_ZOMBIE } from '../data/zombies/spawn-rules.ts'
import { PLAYER_LOOK, PLAYER_VIEWS } from '../entities/player/player-state.ts'
import { DROP_HEAD_TURN } from '../render/drop-camera.ts'
import { DropView } from '../render/drop-view.ts'
import { DropSystem } from '../systems/drop/drop-system.ts'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.ts'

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
  readonly #skips = new Set<number>()
  #seen = { light: '', stage: '', flare: false, low: false, out: false }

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

    if (this.#game.link?.role === 'guest') {
      this.#game.link.ask?.(asked)
    } else {
      this.ask(drop.localId, asked)
    }
  }

  /** Skip the arrival, or vote to in a session. */
  skip() {
    const drop = this.drop

    if (!drop?.skippable || this.done) return

    if (this.#game.link?.role === 'guest') this.#game.link.ask?.('skip')
    else this.ask(drop.localId, 'skip')
  }

  arm(seed: string, drop: RunOptions['drop']) {
    if (!drop || !this.#game.world?.kingdom || !this.#game.player) return

    const session = this.#game.session
    // Who joins a run already under way starts on the ground.
    if (session?.takeUnderway()) return

    const online = Boolean(session?.code && session.code !== 'LOCAL')
    const { x, z } = this.#game.player.position
    this.drop = new DropSystem({
      mode: online ? 'online' : 'solo',
      seed,
      localId: online ? session!.id : 0,
      skippable: drop.skippable,
      zone: { x, y: this.#game.world.heightAt(x, z), z },
      authoritative: this.#game.link?.role !== 'guest',
    })
    this.#skips.clear()
    this.#look = { yaw: 0, pitch: 0 }
    this.#seen = { light: 'red', stage: '', flare: false, low: false, out: false }

    if (!this.#game.modelFactory || !this.#game.sceneManager) return

    const world = this.#game.world
    const zombies = this.#game.views.modelsOf('enemies')
    const view = new DropView({
      modelFactory: this.#game.modelFactory,
      zombie: zombies && (() => zombies(BASE_ZOMBIE)),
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

  ask(from: number, action: 'stand' | 'jump' | 'skip') {
    const drop = this.drop

    if (!drop) return

    drop.add(from)
    if (action === 'stand') drop.stand(from)
    else if (action === 'jump') drop.jump(from)
    else {
      this.#skips.add(from)
      const everyone = [...drop.jumpers.keys()]
      if (everyone.every((id) => this.#skips.has(id))) drop.skip()
    }
  }

  /** Aboard and in the air: nobody walks, shoots or is attacked yet. */
  update(dt: number) {
    const drop = this.drop!
    const player = this.#game.player!
    // The clock waits for the models, or the first scene would be missed.
    if (this.view && !this.view.loaded) return

    const others = this.#game.link?.others ?? []

    for (const other of others) drop.add(other.id - 1)

    if (drop.authoritative && this.#game.link) {
      for (const id of drop.jumpers.keys()) {
        if (id !== drop.localId && !others.some((o) => o.id - 1 === id)) {
          drop.remove(id)
        }
      }
    }

    drop.update(dt)

    const input = this.#game.input
    const was = drop.grounded

    if (!was) {
      const delta = input?.consumeLook?.(this.#lookDelta)

      if (delta) {
        const look = this.#look
        look.yaw -= delta.x * PLAYER_LOOK.sensitivity
        look.pitch = clamp(look.pitch - delta.y * PLAYER_LOOK.sensitivity, -1.2, 1.2)
      }

      if (input?.wasPressed?.(INPUT_ACTIONS.JUMP)) {
        this.act()
      } else if (input?.wasPressed?.(INPUT_ACTIONS.INTERACT)) {
        this.skip()
      }
    }

    const { stage } = drop.stage(drop.localId)

    if (stage === 'canopy' || stage === 'landing') {
      // Kept there, or looking back would have to be undone.
      const look = this.#look
      look.yaw = clamp(look.yaw, -DROP_HEAD_TURN, DROP_HEAD_TURN)
    }

    if (stage === 'canopy' && input) {
      const held = (action: string) => (input.isDown?.(action) ? 1 : 0)
      const side = held(INPUT_ACTIONS.RIGHT) - held(INPUT_ACTIONS.LEFT)
      const ahead = held(INPUT_ACTIONS.FORWARD) - held(INPUT_ACTIONS.BACKWARD)
      const yaw = this.#look.yaw
      drop.steerBy(side * Math.cos(yaw) - ahead * Math.sin(yaw), -side * Math.sin(yaw) - ahead * Math.cos(yaw), dt)
    }

    this.#moveAboard()
    this.#game.link?.update(dt)

    if (!this.#game.player || !this.drop) return

    this.#game.teammates.hide()

    if (drop.grounded) this.#walk(dt)
    this.view?.update(
      dt,
      [{ id: drop.localId, position: player.position, look: player.look }, ...others.map((o) => ({ id: o.id - 1, position: o.position, look: o.look }))],
      this.#look,
      this.#game.cameraManager!.camera,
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

    if (stage !== 'canopy' && stage !== 'landing' && stage !== 'landed') return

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

    if (!this.#seen.stage.startsWith('walk')) {
      this.#seen.stage = 'walk'
      this.#putDown()
    }

    this.#game.movementSystem?.update(dt)
    this.#game.cameraController?.update?.(dt, player)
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
    player.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    player.yaw = Math.atan2(x - drop.zone.x, z - drop.zone.z)
    player.pitch = 0
  }

  #end() {
    const drop = this.drop!
    // Skipped: nobody walked down, everyone is put there.
    if (!this.#seen.stage.startsWith('walk')) this.#putDown()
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
    this.#game.cameraController?.reset?.()
    const due = this.wavesDue
    this.wavesDue = null

    if (!due) return

    this.#game.startWaves(due.save)
    this.#game.progression?.surge(spots)
  }

  /** The sounds of the arrival. */
  #sound() {
    const drop = this.drop!
    const { audio } = this.#game

    if (!audio) return

    const seen = this.#seen
    const { stage } = drop.stage(drop.localId)
    const aboard = ['seated', 'standing', 'queued', 'running'].includes(stage)
    const solo = drop.mode === 'solo'
    audio.bed('rotor', solo && aboard ? 0.8 : 0)
    audio.bed('airplane', !solo && aboard ? 0.8 : 0)
    audio.bed('freefall', stage === 'freefall' ? 1 : stage === 'canopy' ? 0.3 : 0)

    if (drop.cabinTime < 0) return
    // The frame the player leaves the door, asked or pushed: the music lands on it.
    if (!seen.out && stage === 'exiting') {
      seen.out = true
      this.#game.events.emit('drop-jumped')
    }

    if (drop.light !== seen.light) {
      seen.light = drop.light
      audio.play('drop-light')
      if (drop.light === 'orange') audio.play('drop-door')
      // Eyes are needed from here on.
      if (drop.light !== 'red') this.#game.nightVision = true
    }

    if (!seen.flare && drop.cabinTime >= DROP[drop.mode].flare) {
      seen.flare = true
      audio.play('drop-radio')
    }

    if (!seen.stage.startsWith('walk') && stage !== seen.stage) {
      seen.stage = stage
      if (stage === 'exiting') audio.play('drop-jump')
      if (stage === 'canopy') audio.play('drop-chute')
      if (stage === 'landing') audio.play('drop-land')
    }
  }

  hud(): HudUpdate['drop'] {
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
      jumpOrder: drop.mode === 'solo' && drop.light === 'green' && stage === 'seated',
      fade: this.view?.fade ?? 0,
      skip: drop.skippable ? { votes: this.#skips.size, players: drop.jumpers.size } : null,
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
