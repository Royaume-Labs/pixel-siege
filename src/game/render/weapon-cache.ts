/*
 * The weapons a view took in hand, kept by what they wear: loaded the first
 * time one is asked for, and freed all together with the view.
 */
import { heldWeapon, type HeldModel } from "@/game/render/arm-weapon"
import type { ModelSource } from "@/game/render/model-factory"
import { attachmentsKey, type AttachmentLoadout } from "@/game/weapons/attachments"

/** A weapon as it is worn: the weapon, the skin laid over it, what is mounted on it. */
export interface WornWeapon {
  id: string
  skin?: string
  mounted: AttachmentLoadout
}

/** What tells a worn weapon from another: two of one key are drawn alike, and share what was loaded. */
export const wornKey = ({ id, skin, mounted }: WornWeapon) => `${id}:${skin ?? ""}:${attachmentsKey(mounted)}`

export class WeaponCache {
  readonly #models: ModelSource
  readonly #loaded = new Map<string, Promise<HeldModel | null>>()
  #disposed = false

  constructor(models: ModelSource) {
    this.#models = models
  }

  /** The weapon as worn, loaded the first time it is asked for; `null` for a weapon without a model. */
  take(worn: WornWeapon): Promise<HeldModel | null> {
    if (this.#disposed) return Promise.resolve(null)

    const key = wornKey(worn)
    let loaded = this.#loaded.get(key)

    if (!loaded) {
      loaded = heldWeapon(worn.id, this.#models, worn.skin, worn.mounted)
      this.#loaded.set(key, loaded)
    }

    return loaded
  }

  /** Frees every weapon loaded, those still on their way included. A load that fails from here was said where it was asked for. */
  dispose() {
    if (this.#disposed) return

    this.#disposed = true
    const loaded = [...this.#loaded.values()]
    this.#loaded.clear()
    void Promise.allSettled(loaded).then((results) => {
      for (const result of results) {
        if (result.status === "fulfilled") result.value?.dispose()
      }
    })
  }
}
