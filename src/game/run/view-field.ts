/*
 * The field around the player: the loot, the zombies, the stations, the storm,
 * the shots and what they leave, stood once a run starts and followed each frame.
 */

import type * as THREE from "three"
import { kindsOfWave } from "@/game/systems/progression/zombie-spawner"
import { AttachmentEffectsView } from "@/game/render/attachment-effects-view"
import { DamageNumbersView } from "@/game/render/damage-numbers-view"
import { EnemyView } from "@/game/render/enemy-view"
import { ExplosionView } from "@/game/render/explosion-view"
import { GrenadeArcView } from "@/game/render/grenade-arc-view"
import type { GroundWeaponsView } from "@/game/render/ground-weapons-view"
import { hasPage } from "@/game/render/page"
import { LootView } from "@/game/render/loot-view"
import { ShotEffectsView } from "@/game/render/shot-effects-view"
import { StormView } from "@/game/render/storm-view"
import { StationView } from "@/game/render/station-view"
import { ZombieShotsView } from "@/game/render/zombie-shots-view"
import { zombieShadowsOf } from "@/game/run/view-quality"
import type { Game } from "@/game/core/game"
import type { ModelSource } from "@/game/render/model-factory"
import type { SceneManager } from "@/game/render/scene-manager"
import type { Vec3 } from "@/game/weapons/types"

/** Stands for what a game without it has none of: enemies, things on the ground. */
const NONE: readonly never[] = Object.freeze([])

interface View {
  readonly group: THREE.Object3D
  dispose(): void
}

/** What the run holds of the field around its player. */
export interface FieldViews {
  loot: LootView | null
  /** The weapons lying in the open chests, for the player to take. */
  chestWeapons: GroundWeaponsView | null
  enemies: EnemyView | null
  stations: StationView | null
  /** The light and the lightning of the beacon. */
  storm: StormView | null
  grenadeArc: GrenadeArcView | null
  explosions: ExplosionView | null
  zombieShots: ZombieShotsView | null
  damageNumbers: DamageNumbersView | null
  shots: ShotEffectsView | null
  /** The same effects for the shots of the other players. */
  remoteShots: ShotEffectsView | null
  /** The beams of the lasers and the cones and the light of the lamps mounted on the weapons shown. */
  attachmentEffects: AttachmentEffectsView | null
}

/** Stands the field of a run in the scene. `models`: what a drawn run is made of; a headless game loads none, and boxes stand in. */
export const standField = (views: FieldViews, game: Game, scene: SceneManager, models: ModelSource | undefined) => {
  const heightAt = (x: number, z: number) => game.world.heightAt(x, z)
  const quality = game.quality
  const show = <T extends View>(view: T) => {
    scene.add(view.group)
    return view
  }

  views.loot = show(new LootView({ models, heightAt }))
  views.enemies = show(new EnemyView({ models, heightAt }))
  views.enemies.setQuality(zombieShadowsOf(game, quality))
  views.stations = show(new StationView(quality, models))
  views.storm = show(
    new StormView({
      heightAt,
      onStrike: (strikes) => {
        const first = strikes[0]

        if (first) game.audio?.play("thunder", { x: first.x, y: heightAt(first.x, first.z), z: first.z }, 1.3)
        game.cameraController?.addShake(0.6)
      },
    }),
  )
  views.grenadeArc = show(new GrenadeArcView())
  views.explosions = show(new ExplosionView(models))
  views.zombieShots = show(new ZombieShotsView())

  // These draw on a canvas of their own: they need a page.
  if (hasPage()) {
    const surfaceAt = (from: Vec3, to: Vec3) => game.sound.surfaceStruck(from, to)
    views.shots = show(new ShotEffectsView({ surfaceAt, heightAt, quality }))
    views.remoteShots = show(new ShotEffectsView({ surfaceAt, heightAt, quality }))
    views.damageNumbers = show(new DamageNumbersView())
    views.attachmentEffects = show(new AttachmentEffectsView())
  }
}

/**
 * The models of the zombies the next wave may bring are loaded during the
 * break, not at their first spawn in the fight: a kind's first model
 * costs some sixty milliseconds to parse and join. `preloaded`: the wave
 * whose models were last asked for, changed here.
 */
export const preloadNextWave = (views: FieldViews, game: Game, preloaded: { wave: number }) => {
  const { progression } = game

  if (!progression || !views.enemies || progression.phase === "fighting" || progression.wave === preloaded.wave) return

  preloaded.wave = progression.wave
  void views.enemies.preload(kindsOfWave(progression.wave + 1))
}

/** What moves around the player. */
export const followField = (views: FieldViews, game: Game, dt: number) => {
  const { enemySystem, player, loot, shop } = game
  views.enemies?.update(dt, enemySystem?.enemies ?? NONE, game.hunt.glow, player?.position)
  views.zombieShots?.update(dt, enemySystem?.enemies ?? NONE)
  views.stations?.update(dt, shop.stations.stations)
  views.storm?.update(dt)
  views.explosions?.update(dt)

  if (views.loot && loot && player) {
    const at = player.position
    views.loot.update(dt, { chests: loot.chests, pickups: loot.pickups }, at)
    views.chestWeapons?.update(dt, views.loot.weapons, at)
  }

  views.damageNumbers?.update(dt)
}
