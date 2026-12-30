import { describe, expect, it, vi } from "vitest"
import type { ModelSource } from "@/game/render/model-factory"
import { NO_CANVAS } from "@/game/render/renderer"
import { createWardrobePreview } from "@/game/render/wardrobe-preview"

describe("the soldier of the wardrobe", () => {
  it("refuses a canvas that is not there, before any renderer or model", async () => {
    const create = vi.fn()

    await expect(createWardrobePreview(null, { create } as unknown as ModelSource)).rejects.toThrow(NO_CANVAS)
    expect(create).not.toHaveBeenCalled()
  })
})
