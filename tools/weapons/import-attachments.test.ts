import { existsSync, readFileSync, readdirSync, rmSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { ATTACHMENT_PALETTE } from "@/game/weapons/attachments"
import { barrelled, delivery, glb, MAG, parts, REST, roots, type Options } from "./import-attachments-fixture.ts"
import { importAttachments, type PartsFile } from "./import-attachments.ts"

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})
describe("importAttachments", () => {
  it("writes the base as the model of the weapon, its parts and its attachments beside it, each with its cubes merged", () => {
    const paths = delivery()

    expect(importAttachments(paths)).toEqual({
      weapons: ["mp5"],
      forgotten: ["ump45"],
    })
    expect(readdirSync(join(paths.arms, "mp5", "parts"))).toEqual(["magazine.glb", "muzzle.glb"])
    expect(readdirSync(join(paths.arms, "mp5", "attachments")).sort()).toEqual(["compensator.glb", "extended-magazine.glb"])

    const model = glb(join(paths.arms, "mp5.glb"))
    expect(model.nodes.map(({ name }) => name)).toEqual(["weapon", "body", "body_cubes", "mag", "clip_0", "clip_1"])
    expect(model.animations?.map(({ name }) => name)).toEqual(["reload_0", "reload_1"])
    expect(glb(join(paths.arms, "mp5", "attachments", "compensator.glb")).nodes).toEqual([
      {
        name: "compensator",
        children: [1],
      },
      { name: "compensator_cubes", mesh: 0 },
    ])
    // Forgotten: what was written for a weapon whose folder is gone.
    expect(existsSync(join(paths.arms, "ump45", "attachments"))).toBe(false)
    expect(existsSync(join(paths.arms, "ump45", "parts"))).toBe(false)
  })

  it("writes the catalogue: each place read from Blockbench units in the frame of the bone its mount follows", () => {
    const paths = delivery()
    importAttachments(paths)

    expect(JSON.parse(readFileSync(paths.catalogue, "utf8"))).toEqual({
      palette: ATTACHMENT_PALETTE,
      weapons: {
        mp5: {
          // The magazine's mount, [0, 0.9, -2.3] in Blockbench units, less the origin of the `mag` bone; the muzzle's, [0, 2.15, -8.2], on the weapon.
          parts: {
            muzzle: {
              at: [0, 0.134375, -0.5125],
              turn: REST,
              on: "weapon",
              mount: "muzzle",
            },
            magazine: {
              at: [0, 0.165625, 0.0375],
              turn: REST,
              on: "mag",
              mount: "magazine",
            },
          },
          attachments: {
            "extended-magazine": {
              at: [0, 0.165625, 0.0375],
              turn: REST,
              on: "mag",
              hides: ["magazine"],
            },
            compensator: {
              at: [0, 0.134375, -0.5125],
              turn: REST,
              on: "weapon",
              hides: ["muzzle"],
            },
          },
        },
      },
    })
  })

  it("says of a barrel where the piece on the muzzle then stands: the barrel's place plus its muzzle plane, read where the muzzle's own place is", () => {
    const paths = delivery(barrelled(), { withUmp45: false })
    importAttachments(paths)

    const {
      weapons: {
        mp5: { attachments: made },
      },
    } = JSON.parse(readFileSync(paths.catalogue, "utf8"))

    // [0, 2.15, -6.4] plus [0, 0, -2.43] in Blockbench units: [0, 2.15, -8.83], a sixteenth of a unit each. The cap of the muzzle stands there, were the barrel not to carry it.
    expect(made["long-barrel"]).toMatchObject({
      at: [0, 0.134375, -0.4],
      hides: ["barrel"],
      muzzle: {
        at: [0, 0.134375, -0.551875],
      },
    })
    // An attachment that is no barrel says nothing of the muzzle.
    expect(made.compensator.muzzle).toBeUndefined()
  })

  it("reads a bone turned as a magazine that swings out is: the place turned back with it, the turn of the entry over it", () => {
    // The bone half a turn about the upright: what stands behind its origin stands before it, in its frame.
    const paths = delivery(parts(), {
      mag: {
        ...MAG,
        rotation: [0, 1, 0, 0],
      },
      withUmp45: false,
    })
    importAttachments(paths)

    const {
      weapons: {
        mp5: { parts: baseParts, attachments: made },
      },
    } = JSON.parse(readFileSync(paths.catalogue, "utf8"))

    expect(baseParts.magazine).toEqual({
      at: [0, 0.165625, -0.0375],
      turn: [0, -1, 0, 0],
      on: "mag",
      mount: "magazine",
    })
    expect(made["extended-magazine"]).toMatchObject({
      at: [0, 0.165625, -0.0375],
      turn: [0, -1, 0, 0],
    })
  })

  it("turns an entry as Blockbench does, in degrees about the three axes", () => {
    const turned = parts({
      parts: {
        ...parts().parts,
        magazine: {
          file: "parts/magazine.bbmodel",
          mount: "mount_magazine",
          translation: [0, 0.9, -2.3],
          rotation: [-14, 0, 0],
        },
      },
    })
    const paths = delivery(turned, { withUmp45: false })
    importAttachments(paths)

    // A quarter of a turn about the first axis, halved: what the exporter writes of a cube turned so.
    const {
      weapons: {
        mp5: { parts: places },
      },
    } = JSON.parse(readFileSync(paths.catalogue, "utf8"))

    expect(places.magazine.turn[0]).toBeCloseTo(-0.12187, 5)
    expect(places.magazine.turn[3]).toBeCloseTo(0.99255, 5)
    expect(places.magazine.turn.slice(1, 3)).toEqual([0, 0])
  })

  it("takes a colour of the weapon's own texture, outside the palette, and refuses any other", () => {
    const own = delivery(parts(), {
      colour: [1, 2, 3],
      base: [1, 2, 3],
      withUmp45: false,
    })

    expect(importAttachments(own)).toEqual({
      weapons: ["mp5"],
      forgotten: [],
    })
  })

  it("refuses a parts.json that cannot be true, before anything is written", () => {
    const refused = (file: PartsFile, message: string, options: Options = {}) => {
      const paths = delivery(file, options)
      expect(() => importAttachments(paths), message).toThrow(message)
      expect(readdirSync(paths.arms).some((name) => name === "mp5")).toBe(false)
    }

    const entry = {
      file: "attachments/laser.bbmodel",
      translation: [0, 0, 0],
    }

    refused(parts({ weapon: "ak47" }), "parts.json names the weapon ak47")
    refused(
      parts({
        attachments: {
          laser: { ...entry, mount: "mount_muzzle" },
        },
      }),
      "the game mounts it on side",
    )
    refused(
      parts({
        attachments: {
          nowhere: { ...entry, mount: "mount_muzzle" },
        },
      }),
      "in no catalogue of the game",
    )
    refused(
      parts({
        attachments: {
          compensator: {
            file: "attachments/compensator.bbmodel",
            mount: "mount_muzzle",
            translation: [0, 0, 0],
            hides: ["stock"],
          },
        },
      }),
      "which is not a part of it",
    )
    refused(
      parts({
        attachments: {},
      }),
      "no attachment made for it",
    )
    refused(
      parts({
        parts: {
          ...parts().parts,
          magazine: {
            file: "parts/magazine.bbmodel",
            mount: "mount_nowhere",
            translation: [0, 0, 0],
          },
        },
      }),
      "the mount mount_nowhere is not one",
    )

    // An attachment hides the part its mount replaces, and nothing else; one that only adds hides nothing.
    const muzzleless = parts()
    delete muzzleless.attachments.compensator.hides
    refused(muzzleless, "hides nothing: its mount replaces muzzle")
    refused(
      parts({
        attachments: {
          laser: {
            ...entry,
            mount: "mount_side",
            hides: ["muzzle"],
          },
        },
      }),
      "hides muzzle: its mount adds and hides nothing",
    )
    // Made for a weapon of another kind: a comb goes on rifles and snipers, not on a submachine gun.
    refused(
      parts({
        parts: {
          ...parts().parts,
          comb: {
            file: "parts/comb.bbmodel",
            mount: "mount_comb",
            translation: [0, 0, 0],
          },
        },
        attachments: {
          ...parts().attachments,
          "cheek-rest": {
            file: "attachments/cheek-rest.bbmodel",
            mount: "mount_comb",
            translation: [0, 0, 0],
            hides: ["comb"],
          },
        },
      }),
      "which is not a weapon of its kind",
    )
    // A part bears the name of what its mount replaces, and a mount that adds has none.
    refused(
      parts({
        parts: {
          ...parts().parts,
          foregrip: {
            file: "parts/foregrip.bbmodel",
            mount: "mount_underbarrel",
            translation: [0, 0, 0],
          },
        },
      }),
      "which adds and replaces nothing",
    )
    refused(
      parts({
        parts: {
          ...parts().parts,
          foregrip: {
            file: "parts/foregrip.bbmodel",
            mount: "mount_magazine",
            translation: [0, 0, 0],
          },
        },
      }),
      "which replaces magazine",
    )
    refused(parts(), "The bone mag of mp5 is not in its base", { mag: null })
    // A barrel carries the muzzle plane with it, and nothing else does.
    const planeless = barrelled()
    delete planeless.attachments["long-barrel"].muzzle_at
    refused(planeless, "long-barrel of mp5 is a barrel and says no muzzle_at")
    refused(
      parts({
        attachments: {
          ...parts().attachments,
          compensator: {
            ...parts().attachments.compensator,
            muzzle_at: [0, 0, -2.43],
          },
        },
      }),
      "compensator of mp5 says a muzzle_at and is no barrel",
    )
    refused(parts(), "Outside the palette", {
      colour: [1, 2, 3],
    })
    // An export made without the weapon's texture: a transparent picture, nothing to see.
    refused(parts(), "The texture of extended-magazine of mp5 shows nothing", {
      colour: [0, 0, 0, 0],
    })
    refused(parts(), "The clips of the base of mp5 differ", {
      clips: [2, 3, 4],
    })

    // The export Blockbench makes of a source: without it, nothing can be read.
    const paths = delivery(parts(), { withUmp45: false })
    rmSync(join(paths.art, "mp5", "attachments", "compensator.gltf"))
    expect(() => importAttachments(paths)).toThrow("compensator.gltf")
  })

  it("compares the clips with the model of the game only where the game has one", () => {
    const paths = delivery(parts(), { withGame: false, withUmp45: false })

    expect(importAttachments(paths)).toEqual({
      weapons: ["mp5"],
      forgotten: [],
    })
  })
})
