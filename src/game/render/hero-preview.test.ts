import { describe, expect, it, vi } from "vitest"
import { createHeroPreview } from "@/game/render/hero-preview"
import { NO_CANVAS } from "@/game/render/renderer"
import type { ModelSource } from "@/game/render/model-factory"

describe("the soldier of the home screen", () => {
  it("refuses a canvas that is not there, before any renderer or model", async () => {
    const create = vi.fn()

    await expect(createHeroPreview(null, { create } as unknown as ModelSource)).rejects.toThrow(NO_CANVAS)
    expect(create).not.toHaveBeenCalled()
  })
})
