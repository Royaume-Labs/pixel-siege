import { describe, expect, it } from "vitest"
import { SOUNDS } from "@/game/data/sounds"
import { WEAPONS } from "@/game/data/weapons"
import { buildWeaponDefinition } from "@/game/weapons/weapon-arsenal"
import { ATTACHMENTS } from "@/game/weapons/attachment-catalogue"
import { hasSound, reloadSound, shotSound } from "@/game/weapons/attachment-sounds"
import { WeaponRuntime } from "@/game/weapons/weapon-runtime"

const OWN_SHOT = SOUNDS["shot-smg"]!
const OWN_RELOAD = SOUNDS["reload-smg"]!

describe("the sounds of a weapon as its attachments make them", () => {
  it("are the weapon's own when nothing is mounted, or nothing that sounds", () => {
    expect(shotSound("smg", {})).toBe(OWN_SHOT)
    expect(reloadSound("smg", {})).toBe(OWN_RELOAD)
    // A sight and a laser are silent; a suppressor shapes the shot and leaves the reload; an attachment the game no longer has, nothing.
    expect(shotSound("smg", { sight: "red-dot-sight", side: "laser" })).toBe(OWN_SHOT)
    expect(reloadSound("smg", { muzzle: "suppressor" })).toBe(OWN_RELOAD)
    expect(shotSound("smg", { muzzle: "gone" })).toBe(OWN_SHOT)
    expect(shotSound("nowhere", {})).toBeUndefined()
  })

  it("declare a profile each: the muzzle and the barrel shape the shot, the magazines and the weighted grip the reload, the others nothing", () => {
    const shapes = Object.fromEntries(
      ATTACHMENTS.map((attachment) => [attachment.id, attachment.sound.shot ? "shot" : attachment.sound.reload ? "reload" : "none"]),
    )

    expect(shapes).toEqual({
      "red-dot-sight": "none",
      "scope-x2": "none",
      "scope-x4": "none",
      suppressor: "shot",
      "muzzle-brake": "shot",
      compensator: "shot",
      "short-barrel": "shot",
      "long-barrel": "shot",
      "heavy-barrel": "shot",
      "vertical-grip": "none",
      handguard: "none",
      "extended-magazine": "reload",
      "drum-magazine": "reload",
      "ergonomic-grip": "none",
      "weighted-grip": "reload",
      "folding-stock": "none",
      "heavy-stock": "none",
      laser: "none",
      "tactical-light": "none",
      "burst-selector": "none",
      "trigger-job": "none",
      "match-trigger": "none",
      "cheek-rest": "none",
      "raised-comb": "none",
      "recoil-pad": "none",
      "heavy-buttplate": "none",
    })
    for (const attachment of ATTACHMENTS) expect(hasSound(attachment.sound), attachment.id).toBe(shapes[attachment.id] !== "none")
  })

  it("go through a low-pass, quieter and a little lower with a suppressor, its layers as its recording", () => {
    const shot = shotSound("smg", { muzzle: "suppressor" })!
    const [crack, body, thump] = OWN_SHOT.layers

    expect(shot.sample).toBe(OWN_SHOT.sample)
    expect(shot.through).toEqual({ filter: "lowpass", cutoff: 1200, q: 0.9, gain: 0.45, decay: 0.85 })
    // The noise of the crack is cut at 1200 instead of 6000, lower by the rate; the body's sweep ends under the cutoff.
    expect(shot.layers[0]).toMatchObject({ filter: "lowpass", from: 1200 * 0.9, to: Math.min(crack!.to, 1200) * 0.9 })
    expect(shot.layers[0]!.gain).toBeCloseTo(crack!.gain * 0.45)
    expect(shot.layers[0]!.duration).toBeCloseTo(crack!.duration * 0.85)
    expect(shot.layers[1]!.from).toBeCloseTo(Math.min(body!.from, 1200) * 0.9)
    // A tone keeps its line: only lower by the rate, shorter by the decay.
    expect(shot.layers[2]!).toMatchObject({ wave: "sine", from: thump!.from * 0.9, to: thump!.to * 0.9 })
    expect(shot.layers[2]!.duration).toBeCloseTo(thump!.duration * 0.85)
    // The weapon's own sound is left as it is.
    expect(OWN_SHOT.layers[0]!.from).toBe(crack!.from)
    expect(OWN_SHOT.through).toBeUndefined()
  })

  it("go through a high-pass and die down sooner with a compensator, sharper and higher; a muzzle brake is louder", () => {
    const compensator = shotSound("smg", { muzzle: "compensator" })!
    const [crack, , thump] = OWN_SHOT.layers

    expect(compensator.through).toEqual({ filter: "highpass", cutoff: 1400, q: 0.9, gain: 1, decay: 0.6 })
    expect(compensator.layers[0]).toMatchObject({ filter: "highpass", from: crack!.from * 1.1, duration: crack!.duration * 0.6 })
    expect(compensator.layers[2]!.from).toBeCloseTo(thump!.from * 1.1)

    const brake = shotSound("smg", { muzzle: "muzzle-brake" })!

    expect(brake.through).toMatchObject({ filter: "highpass", cutoff: 900, gain: 1.15, decay: 1 })
    expect(brake.layers[0]!.gain).toBeCloseTo(crack!.gain * 1.15)
  })

  it("shape the shot a barrel alone without any filter, and combine with a muzzle: the filter of the muzzle, the shares multiplied", () => {
    const short = shotSound("smg", { barrel: "short-barrel" })!

    expect(short.through).toMatchObject({ filter: "lowpass", cutoff: 20000, gain: 0.95, decay: 1 })
    expect(short.layers[0]).toMatchObject({ filter: OWN_SHOT.layers[0]!.filter, from: OWN_SHOT.layers[0]!.from * 1.1 })

    const both = shotSound("smg", { muzzle: "suppressor", barrel: "short-barrel" })!
    const [crack, , thump] = OWN_SHOT.layers

    expect(both.through).toMatchObject({ filter: "lowpass", cutoff: 1200, gain: 0.45 * 0.95, decay: 0.85 })
    expect(both.layers[0]!.from).toBeCloseTo(1200 * 0.9 * 1.1)
    expect(both.layers[2]!.from).toBeCloseTo(thump!.from * 0.9 * 1.1)
    expect(crack).toBeDefined()
  })

  it("make the reload of a drum lower, longer, louder, with a click more near its end; an extended magazine its own, a click more in the middle", () => {
    const drum = reloadSound("smg", { magazine: "drum-magazine" })!
    const own = OWN_RELOAD.layers
    const length = Math.max(...own.map(({ delay, duration }) => delay + duration))

    expect(drum.layers).toHaveLength(own.length + 1)
    expect(drum.layers[0]).toMatchObject({ from: own[0]!.from * 0.7, to: own[0]!.to * 0.7, delay: 0 })
    expect(drum.layers[0]!.duration).toBeCloseTo(own[0]!.duration * 1.3)
    expect(drum.layers[2]!.delay).toBeCloseTo(own[2]!.delay * 1.3)
    expect(drum.layers[2]!.gain).toBeCloseTo(own[2]!.gain * 1.25)
    const added = drum.layers.at(-1)!
    expect(added.filter).toBe("bandpass")
    expect(added.from).toBeCloseTo(2200 * 0.7)
    expect(added.delay).toBeCloseTo(length * 1.3 * 0.78)
    expect(added.gain).toBeCloseTo(0.5 * 1.25 * 2.2)

    const extended = reloadSound("smg", { magazine: "extended-magazine" })!
    expect(extended.layers).toHaveLength(own.length + 1)
    expect(extended.layers.at(-1)!.delay).toBeCloseTo(length * 1.1 * 0.42)
    expect(extended.layers[3]!.delay).toBeCloseTo(own[3]!.delay * 1.1)

    // The weapon's own reload is left as it is.
    expect(OWN_RELOAD.layers).toHaveLength(own.length)
  })
})

describe("a weapon in a hand", () => {
  const runtime = () => new WeaponRuntime({ definition: buildWeaponDefinition(WEAPONS.find(({ id }) => id === "smg")!) })

  it("keeps the sounds of what it carries as long as it carries the same, and reads them again once it changes", () => {
    const weapon = runtime()

    expect(weapon.shotSound).toBe(OWN_SHOT)
    expect(weapon.reloadSound).toBe(OWN_RELOAD)
    expect(weapon.shotSound).toBe(weapon.shotSound)

    weapon.attachments = { muzzle: "suppressor" }
    const muffled = weapon.shotSound
    expect(muffled).not.toBe(OWN_SHOT)
    expect(muffled?.through?.filter).toBe("lowpass")
    expect(weapon.shotSound).toBe(muffled)
    expect(weapon.reloadSound).toBe(OWN_RELOAD)

    weapon.attachments = { magazine: "drum-magazine" }
    expect(weapon.shotSound).toBe(OWN_SHOT)
    expect(weapon.reloadSound).not.toBe(OWN_RELOAD)
  })
})
