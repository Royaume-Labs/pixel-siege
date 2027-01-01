/*
 * The model of the first-person arms: its clips, the sleeves stretched past
 * the shoulder, and the look the player dresses them with.
 */
import * as THREE from "three"

import { ASSET_IDS } from "@/game/render/asset-registry"
import { ArmLayer, clipsByName } from "@/game/render/arm-clips"
import { brighten, weaponBone } from "@/game/render/arm-weapon"
import { loadFailed, type LoadFailures } from "@/game/render/failed-load"
import { drawOnTop } from "@/game/render/held-depth"
import { bareArms, dressArms } from "@/game/render/soldier-look"
import { reachOffScreen, UNSTRETCHED } from "@/game/render/sleeves"
import type { ModelSource } from "@/game/render/model-factory"
import type { SoldierLook } from "@/game/data/wardrobe"

/** Who has the arms dressed: it keeps why a look failed to load, and says when it is gone. */
export interface Dresser extends LoadFailures {
  disposed: boolean
}

export interface Arms {
  readonly object: THREE.Object3D
  readonly mixer: THREE.AnimationMixer
  /** The clips of the arms, by name; those of the grenade are added to them. */
  readonly clips: Map<string, THREE.AnimationClip>
  /** Plays on the arms the clip of each pose of the weapon. */
  readonly layer: ArmLayer
  /** The bone a weapon hangs on. */
  readonly hand: THREE.Object3D
  /** Stretches the sleeves up to `reach` metres past the shoulder, when it changed. */
  stretch(reach: number): void
  /** Dresses the sleeves and gloves of `look`; nothing for no look. */
  wear(look: SoldierLook | null, dresser: Dresser): void
  dispose(): void
}

/** The arms as exported, drawn over the world. */
export const loadArms = async (models: ModelSource): Promise<Arms> => {
  const instance = await models.create(ASSET_IDS.ARMS_FPS, { castShadow: false })
  const { object } = instance
  brighten(object)
  drawOnTop(object)
  const mixer = new THREE.AnimationMixer(object)
  const clips = clipsByName(instance.animations)
  let reach = UNSTRETCHED

  return {
    object,
    mixer,
    clips,
    layer: new ArmLayer(mixer, clips),
    hand: weaponBone(object),
    stretch(next) {
      if (next === reach) return

      reach = next
      reachOffScreen(object, "arm_left", next)
      reachOffScreen(object, "arm_right", next)
    },
    wear(look, dresser) {
      if (!look) return

      dressArms(object, look, models)
        .then((worn) => {
          if (dresser.disposed) return bareArms(object)

          // The sleeves stretched until now are replaced by the delivered ones: stretched anew at the next frame.
          reach = UNSTRETCHED

          for (const node of worn ?? []) drawOnTop(node)
        })
        .catch((error: unknown) => loadFailed(dresser, "the sleeves of the look", error))
    },
    dispose() {
      mixer.stopAllAction()
      bareArms(object)
      instance.dispose()
    },
  }
}
