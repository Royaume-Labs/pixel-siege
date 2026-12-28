import { describe, expect, it } from "vitest"
import { loudness } from "@/ui/voice/browser-audio"
import { createVoiceDetector } from "@/ui/voice/voice-detection"

describe("voice detection", () => {
  it("opens from the threshold and holds through short pauses", () => {
    const detect = createVoiceDetector()
    expect(detect(29, 30, 1000)).toBe(false)
    expect(detect(30, 30, 1050)).toBe(true)
    expect(detect(0, 30, 1300)).toBe(true)
    expect(detect(0, 30, 1350)).toBe(false)
  })

  it("stays closed on silence with a threshold of 0", () => {
    expect(createVoiceDetector()(0, 0, 1000)).toBe(false)
  })

  it("measures the loudness in decibels", () => {
    expect(loudness(new Float32Array(8))).toBe(0)
    expect(loudness(new Float32Array(8).fill(1))).toBe(100)
    expect(loudness(new Float32Array(8).fill(10 ** (-30 / 20)))).toBeCloseTo(50)
  })
})
