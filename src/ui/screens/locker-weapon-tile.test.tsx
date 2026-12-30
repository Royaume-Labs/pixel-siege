// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModelShowcase } from "@/game/render/model-showcase"
import { WeaponTile } from "@/ui/screens/locker-weapon-tile"
import { renderElement } from "@/ui/test-helpers/render-element"

vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    disconnect() {}
  },
)

const mounted = { muzzle: "suppressor", magazine: "extended-magazine" }
const side = { sight: "red-dot-sight" }

/** A showcase that is asked what it shows, drawn on no canvas. */
const showcase = () => {
  const weapon = vi.fn(async () => {})
  const weapons = vi.fn(async () => {})
  const create = vi.fn(
    async (): Promise<ModelShowcase> =>
      ({
        weapon,
        weapons,
        model: async () => {},
        attachment: async () => {},
        turn: () => {},
        pose: () => {},
        rest: () => {},
        shoot: () => {},
        focus: () => {},
        zoomMuzzle: () => {},
        dispose: () => {},
      }) as unknown as ModelShowcase,
  )
  return { create, weapon, weapons }
}

describe("a tile of the casier with the weapons of a class", () => {
  let rendered: ReturnType<typeof renderElement> | null = null

  afterEach(() => {
    rendered?.unmount()
    rendered = null
  })

  it("shows the weapons with what the class carries on them, as a run draws them: both attachments of the main one, the sidearm's own", async () => {
    const { create, weapon, weapons } = showcase()
    rendered = renderElement(
      <WeaponTile
        title="Classe 1"
        description="MP5 · GLOCK 17"
        weapons={{
          main: { id: "smg", skin: "base", attachments: mounted },
          side: { id: "pistol", skin: "base", attachments: side },
        }}
        createShowcase={create}
        onClick={() => {}}
      />,
    )
    await vi.waitFor(() => expect(weapons).toHaveBeenCalled())

    expect(weapons).toHaveBeenCalledWith("smg", "base", "pistol", "base", mounted, side)
    expect(weapon).not.toHaveBeenCalled()
  })

  it("shows a weapon alone with what the class carries on it", async () => {
    const { create, weapon, weapons } = showcase()
    rendered = renderElement(
      <WeaponTile
        title="MP5"
        description="Arme principale"
        weapons={{
          main: { id: "smg", skin: "base", attachments: mounted },
        }}
        createShowcase={create}
        onClick={() => {}}
      />,
    )
    await vi.waitFor(() => expect(weapon).toHaveBeenCalled())

    expect(weapon).toHaveBeenCalledWith("smg", "base", mounted)
    expect(weapons).not.toHaveBeenCalled()
  })
})
