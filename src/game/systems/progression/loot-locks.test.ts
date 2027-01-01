import { describe, expect, it, vi } from "vitest"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { modOf } from "@/game/data/mods"
import { modsAt, weaponsAt } from "@/game/data/progression"
import { WAVES } from "@/game/data/waves"
import { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { modLevel } from "@/game/weapons/weapon-modifiers"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { pickWeaponId, rollChestContent } from "@/game/systems/progression/loot-rolls"
import { ProgressionSystem } from "@/game/systems/progression/progression-system"

const DRAWS = 1000
const STYLES = ["ordinary", "royal", "military"] as const

const stream = (seed: string) => {
  const rng = new SeededRandom(hashSeed(seed))
  return () => rng.next()
}

describe("a locked weapon", () => {
  it.each([0, 3, 9, 20])("is never drawn at level %i, while every open one is", (level) => {
    const unlocked = weaponsAt(level)
    const drawn = new Set<string>()
    const rng = new SeededRandom(hashSeed(`draws:${level}`))

    for (const wave of [1, 5, 20, 60, 200]) {
      for (const style of [...STYLES, undefined]) {
        for (let i = 0; i < DRAWS; i++) {
          const id = pickWeaponId(() => rng.next(), wave, style, unlocked)

          expect(unlocked).toContain(id)
          drawn.add(id)
        }
      }
    }

    expect([...drawn].sort()).toEqual(unlocked.toSorted())
  })

  it("is never in a chest, whatever its place", () => {
    const unlocked = weaponsAt(5)
    const random = stream("chests")

    for (const style of STYLES) {
      for (let i = 0; i < DRAWS; i++) {
        const content = rollChestContent(random, { loot: 1, wave: 30 + i, weapon: true, style, unlocked })

        // A place without weapons holds any: the roll says what it holds.
        if (content.type === "weapon") expect(unlocked).toContain(content.weaponId)
      }
    }

    expect(
      rollChestContent(() => 0, {
        loot: 1,
        wave: 1,
        style: "royal",
        unlocked: [],
      }).weaponId,
    ).toBe("pistol")
  })
})

describe("a locked mod", () => {
  const setup = (unlockedMods: readonly string[]) => {
    const events = new EventBus()
    const world = createBoxWorld()
    const weapons = createWeaponRegistry()
    const player = new Player({
      events,
      position: { x: 0, y: 0, z: 0 },
    })
    player.weaponry.pushStartingWeapon(weapons.createInstance("pistol"))

    const difficulty = DIFFICULTIES.normal
    const enemies = new EnemySystem({
      events,
      world,
      getPlayer: () => player,
      random: stream("enemy"),
      difficulty,
    })
    const progression = new ProgressionSystem({
      events,
      world,
      enemies,
      getPlayer: () => player,
      difficulty,
      random: stream("waves"),
      unlockedMods,
    })

    progression.start()
    return { events, progression, enemies, player }
  }

  /** Spawn the whole wave, killing as it goes. */
  const clearWave = ({ progression, enemies }: Pick<ReturnType<typeof setup>, "progression" | "enemies">) => {
    for (let i = 0; i < 5000; i++) {
      progression.update(0.05)

      if (progression.phase !== "fighting") return
      if (i % 20 !== 19) continue

      for (let j = 0; j < 12; j++) enemies.update(0.05)

      for (const enemy of [...enemies.enemies]) enemy.isAttacked(1e6)
    }
  }

  it("is never offered between two waves", () => {
    const unlocked = modsAt(0)
    const { progression, enemies } = setup(unlocked)

    for (let wave = 0; wave < 8; wave++) {
      clearWave({ progression, enemies })

      expect(progression.offer.length).toBeGreaterThan(0)
      expect(progression.offer.length).toBeLessThanOrEqual(WAVES.modChoices)

      for (const mod of progression.offer) expect(unlocked).toContain(mod.id)

      // Alone, the choice left alone takes the most asked for: the break goes on.
      progression.update(WAVES.choiceSeconds + 1)
      progression.update(WAVES.breakTime + 1)
    }
  })

  it("leaves no offer once the open ones are all at their top", () => {
    const open = modsAt(0)
    const { events, progression, enemies, player } = setup(open)

    for (const id of open) for (let level = 1; level <= modOf(id)!.levels; level++) progression.applyMod(id, level)

    expect(open.every((id) => modLevel(player.mods, id) > 0)).toBe(true)

    const offered = vi.fn()
    events.on("wave-cleared", offered)
    clearWave({ progression, enemies })

    expect(progression.offer).toEqual([])
    expect(offered).not.toHaveBeenCalled()
    expect(progression.phase).toBe("break")
  })
})
