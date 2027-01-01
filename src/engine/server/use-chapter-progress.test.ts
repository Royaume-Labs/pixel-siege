// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"

import { parseChapterProgress, saveChapterProgress } from "@/engine/server/use-chapter-progress"

const saved = () => parseChapterProgress(window.localStorage.getItem("pixel-siege:chapter-1")!)

describe("chapter progress", () => {
  beforeEach(() => window.localStorage.clear())

  it("keeps the furthest wave and a victory for good", () => {
    saveChapterProgress(12)
    saveChapterProgress(4)
    expect(saved()).toEqual({ bestWave: 12, completed: false })
    saveChapterProgress(500, true)
    saveChapterProgress(2)
    expect(saved()).toEqual({ bestWave: 500, completed: true })
  })
})
