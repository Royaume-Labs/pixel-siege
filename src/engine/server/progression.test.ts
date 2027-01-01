// @vitest-environment jsdom
import { expect, test } from "vitest"
import { forgetProgression } from "@/engine/server/progression"

const REMEMBERED = ["pixel-siege:bestiary", "pixel-siege:weapon-kills", "pixel-siege:best-scores", "pixel-siege:chapter-1"]

test("erasing the progression forgets what this browser remembers of it, and nothing else", () => {
  for (const key of REMEMBERED) window.localStorage.setItem(key, '{"bestWave":47}')
  window.localStorage.setItem(
    "pixel-siege:notices",
    JSON.stringify({
      read: ["release:1.0.0"],
      levels: [{ level: 5, at: 1, read: true }],
    }),
  )
  window.localStorage.setItem(
    "pixel-siege:settings",
    JSON.stringify({
      display: { fov: 90 },
    }),
  )
  window.localStorage.setItem("pixel-siege:saved-games", JSON.stringify([{ id: "g", savedAt: 1 }]))
  window.localStorage.setItem(
    "pixel-siege:wardrobe",
    JSON.stringify({
      look: { helmet: "x" },
    }),
  )

  forgetProgression()

  // The bestiary keeps its record, emptied; the others are gone.
  expect(JSON.parse(window.localStorage.getItem("pixel-siege:bestiary") ?? "null")).toEqual({
    kills: {},
    bestWave: 1,
  })
  for (const key of REMEMBERED.slice(1)) expect(window.localStorage.getItem(key)).toBeNull()
  // What was read stays read; the levels passed are forgotten.
  expect(JSON.parse(window.localStorage.getItem("pixel-siege:notices") ?? "null")).toEqual({
    read: ["release:1.0.0"],
    levels: [],
  })
  // The settings, the save the server holds and the look of the soldier are not the progression.
  expect(window.localStorage.getItem("pixel-siege:settings")).toBe(
    JSON.stringify({
      display: { fov: 90 },
    }),
  )
  expect(window.localStorage.getItem("pixel-siege:saved-games")).toBe(JSON.stringify([{ id: "g", savedAt: 1 }]))
  expect(window.localStorage.getItem("pixel-siege:wardrobe")).toBe(
    JSON.stringify({
      look: { helmet: "x" },
    }),
  )
})
