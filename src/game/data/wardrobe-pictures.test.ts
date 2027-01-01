import { afterEach, describe, expect, it, vi } from "vitest"
import { SOLD_OUTFITS } from "@/game/data/wardrobe"
import { BODY_PICTURE, lookLayers, PICTURE_LOOKS, pieceLayers, piecePicture } from "@/game/data/wardrobe-pictures"

const KNIGHT = SOLD_OUTFITS.find(({ collection }) => collection === "knights")!

describe("the pictures of the wardrobe", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("names a picture from the catalogue, under the game when no CDN is set", async () => {
    // Whatever the machine's `.env` says.
    vi.stubEnv("VITE_PICTURES_URL", "")
    vi.resetModules()
    const { piecePicture, piecePictureName, BODY_PICTURE } = await import("@/game/data/wardrobe-pictures")

    expect(piecePictureName("knights_helmet_02")).toBe("piece-knights_helmet_02.png")
    expect(piecePicture("knights_helmet_02")).toBe("/assets/pictures/wardrobe/piece-knights_helmet_02.png?v=06b3d236")
    expect(BODY_PICTURE).toBe("/assets/pictures/wardrobe/body.png?v=06b3d236")
    expect(piecePicture("nowhere_01")).toBeNull()
  })

  it("asks a CDN for the bare file, the setting being the URL of the folder", async () => {
    vi.stubEnv("VITE_PICTURES_URL", "https://cdn.siege.gaetanhus.fr/wardrobe/")
    vi.resetModules()
    const { piecePicture, BODY_PICTURE } = await import("@/game/data/wardrobe-pictures")

    expect(piecePicture("knights_helmet_02")).toBe("https://cdn.siege.gaetanhus.fr/wardrobe/piece-knights_helmet_02.png?v=06b3d236")
    expect(BODY_PICTURE).toBe("https://cdn.siege.gaetanhus.fr/wardrobe/body.png?v=06b3d236")
  })

  it("renders the bare soldier, then every piece of the catalogue alone", () => {
    const names = PICTURE_LOOKS.map(({ name }) => name)

    expect(names[0]).toBe("body.png")
    expect(new Set(names).size).toBe(names.length)
    expect(PICTURE_LOOKS.find(({ name }) => name === "piece-knights_helmet_02.png")!.look).toMatchObject({ helmet: "knights_helmet_02", gloves: "" })
  })

  it("stacks a skin in layers, the back under all, every piece as it is", () => {
    const knight = lookLayers(KNIGHT.pieces)

    // Eight pieces, over the soldier.
    expect(knight).toHaveLength(9)
    expect(knight[0]).toEqual({ src: BODY_PICTURE })
    expect(knight[1]!.src).toBe(piecePicture(KNIGHT.pieces.back!))
    expect(knight).toContainEqual({ src: piecePicture(KNIGHT.pieces.helmet!) })
  })

  it("shows a piece of a list alone on the soldier", () => {
    expect(pieceLayers("knights_helmet_02")).toEqual([
      { src: BODY_PICTURE },
      { src: piecePicture("knights_helmet_02") },
    ])
    expect(pieceLayers("nowhere_01")).toEqual([])
  })
})
