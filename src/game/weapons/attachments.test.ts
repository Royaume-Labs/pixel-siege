import { describe, expect, it, vi } from "vitest"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { fireModeOf, recoilShare, triggerFor } from "@/game/weapons/attachment-fire"

/** A delivery as the tool writes it: the MP5 redone with a magazine part and three attachments, the AK-47 with one. */
vi.mock("@/game/data/attachment-models.json", () => ({
  default: {
    palette: { steel: "#393b47", brass: "#dcac3d" },
    weapons: {
      mp5: {
        parts: {
          magazine: {
            at: [0, 0.169, 0.041],
            turn: [0, 0, 0, 1],
            on: "mag",
            mount: "magazine",
          },
          stock: {
            at: [0, 0.09, 0.125],
            on: "weapon",
            mount: "stock",
          },
        },
        attachments: {
          compensator: {
            at: [0, 0.1375, -0.55],
            on: "weapon",
            hides: [],
          },
          "extended-magazine": {
            at: [0, 0.169, 0.041],
            turn: [0, 0, 0, 1],
            on: "mag",
            hides: ["magazine"],
          },
          "folding-stock": {
            at: [0, 0.09, 0.125],
            on: "weapon",
            hides: ["stock"],
          },
        },
      },
      ak47: {
        parts: {},
        attachments: {
          suppressor: {
            at: [0, 0.15, -0.75],
            on: "weapon",
            hides: [],
          },
        },
      },
    },
  },
}))

const {
  ATTACHMENTS,
  attachmentsAt,
  attachmentsBack,
  attachmentsFor,
  attachmentOf,
  attachmentsOf,
  attachmentsKey,
  attachmentTunes,
  ATTACHMENT_MOUNTS,
  ATTACHMENT_PALETTE,
  aimOf,
  BONE_OF,
  familyOf,
  fitsWeapon,
  MOUNT_LABELS,
  MOUNT_PARTS,
  mountsOf,
  STYLES,
  withAttachments,
} = await import("@/game/weapons/attachments")

const level = ({ unlock }: { unlock: { level: number } | { price: number } }) => "level" in unlock && unlock.level

const sum = (effects: Readonly<Partial<Record<string, number>>>) => Object.values(effects).reduce<number>((total, value) => total + (value ?? 0), 0)

const id = (attachment: { id: string }) => attachment.id

describe("the catalogue of the attachments", () => {
  it("has eleven mounts, in the order the owner lists their categories, each with its word and the part it replaces", () => {
    expect(ATTACHMENT_MOUNTS).toEqual(["sight", "muzzle", "barrel", "underbarrel", "magazine", "rear-grip", "stock", "side", "fire", "comb", "buttplate"])
    expect(Object.values(MOUNT_LABELS)).toEqual([
      "OPTIQUE",
      "BOUCHE",
      "CANON",
      "SOUS-CANON",
      "CHARGEUR",
      "POIGNÉE ARRIÈRE",
      "CROSSE",
      "LASER",
      "MODS DE TIR",
      "PEIGNE",
      "TALON DE CROSSE",
    ])
    expect(MOUNT_PARTS).toEqual({
      sight: "sights",
      muzzle: "muzzle",
      barrel: "barrel",
      underbarrel: null,
      magazine: "magazine",
      "rear-grip": "grip",
      stock: "stock",
      side: null,
      fire: "trigger",
      comb: "comb",
      buttplate: "buttplate",
    })
    // The magazine alone follows its bone; every other mount stays on the weapon.
    expect(Object.values(BONE_OF).filter((bone) => bone === "mag")).toHaveLength(1)
    expect(BONE_OF.magazine).toBe("mag")
  })

  it("counts twenty-six attachments, mount by mount in the order of the row, each made for the kinds of weapon it fits", () => {
    expect(ATTACHMENTS).toHaveLength(26)
    expect(ATTACHMENTS.map(id)).toEqual([
      "red-dot-sight",
      "scope-x2",
      "scope-x4",
      "suppressor",
      "muzzle-brake",
      "compensator",
      "short-barrel",
      "long-barrel",
      "heavy-barrel",
      "vertical-grip",
      "handguard",
      "extended-magazine",
      "drum-magazine",
      "ergonomic-grip",
      "weighted-grip",
      "folding-stock",
      "heavy-stock",
      "laser",
      "tactical-light",
      "burst-selector",
      "trigger-job",
      "match-trigger",
      "cheek-rest",
      "raised-comb",
      "recoil-pad",
      "heavy-buttplate",
    ])

    // The order of the catalogue follows the order of the mounts, never a mount before another that comes first.
    const ranks = ATTACHMENTS.map(({ mount }) => ATTACHMENT_MOUNTS.indexOf(mount))
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))

    expect(Object.fromEntries(ATTACHMENTS.map((attachment) => [attachment.id, attachment.mount]))).toEqual({
      "red-dot-sight": "sight",
      "scope-x2": "sight",
      "scope-x4": "sight",
      suppressor: "muzzle",
      "muzzle-brake": "muzzle",
      compensator: "muzzle",
      "short-barrel": "barrel",
      "long-barrel": "barrel",
      "heavy-barrel": "barrel",
      "vertical-grip": "underbarrel",
      handguard: "underbarrel",
      "extended-magazine": "magazine",
      "drum-magazine": "magazine",
      "ergonomic-grip": "rear-grip",
      "weighted-grip": "rear-grip",
      "folding-stock": "stock",
      "heavy-stock": "stock",
      laser: "side",
      "tactical-light": "side",
      "burst-selector": "fire",
      "trigger-job": "fire",
      "match-trigger": "fire",
      "cheek-rest": "comb",
      "raised-comb": "comb",
      "recoil-pad": "buttplate",
      "heavy-buttplate": "buttplate",
    })

    const families = Object.fromEntries(ATTACHMENTS.map((attachment) => [attachment.id, attachment.fits]))
    expect(families).toEqual({
      "red-dot-sight": ["handgun", "smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "scope-x2": ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "scope-x4": ["rifle", "sniper", "machine-gun"],
      suppressor: ["handgun", "smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "muzzle-brake": ["rifle", "sniper", "shotgun", "machine-gun"],
      compensator: ["handgun", "smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "short-barrel": ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "long-barrel": ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "heavy-barrel": ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "vertical-grip": ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      handguard: ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "extended-magazine": ["handgun", "smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "drum-magazine": ["smg", "rifle", "shotgun", "machine-gun"],
      "ergonomic-grip": ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "weighted-grip": ["smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "folding-stock": ["smg", "rifle", "shotgun", "machine-gun"],
      "heavy-stock": ["rifle", "sniper", "shotgun", "machine-gun"],
      laser: ["handgun", "smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "tactical-light": ["handgun", "smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "burst-selector": ["smg", "rifle", "machine-gun"],
      "trigger-job": ["handgun", "shotgun", "sniper"],
      "match-trigger": ["handgun", "smg", "rifle", "shotgun", "sniper", "machine-gun"],
      "cheek-rest": ["rifle", "sniper"],
      "raised-comb": ["rifle", "sniper"],
      "recoil-pad": ["rifle", "sniper", "shotgun", "machine-gun"],
      "heavy-buttplate": ["rifle", "sniper", "shotgun", "machine-gun"],
    })
  })

  it("gives each one an advantage and a disadvantage in levels of the workbench, except the fire mods that touch no tune", () => {
    for (const attachment of ATTACHMENTS) {
      const { effects, fire } = attachment

      if (attachment.mount === "fire") {
        expect(fire, attachment.id).toBeDefined()
        expect(effects, attachment.id).toEqual({})
        continue
      }

      expect(fire, attachment.id).toBeUndefined()
      expect(
        Object.values(effects).some((value) => (value ?? 0) > 0),
        attachment.id,
      ).toBe(true)
      expect(
        Object.values(effects).some((value) => (value ?? 0) < 0),
        attachment.id,
      ).toBe(true)
      // What a level opens trades a level for a level; what ROY buys gains one.
      expect(sum(effects), attachment.id).toBe(level(attachment) ? 0 : 1)
    }
  })

  it("changes the weapon as the workbench does, and opens at its level or by its price", () => {
    expect(ATTACHMENTS.map((attachment) => [attachment.id, attachment.effects, attachment.unlock])).toEqual([
      [
        "red-dot-sight",
        { accuracy: 1, rate: -1 },
        { level: 9 },
      ],
      [
        "scope-x2",
        { accuracy: 2, rate: -1 },
        { price: 900 },
      ],
      [
        "scope-x4",
        { accuracy: 3, rate: -2 },
        { price: 1800 },
      ],
      [
        "suppressor",
        { accuracy: 1, damage: -1 },
        { level: 8 },
      ],
      [
        "muzzle-brake",
        { rate: 1, accuracy: -1 },
        { level: 6 },
      ],
      [
        "compensator",
        { accuracy: 1, reload: -1 },
        { level: 3 },
      ],
      [
        "short-barrel",
        { reload: 1, accuracy: -1 },
        { level: 5 },
      ],
      [
        "long-barrel",
        { accuracy: 2, reload: -1 },
        { price: 1100 },
      ],
      [
        "heavy-barrel",
        { damage: 1, rate: -1 },
        { level: 10 },
      ],
      [
        "vertical-grip",
        { accuracy: 1, reload: -1 },
        { level: 12 },
      ],
      [
        "handguard",
        { damage: 2, reload: -1 },
        { price: 1200 },
      ],
      [
        "extended-magazine",
        { magazine: 2, reload: -1 },
        { price: 600 },
      ],
      [
        "drum-magazine",
        { magazine: 3, reload: -2 },
        { price: 1500 },
      ],
      [
        "ergonomic-grip",
        { rate: 1, accuracy: -1 },
        { level: 7 },
      ],
      [
        "weighted-grip",
        { accuracy: 1, reload: -1 },
        { level: 11 },
      ],
      [
        "folding-stock",
        { reload: 1, accuracy: -1 },
        { level: 16 },
      ],
      [
        "heavy-stock",
        { accuracy: 2, reload: -1 },
        { price: 1000 },
      ],
      [
        "laser",
        { rate: 1, damage: -1 },
        { level: 2 },
      ],
      [
        "tactical-light",
        { reload: 1, magazine: -1 },
        { level: 4 },
      ],
      [
        "burst-selector",
        {},
        { level: 15 },
      ],
      [
        "trigger-job",
        {},
        { level: 13 },
      ],
      [
        "match-trigger",
        {},
        { price: 800 },
      ],
      [
        "cheek-rest",
        { accuracy: 1, reload: -1 },
        { level: 9 },
      ],
      [
        "raised-comb",
        { accuracy: 2, rate: -1 },
        { price: 1200 },
      ],
      [
        "recoil-pad",
        { accuracy: 1, reload: -1 },
        { level: 8 },
      ],
      [
        "heavy-buttplate",
        { accuracy: 2, reload: -1 },
        { price: 1400 },
      ],
    ])
    expect(attachmentsAt(1)).toEqual([])
    expect(attachmentsAt(2).map(id)).toEqual(["laser"])
    expect(attachmentsAt(5).map(id)).toEqual(["compensator", "short-barrel", "laser", "tactical-light"])
    expect(attachmentsAt(16).map(id).sort()).toEqual([
      "burst-selector",
      "cheek-rest",
      "compensator",
      "ergonomic-grip",
      "folding-stock",
      "heavy-barrel",
      "laser",
      "muzzle-brake",
      "recoil-pad",
      "red-dot-sight",
      "short-barrel",
      "suppressor",
      "tactical-light",
      "trigger-job",
      "vertical-grip",
      "weighted-grip",
    ])
    expect(ATTACHMENTS.flatMap(({ unlock }) => ("price" in unlock ? [unlock.price] : []))).toEqual([900, 1800, 1100, 1200, 600, 1500, 1000, 800, 1200, 1400])
    expect(attachmentOf("nowhere")).toBeUndefined()
    expect(attachmentOf(undefined)).toBeUndefined()
  })

  it("names every weapon in play by the weapon it fires as, and says what fits it", () => {
    expect(Object.fromEntries(Object.keys(KINGDOM_ARMS).map((weapon) => [weapon, familyOf(weapon)]))).toEqual({
      rifle: "rifle",
      "heavy-assault-rifle": "rifle",
      "tactical-carbine": "rifle",
      "burst-rifle": "rifle",
      smg: "smg",
      "suppressed-machine-gun": "smg",
      "high-capacity-machine-gun": "smg",
      vector: "smg",
      shotgun: "shotgun",
      "semi-automatic-shotgun": "shotgun",
      mossberg500: "shotgun",
      "automatic-shotgun": "shotgun",
      sniper: "sniper",
      "anti-materiel-rifle": "sniper",
      "semi-automatic-sniper-rifle": "sniper",
      "heavy-sniper-rifle": "sniper",
      m249: "machine-gun",
      "belt-fed-machine-gun": "machine-gun",
      "heavy-machine-gun": "machine-gun",
      "high-rate-machine-gun": "machine-gun",
      pistol: "handgun",
      "magnum-revolver": "handgun",
      "semi-automatic-pistol": "handgun",
      "compact-pistol": "handgun",
      rocket: "launcher",
      "explosive-grenade-launcher": "launcher",
      railgun: "special",
      tesla: "special",
      axe: "melee",
      machette: "melee",
      katana: "melee",
      "battle-axe": "melee",
    })
    expect(familyOf("grenade")).toBeUndefined()
    expect(familyOf("nowhere")).toBeUndefined()

    const cheek = attachmentOf("cheek-rest")!
    expect(fitsWeapon(cheek, "rifle")).toBe(true)
    expect(fitsWeapon(cheek, "sniper")).toBe(true)
    expect(fitsWeapon(cheek, "smg")).toBe(false)
    expect(fitsWeapon(cheek, "rocket")).toBe(false)
    // Nothing of the catalogue fits a blade, a launcher or a weapon apart.
    for (const weapon of ["rocket", "railgun", "tesla", "axe", "machette", "katana", "battle-axe", "nowhere"]) {
      expect(
        ATTACHMENTS.some((attachment) => fitsWeapon(attachment, weapon)),
        weapon,
      ).toBe(false)
    }
  })
})

describe("the fire mods", () => {
  it("give the weapon their trigger in place of its own, and leave it whole without one", () => {
    const tap = { type: "tap" }
    const held = { type: "automatic" }

    expect(triggerFor(tap, {})).toBe(tap)
    expect(triggerFor(tap, { muzzle: "suppressor" })).toBe(tap)
    expect(triggerFor(tap, { fire: "trigger-job" })).toEqual({ type: "automatic" })
    expect(triggerFor(held, { fire: "burst-selector" })).toEqual({ type: "burst", count: 3, reset: 0.3 })
    expect(triggerFor(tap, { fire: "match-trigger" })).toBe(tap)
    expect(triggerFor(held, { fire: "nowhere" })).toBe(held)

    expect(fireModeOf(tap)).toEqual({ type: "tap" })
    expect(fireModeOf(held)).toEqual({ type: "automatic" })
    expect(fireModeOf(triggerFor(held, { fire: "burst-selector" }))).toEqual({ type: "burst", count: 3 })
    // A burst selector only goes on a weapon that fires held, a trigger job on one that is pressed.
    expect(fitsWeapon(attachmentOf("burst-selector")!, "smg")).toBe(true)
    expect(fitsWeapon(attachmentOf("burst-selector")!, "pistol")).toBe(false)
    expect(fitsWeapon(attachmentOf("trigger-job")!, "pistol")).toBe(true)
    expect(fitsWeapon(attachmentOf("trigger-job")!, "smg")).toBe(false)
  })

  it("share the recoil: a share off or on every shot, or by how long the weapon rested for a trigger of a match", () => {
    expect(recoilShare({}, 0)).toBe(1)
    expect(recoilShare({ muzzle: "suppressor" }, 0)).toBe(1)
    expect(recoilShare({ fire: "burst-selector" }, 0)).toBe(0.75)
    expect(recoilShare({ fire: "trigger-job" }, 10)).toBe(1.25)
    expect(recoilShare({ fire: "match-trigger" }, Infinity)).toBe(0.5)
    expect(recoilShare({ fire: "match-trigger" }, 1)).toBe(0.5)
    expect(recoilShare({ fire: "match-trigger" }, 0.99)).toBe(1.15)
  })
})

describe("what each weapon holds in its own style", () => {
  it("comes from the catalogue of the tool, by the name of its model; a weapon left out has none", () => {
    expect(KINGDOM_ARMS.smg!.model).toBe("mp5")
    expect(mountsOf("smg")).toEqual(["muzzle", "magazine", "stock"])
    expect(attachmentsOf("smg").map(id)).toEqual(["compensator", "extended-magazine", "folding-stock"])
    expect(attachmentsFor("smg", "magazine").map(id)).toEqual(["extended-magazine"])
    expect(attachmentsFor("smg", "sight")).toEqual([])
    expect(mountsOf("heavy-assault-rifle")).toEqual(["muzzle"])
    // Not redone: whole, with nothing to mount, whatever its family.
    expect(mountsOf("rifle")).toEqual([])
    expect(attachmentsOf("rifle")).toEqual([])
    expect(mountsOf("axe")).toEqual([])
    expect(ATTACHMENT_PALETTE.steel).toBe("#393b47")
  })

  it("reads each place in the frame of the bone it follows, and says where to zoom", () => {
    expect(STYLES.mp5!.parts.magazine).toEqual({
      at: [0, 0.169, 0.041],
      turn: [0, 0, 0, 1],
      on: "mag",
      mount: "magazine",
    })
    expect(STYLES.mp5!.attachments["extended-magazine"]).toEqual({
      at: [0, 0.169, 0.041],
      turn: [0, 0, 0, 1],
      on: "mag",
      hides: ["magazine"],
    })
    expect(STYLES.mp5!.attachments.compensator).toEqual({
      at: [0, 0.1375, -0.55],
      turn: [0, 0, 0, 1],
      on: "weapon",
      hides: [],
    })
    // A mount with a part in the base zooms on the part; one without, on the first attachment made for it; a mount it has not, nowhere.
    expect(aimOf("smg", "stock")).toMatchObject({
      at: [0, 0.09, 0.125],
    })
    expect(aimOf("smg", "muzzle")).toMatchObject({
      at: [0, 0.1375, -0.55],
    })
    expect(aimOf("smg", "sight")).toBeUndefined()
    expect(aimOf("rifle", "muzzle")).toBeUndefined()
    expect(aimOf("smg", null)).toBeUndefined()
  })
})

describe("what the attachments change", () => {
  it("adds their levels to those of the workbench, mount by mount, and leaves the levels alone when none is mounted", () => {
    const tunes = { damage: 2, rate: 1 }

    expect(attachmentTunes(undefined)).toEqual({})
    expect(withAttachments(tunes, undefined)).toBe(tunes)
    expect(withAttachments(undefined, {})).toEqual({})

    const mounted = { muzzle: "suppressor", magazine: "drum-magazine", side: "laser", fire: "burst-selector" }

    expect(attachmentTunes(mounted)).toEqual({ accuracy: 1, damage: -2, magazine: 3, reload: -2, rate: 1 })
    expect(withAttachments(tunes, mounted)).toEqual({ damage: 0, rate: 2, accuracy: 1, magazine: 3, reload: -2 })
    // A loss under the levels bought takes the weapon under its base.
    expect(withAttachments({}, { sight: "red-dot-sight" })).toEqual({ accuracy: 1, rate: -1 })
    // An attachment the game no longer has adds nothing.
    expect(withAttachments(tunes, { muzzle: "gone" })).toEqual(tunes)
  })

  it("travels as one short line, in the order of the row, and comes back whole", () => {
    const mounted = { side: "laser", muzzle: "suppressor", fire: "trigger-job", barrel: "short-barrel" }

    expect(attachmentsKey(mounted)).toBe("muzzle:suppressor,barrel:short-barrel,side:laser,fire:trigger-job")
    expect(attachmentsKey(undefined)).toBe("")
    expect(attachmentsBack("muzzle:suppressor,fire:trigger-job")).toEqual({ muzzle: "suppressor", fire: "trigger-job" })
    expect(attachmentsBack("")).toEqual({})
    // An unknown attachment, a mount that is not one, or an attachment on another mount than its own.
    expect(attachmentsBack("muzzle:gone")).toBeNull()
    expect(attachmentsBack("nowhere:suppressor")).toBeNull()
    expect(attachmentsBack("fire:suppressor")).toBeNull()
  })
})
