import { describe, expect, it } from "vitest"
import { expectDeeplyFrozen } from "@/game/data/frozen.test-helper"
import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS, type ShotEffects } from "@/game/data/shot-effects"
import { finishedEffects, finishesOf, finishOf, SHOT_FINISHES } from "@/game/data/shot-finishes"
import { SKIN_RARITIES, type SkinRarity } from "@/game/data/skins"

const RARITIES = Object.keys(SKIN_RARITIES) as SkinRarity[]

/** The effects with their colours taken out: what a finish must leave as it is. */
const shape = (effects: ShotEffects): ShotEffects => ({
  ...effects,
  flash: effects.flash && { ...effects.flash, core: 0, outer: 0 },
  tracer: effects.tracer && { ...effects.tracer, colour: 0 },
})

describe("shot finishes", () => {
  it("holds twelve finishes, three by rarity, commonest first", () => {
    expect(SHOT_FINISHES.map(({ id, name, rarity, flashCore, flashOuter, tracer }) => [id, name, rarity, flashCore, flashOuter, tracer])).toEqual([
      ["ember", "Braise", "common", 0xffd08a, 0xd9481c, 0xff7a2a],
      ["bone", "Os", "common", 0xfffdf2, 0xcfc3a6, 0xe6dcc2],
      ["ink", "Encre", "common", 0xd6ddff, 0x24307a, 0x4a5fe0],
      ["frost", "Givre", "rare", 0xffffff, 0x9ae2ff, 0xd2f3ff],
      ["blood", "Sang", "rare", 0xffdada, 0xc2102a, 0xe3122e],
      ["jade", "Jade", "rare", 0xeafff4, 0x27b878, 0x5ee6a6],
      ["gold", "Or", "epic", 0xfff8dc, 0xf0ad16, 0xffd34d],
      ["water-lily", "Nénuphar", "epic", 0xfff0f6, 0xf06aa8, 0xff8fc4],
      ["brimstone", "Soufre", "epic", 0xfaffb0, 0xb4cc14, 0xdcf22a],
      ["aurora", "Aurore", "legendary", 0xeafff6, 0x2ad8a6, 0xff8fd0],
      ["storm", "Tempête", "legendary", 0xffffff, 0x8f9cff, 0xd6dcff],
      ["abyss", "Abîme", "legendary", 0xe4d2ff, 0x4a0d8f, 0xa43bff],
    ])

    expect(new Set(SHOT_FINISHES.map(({ id }) => id)).size).toBe(12)
    expectDeeplyFrozen(SHOT_FINISHES)
  })

  it("finds a finish by its id, and lists the three of a rarity", () => {
    expect(finishOf("blood")).toBe(SHOT_FINISHES.find(({ name }) => name === "Sang"))
    expect(finishOf("Sang")).toBeUndefined()
    expect(finishOf("")).toBeUndefined()

    for (const rarity of RARITIES) {
      expect(finishesOf(rarity)).toEqual(SHOT_FINISHES.filter((finish) => finish.rarity === rarity))
      expect(finishesOf(rarity)).toHaveLength(3)
    }

    expect(finishesOf("legendary").map(({ id }) => id)).toEqual(["aurora", "storm", "abyss"])
    expect(RARITIES.flatMap((rarity) => finishesOf(rarity))).toHaveLength(SHOT_FINISHES.length)
  })

  it("recolours the shot of a bullet weapon, and nothing else", () => {
    const rifle = SHOT_EFFECTS["rifle"]!
    const look = finishedEffects(rifle, finishOf("blood")!)

    expect(look.flash).toEqual({ ...rifle.flash, core: 0xffdada, outer: 0xc2102a })
    expect(look.tracer).toEqual({ ...rifle.tracer, colour: 0xe3122e })
    expect(look.kick).toBe(rifle.kick)
    expect(look.casing).toBe(rifle.casing)
    expect(shape(look)).toEqual(shape(rifle))
  })

  it("recolours an energy weapon, which keeps its line and its petals", () => {
    const tesla = SHOT_EFFECTS.tesla!
    const bolt = finishedEffects(tesla, finishOf("storm")!)

    // A jagged bolt drawn at once: the shape stays, the colour goes.
    expect(bolt.tracer).toEqual({ ...tesla.tracer, colour: 0xd6dcff })
    expect(bolt.tracer?.arc).toBe(true)
    expect(bolt.tracer?.speed).toBe(Infinity)
    expect(bolt.flash).toEqual({ ...tesla.flash, core: 0xffffff, outer: 0x8f9cff })
    expect(bolt.casing).toBeNull()
    expect(shape(bolt)).toEqual(shape(tesla))

    // The rail gun throws a bolt: no flash to recolour.
    const railgun = SHOT_EFFECTS.railgun!
    const streak = finishedEffects(railgun, finishOf("gold")!)

    expect(railgun.flash).toBeNull()
    expect(streak.flash).toBeNull()
    expect(streak.tracer).toEqual({ ...railgun.tracer, colour: 0xffd34d })
    expect(shape(streak)).toEqual(shape(railgun))
  })

  it("recolours a shotgun, which keeps its petals and its shell", () => {
    const shotgun = SHOT_EFFECTS.shotgun!
    const look = finishedEffects(shotgun, finishOf("brimstone")!)

    expect(look.flash).toEqual({ ...shotgun.flash, core: 0xfaffb0, outer: 0xb4cc14 })
    expect(look.flash?.petals).toBe(7)
    expect(look.tracer).toEqual({ ...shotgun.tracer, colour: 0xdcf22a })
    expect(look.casing).toBe(0xb3261e)
    expect(look.kick).toBe(shotgun.kick)
    expect(shape(look)).toEqual(shape(shotgun))
  })

  it("leaves a weapon with nothing to recolour, a blade or a thrown weapon, as it is", () => {
    const bare = Object.entries(SHOT_EFFECTS).filter(([, { flash, tracer }]) => !flash && !tracer)

    expect(bare.map(([id]) => id).sort()).toEqual(["axe", "battle-axe", "grenade", "katana", "machette"])

    for (const [, effects] of bare) {
      for (const finish of SHOT_FINISHES) expect(finishedEffects(effects, finish)).toBe(effects)
    }
  })

  it("keeps a missing flash or a missing tracer missing", () => {
    const bare = { ...DEFAULT_SHOT_EFFECTS, flash: null, tracer: null }

    for (const finish of SHOT_FINISHES) {
      // A rocket has a flash and no line; a bolt a line and no flash.
      expect(finishedEffects(SHOT_EFFECTS.rocket!, finish).tracer).toBeNull()
      expect(finishedEffects(SHOT_EFFECTS.rocket!, finish).flash?.outer).toBe(finish.flashOuter)
      expect(finishedEffects(SHOT_EFFECTS.railgun!, finish).flash).toBeNull()
      expect(finishedEffects(bare, finish)).toBe(bare)
    }
  })

  it("makes a look once, frozen, and leaves the look of the weapon as it was", () => {
    const rifle = SHOT_EFFECTS["rifle"]!
    const givre = finishOf("frost")!
    const look = finishedEffects(rifle, givre)

    expect(finishedEffects(rifle, givre)).toBe(look)
    expect(finishedEffects(rifle, finishOf("jade")!)).not.toBe(look)
    expect(finishedEffects(SHOT_EFFECTS["heavy-assault-rifle"]!, givre)).not.toBe(look)

    expect(Object.isFrozen(look)).toBe(true)
    expect(Object.isFrozen(look.flash)).toBe(true)
    expect(Object.isFrozen(look.tracer)).toBe(true)

    expect(rifle.flash?.core).toBe(0xfff6d0)
    expect(rifle.tracer?.colour).toBe(0xffc247)
    expectDeeplyFrozen(rifle)
  })

  it("changes no shape, kick, casing, sight nor timing of any weapon in play", () => {
    for (const [, effects] of Object.entries(SHOT_EFFECTS)) {
      for (const finish of SHOT_FINISHES) {
        const look = finishedEffects(effects, finish)

        expect(shape(look)).toEqual(shape(effects))
      }
    }
  })

  it("recolours every weapon that shoots, and only what has a colour", () => {
    const shooters = Object.values(SHOT_EFFECTS).filter(({ flash, tracer }) => flash || tracer)

    expect(shooters).toHaveLength(Object.keys(SHOT_EFFECTS).length - 5)

    for (const effects of shooters) {
      for (const finish of SHOT_FINISHES) {
        const look = finishedEffects(effects, finish)

        if (effects.flash) {
          expect(look.flash?.core).toBe(finish.flashCore)
          expect(look.flash?.outer).toBe(finish.flashOuter)
        }

        if (effects.tracer) expect(look.tracer?.colour).toBe(finish.tracer)
      }
    }
  })
})
