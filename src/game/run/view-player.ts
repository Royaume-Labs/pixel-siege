/*
 * The soldier of the local player and the weapon in their hands: stood with
 * the run, told of the look and the skins, and read for what they loaded.
 */

import { PlayerWeaponView } from "@/game/render/weapon-view"
import { SoldierView } from "@/game/render/soldier-view"
import type { Game } from "@/game/core/game"
import type { ModelFactory } from "@/game/render/model-factory"

/** What the run holds of the views of its own player. */
export interface PlayerViews {
  character: SoldierView | null
  /** Resolves once the soldier is loaded, or when it cannot: `characterLoadError` then says why. */
  characterReady: Promise<unknown> | null
  characterLoadError: unknown
  weapon: PlayerWeaponView | null
  /** Resolves once the arms and the weapon are loaded, or when they cannot: `weaponLoadError` then says why. */
  weaponReady: Promise<unknown> | null
  weaponLoadError: unknown
}

/** Stands the soldier and the weapon in the scene and loads them. `shadows`: whether what moves casts one. */
export const showPlayer = (views: PlayerViews, game: Game, models: ModelFactory, shadows: boolean) => {
  const scene = game.sceneManager
  const soldier = game.player
  const weapon = soldier?.weaponry.current
  // A run has its scene, its player and a weapon in hand when its views are built.
  if (!scene || !soldier || !weapon) throw new Error("A run has no scene and no player with a weapon in hand to show")

  const { skins } = game
  const character = new SoldierView({ modelFactory: models, look: soldier.look })
  character.skins = skins
  scene.add(character.group)
  views.character = character
  const dressed = character.load().then(
    () =>
      character.group.traverse((node) => {
        node.castShadow = shadows
        node.receiveShadow = true
      }),
    (error: unknown) => {
      views.characterLoadError = error
    },
  )
  views.characterReady = dressed

  const arms = new PlayerWeaponView({ modelFactory: models, weaponId: weapon.id, attachments: weapon.attachments })
  arms.setSkins(skins)
  arms.setLook(soldier.look)
  scene.add(arms.group)
  views.weapon = arms
  const held = arms.load().catch((error: unknown) => {
    views.weaponLoadError = error
  })
  views.weaponReady = held
  // Built as their models land, not when first drawn.
  void Promise.all([dressed, held]).then(() => game.views.warmUp())
}
