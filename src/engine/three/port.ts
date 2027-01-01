import type { EnginePort, ModelSubject, PreviewRenderer, WeaponSubject } from "@/engine/port"
import type { CrateId } from "@/types/shop"
import { createCharacterPreview, type SoldierLook } from "@/engine/three/character-preview"
import { createCrateRoom } from "@/engine/three/crate-room"
import { createModelPreview } from "@/engine/three/model-preview"
import { createWeaponPreview } from "@/engine/three/weapon-preview"

const previews: PreviewRenderer = {
  mount: (kind, canvas, subject, signal) => {
    if (kind === "character") {
      return createCharacterPreview(canvas, signal).then(async (preview) => {
        await preview.show(subject as SoldierLook)
        return preview
      })
    }
    if (kind === "weapon") {
      return createWeaponPreview(canvas, signal).then(async (preview) => {
        await preview.show(subject as WeaponSubject)
        return preview
      })
    }
    if (kind === "model") {
      const { path, margin } = subject as ModelSubject
      return createModelPreview(canvas, signal).then(async (preview) => {
        await preview.show(path, margin)
        return preview
      })
    }
    return Promise.reject(new Error(`No ${kind} preview in this prototype`))
  },
}

/** The game's side of the port, as far as this prototype goes: the soldier, the weapons and the models on their canvas, and the room of an opening. */
export const threePort: EnginePort = {
  previews,
  crateRoom: (canvas, crate, signal) => createCrateRoom(canvas, crate as CrateId, signal),
}
