import { describe, expect, it } from "vitest"
import { BODY_PICTURE, BODY_PICTURE_NAME, bodyLayers, bodyPicture, closeUpLayers, closeUpPicture, piecePicture } from "@/game/data/wardrobe-pictures"

describe("the close-ups of the wardrobe", () => {
  it("name the body framed on a slot, and the piece on the camera of its slot, where the whole soldier is", () => {
    expect(bodyPicture("back")).toBe(BODY_PICTURE.replace(BODY_PICTURE_NAME, "body-back.png"))
    expect(closeUpPicture("knights_helmet_01")).toBe(piecePicture("knights_helmet_01")!.replace("piece-", "closeup-"))
    expect(closeUpPicture("nowhere")).toBeNull()
  })

  it("stack the piece over the body of its slot, each falling back on the whole soldier when the close-up is missing", () => {
    expect(bodyLayers("boots")).toEqual([{ src: bodyPicture("boots"), fallback: BODY_PICTURE }])
    expect(closeUpLayers("patch", "knights_helmet_01")).toEqual([
      { src: bodyPicture("patch"), fallback: BODY_PICTURE },
      { src: closeUpPicture("knights_helmet_01"), fallback: piecePicture("knights_helmet_01") },
    ])
    expect(closeUpLayers("helmet", "nowhere")).toEqual([])
  })
})
