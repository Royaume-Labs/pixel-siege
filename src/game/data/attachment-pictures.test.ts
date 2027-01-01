import { afterEach, describe, expect, it, vi } from "vitest"

/** The MP5 redone with a part and two attachments, the M4A1 with one attachment; the AK-47 not redone. */
vi.mock("@/game/data/attachment-models.json", () => ({
  default: {
    palette: { steel: "#393b47" },
    weapons: {
      mp5: {
        parts: {
          magazine: {
            at: [0, 0.165625, 0.0375],
            turn: [0, 0, 0, 1],
            on: "mag",
            mount: "magazine",
          },
        },
        attachments: {
          compensator: {
            at: [0, 0.134375, -0.5125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: [],
          },
          "folding-stock": {
            at: [0, 0.121875, 0.125],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: [],
          },
        },
      },
      m4a1: {
        parts: {},
        attachments: {
          suppressor: {
            at: [0, 0.15, -0.75],
            turn: [0, 0, 0, 1],
            on: "weapon",
            hides: [],
          },
        },
      },
    },
  },
}))

const { ATTACHMENT_PICTURES, attachmentsOf, STYLES } = await import("@/game/weapons/attachments")

describe("the pictures of the attachments", () => {
  afterEach(() => vi.unstubAllEnvs())

  it("serves the picture of a part or an attachment of a weapon from the folder of the model it is made for, filed as the models are", async () => {
    // Whatever the machine's `.env` says.
    vi.stubEnv("VITE_ATTACHMENT_PICTURES_URL", "")
    vi.resetModules()
    const { attachmentPicture } = await import("@/game/data/attachment-pictures")

    expect(attachmentPicture("smg", "parts/muzzle")).toBe("/assets/pictures/attachments/mp5/parts/muzzle.png")
    expect(attachmentPicture("smg", "attachments/compensator")).toBe("/assets/pictures/attachments/mp5/attachments/compensator.png")
    expect(attachmentPicture("pistol", "attachments/laser")).toBe("/assets/pictures/attachments/glock17/attachments/laser.png")
    expect(attachmentPicture("nowhere", "attachments/laser")).toBe("/assets/pictures/attachments/nowhere/attachments/laser.png")
  })

  it("asks a CDN for the file where the setting names its folder", async () => {
    vi.stubEnv("VITE_ATTACHMENT_PICTURES_URL", "https://cdn.example/attachments/")
    vi.resetModules()
    const { attachmentPicture } = await import("@/game/data/attachment-pictures")

    expect(attachmentPicture("smg", "attachments/compensator")).toBe("https://cdn.example/attachments/mp5/attachments/compensator.png")
  })

  it("names a picture for every part and every attachment of every redone weapon, the parts first, as the page `?pictures` files them", async () => {
    vi.stubEnv("VITE_ATTACHMENT_PICTURES_URL", "")
    vi.resetModules()
    const { attachmentPicture } = await import("@/game/data/attachment-pictures")
    const held = Object.entries(STYLES).flatMap(([model, style]) =>
      (["parts", "attachments"] as const).flatMap((kind) => Object.keys(style[kind]).map((id) => `${model}/${kind}/${id}.png`)),
    )

    // A weapon whose style exists, in the order of the arms: the id of its model, then the part's or the attachment's.
    expect(ATTACHMENT_PICTURES).toEqual([
      { weapon: "rifle", id: "suppressor", file: "attachments/suppressor" },
      { weapon: "smg", id: "magazine", file: "parts/magazine" },
      { weapon: "smg", id: "compensator", file: "attachments/compensator" },
      { weapon: "smg", id: "folding-stock", file: "attachments/folding-stock" },
    ])
    expect(ATTACHMENT_PICTURES.map(({ weapon, file }) => attachmentPicture(weapon, file).replace("/assets/pictures/attachments/", "")).sort()).toEqual(
      held.sort(),
    )
    // A weapon not redone holds none, so none is drawn for it.
    expect(attachmentsOf("heavy-assault-rifle")).toEqual([])
  })
})
