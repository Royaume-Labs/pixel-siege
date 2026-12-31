import { BOSS } from "@/game/data/boss"
import { MODS, modOf } from "@/game/data/mods"
import { WAVES } from "@/game/data/waves"
import { MOD_TIMERS } from "@/game/data/loot"
import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { Player } from "@/game/entities/player/player"
import { createWeaponRegistry } from "@/game/weapons/weapon-arsenal"
import { bigMagMultiplier, damageMultiplier, fireRateMultiplier, hasMod, modEntry, modLevel, recoilMultiplier } from "@/game/weapons/weapon-modifiers"
import { EnemySystem } from "@/game/systems/enemies/enemy-system"
import { createBoxWorld } from "@/game/systems/player/player-test-world"
import { pickWeaponId, rollChestContent, rollEnemyDrop, rollRarity } from "@/game/systems/progression/loot-rolls"
import { LootSystem } from "@/game/systems/progression/loot-system"
import { PROGRESSION_EVENTS, ProgressionSystem, type Storm } from "@/game/systems/progression/progression-system"
import { waveQueue } from "@/game/systems/progression/wave-queue"

const DT = 0.05

const stream = (seed: string) => {
  const rng = new SeededRandom(hashSeed(seed))
  return () => rng.next()
}

function setup({ playerCount = 1 } = {}) {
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
  })
  const progression = new ProgressionSystem({
    events,
    world,
    enemies,
    getPlayer: () => player,
    playerCount: () => playerCount,
    difficulty,
    random: stream("waves"),
  })
  const loot = new LootSystem({
    events,
    world,
    difficulty,
    random: stream("loot"),
    wave: () => progression.wave,
    context: () => ({
      player,
      weapons,
      ammoFactor: 1,
      addScore: (points) => progression.addScore(points),
    }),
  })
  /** Spawn the whole wave, killing as it goes. */
  const clearWave = () => {
    const wave = progression.wave

    for (let i = 0; i < 5000; i++) {
      progression.update(DT)

      if (progression.wave !== wave || progression.phase !== "fighting") return
      if (i % 20 !== 19) continue

      for (let j = 0; j < 12; j++) enemies.update(DT)

      for (const enemy of [...enemies.enemies]) enemy.isAttacked(1e6)

      enemies.update(DT)
    }
  }
  const finishBreak = () => {
    for (let i = 0; i <= WAVES.breakTime / DT; i++) {
      if (progression.phase !== "break") return

      progression.update(DT)
    }
  }
  return { events, player, enemies, progression, loot, clearWave, finishBreak }
}

describe("waves", () => {
  it.each([
    [1, 60],
    [5, 76],
    [8, 88],
  ])("sizes wave %i for one player", (wave, total) => {
    expect(waveQueue(wave, 1, stream("a"))).toHaveLength(total)
  })

  it("caps a wave and only draws unlocked kinds", () => {
    expect(waveQueue(499, 1, stream("a"))).toHaveLength(WAVES.maxCount)
    expect(waveQueue(1, 1, stream("a"), 4)).toHaveLength(150)
    expect(new Set(waveQueue(1, 1, stream("a")))).toEqual(new Set(["zombie-standard", "zombie-runner"]))
  })

  it("is deterministic for a seed", () => {
    expect(waveQueue(7, 1, stream("s"))).toEqual(waveQueue(7, 1, stream("s")))
  })

  it("never shrinks between normal waves, up to wave 500", () => {
    for (const factor of [0.7, 1, 1.5]) {
      let previous = 0

      for (let wave = 1; wave < WAVES.total; wave++) {
        const { length } = waveQueue(wave, factor, stream("m"))
        expect(length).toBeGreaterThanOrEqual(previous)
        previous = length
      }
    }
  })

  it("grows with the number of players", () => {
    const size = (players: number) => waveQueue(21, 1, stream("b"), players).length
    expect(size(2)).toBeGreaterThan(size(1))
  })

  it("completes a moment after the king of the last wave falls", () => {
    const { progression, events, enemies } = setup()
    let completed = 0
    events.on(PROGRESSION_EVENTS.RUN_COMPLETED, () => completed++)
    progression.start(WAVES.total)
    enemies.enemies.find((enemy) => enemy.kind === BOSS.king)!.die()
    progression.update(BOSS.victoryDelay - 1)
    expect(completed).toBe(0)
    expect(enemies.enemies.some((enemy) => enemy.alive)).toBe(false)
    progression.update(2)
    expect(completed).toBe(1)
    expect(progression.phase).toBe("completed")
  })

  it("offers three mods, offers upgrades until every mod is at its top, then chains waves", () => {
    const { progression, clearWave, finishBreak, player } = setup()
    const topLevels = MODS.reduce((sum, { levels }) => sum + levels, 0)
    progression.start()

    for (let wave = 1; wave <= topLevels; wave++) {
      expect(progression.wave).toBe(wave)
      clearWave()
      // Three while three mods can still be improved, fewer only then.
      const improvable = MODS.filter(({ id, levels }) => modLevel(player.mods, id) < levels).length
      expect(progression.offer).toHaveLength(Math.min(3, improvable))
      expect(progression.offer.every(({ id }) => modLevel(player.mods, id) < modOf(id)!.levels)).toBe(true)
      expect(new Set(progression.offer.map(({ id }) => id)).size).toBe(progression.offer.length)
      expect(progression.phase).toBe("choosing")
      progression.chooseMod(progression.offer[0].id)
      finishBreak()
    }

    expect(new Set(player.mods).size).toBe(MODS.length)

    for (const { id, levels } of MODS) expect(modLevel(player.mods, id), id).toBe(levels)

    clearWave()
    expect(progression.offer).toHaveLength(0)
    expect(progression.phase).toBe("break")
    finishBreak()
    expect(progression.wave).toBe(topLevels + 2)
    expect(progression.phase).toBe("fighting")
    expect(progression.score).toBeGreaterThan(0)
  })

  it("applies the voted mod alone and starts the break at once when alone", () => {
    const { progression, clearWave, player } = setup()
    progression.start()
    clearWave()

    expect(progression.phase).toBe("choosing")
    const chosen = progression.offer[1]!.id
    progression.chooseMod(chosen)

    expect(progression.tally).toEqual([0, 1, 0])
    expect(player.mods).toEqual([chosen])
    expect(progression.phase).toBe("break")
    expect(progression.offer).toHaveLength(0)
  })

  it("counts the votes of the squad on the host, then draws the tie", () => {
    const { progression, clearWave, player } = setup({ playerCount: 2 })
    progression.start()
    clearWave()

    const [first, second] = progression.offer.map(({ id }) => id) as [string, string]
    progression.chooseMod(first)
    expect(progression.phase).toBe("choosing")
    expect(player.mods).toEqual([])
    // The local player votes once.
    expect(() => progression.chooseMod(second)).toThrow(RangeError)

    // The host counts the vote of a guest, whoever voted before.
    progression.countVote(second)
    expect(progression.tally).toEqual([1, 1, 0])
    expect(progression.phase).toBe("break")
    // One mod at its first level, whichever the draw picked.
    expect([first, second]).toContain(player.mods[0])
    expect(player.mods).toHaveLength(1)
  })

  it("refuses to count a mod that is not on offer", () => {
    const { progression } = setup({ playerCount: 2 })
    expect(() => progression.countVote("hawk")).toThrow(RangeError)
    expect(() => progression.voteMod("hawk")).toThrow(RangeError)
  })

  it("closes the vote on the clock with the most voted mod", () => {
    const { progression, clearWave, player } = setup({ playerCount: 2 })
    progression.start()
    clearWave()

    expect(progression.choiceLeft).toBe(WAVES.choiceSeconds)
    const mostVoted = progression.offer[2]!.id
    progression.chooseMod(mostVoted)

    for (let i = 0; i < WAVES.choiceSeconds / DT - 1; i++) progression.update(DT)

    expect(progression.phase).toBe("choosing")
    progression.update(2 * DT)

    expect(progression.phase).toBe("break")
    expect(progression.chosen).toBe(mostVoted)
    expect(player.mods).toEqual([mostVoted])
  })

  it("breaks between two waves, then starts the next by itself", () => {
    const { progression, enemies, clearWave } = setup()
    progression.start()
    clearWave()
    progression.chooseMod(progression.offer[0].id)

    for (let i = 0; i < (WAVES.breakTime - 1) / DT; i++) progression.update(DT)

    expect(progression.phase).toBe("break")
    expect(progression.wave).toBe(1)
    expect(enemies.enemies.filter((enemy) => enemy.alive)).toHaveLength(0)

    for (let i = 0; i < 2 / DT; i++) progression.update(DT)

    expect(progression.phase).toBe("fighting")
    expect(progression.wave).toBe(2)
  })

  it("follows a difficulty set during the run: the wave under way keeps its own, the next one and the points are the new one's", () => {
    const { progression, events, clearWave } = setup()
    const sizes: number[] = []
    events.on(PROGRESSION_EVENTS.WAVE_STARTED, (payload) => {
      sizes.push((payload as { enemies: number }).enemies)
    })

    progression.start()
    progression.setDifficulty(DIFFICULTIES.hard)
    clearWave()
    progression.chooseMod(progression.offer[0].id)

    for (let i = 0; i <= WAVES.breakTime / DT; i++) progression.update(DT)
    for (let i = 0; i < 2 / DT; i++) progression.update(DT)

    expect(progression.wave).toBe(2)
    // Wave 1 was drawn under Normal, wave 2 under Hard: a quarter more enemies than that wave under Normal.
    expect(sizes).toHaveLength(2)
    expect(sizes[0]).toBe(waveQueue(1, DIFFICULTIES.normal.count, stream("size")).length)
    expect(sizes[1]).toBe(Math.round(waveQueue(2, DIFFICULTIES.normal.count, stream("size")).length * DIFFICULTIES.hard.count))

    const before = progression.score
    progression.addScore(100)
    expect(progression.score - before).toBe(150)
  })

  it("keeps at most the live cap of enemies alive", () => {
    const { progression, enemies } = setup()
    progression.start(100)

    for (let i = 0; i < 5000; i++) progression.update(DT)

    expect(enemies.enemies).toHaveLength(WAVES.liveCap)
  })

  it("brings a short wave in faster than over the whole of its seconds", () => {
    const { progression, enemies } = setup()
    progression.start(1)

    // Over `spawnSeconds` the first wave would be one zombie every three seconds: none waits for `spawnEvery`.
    for (let i = 0; i < 12 / DT; i++) progression.update(DT)

    const spawned = enemies.enemies.length
    expect(spawned).toBeGreaterThanOrEqual(7)
    expect(spawned).toBeLessThanOrEqual(16)
    expect(WAVES.spawnEvery).toBeLessThan(WAVES.spawnSeconds / 60)
  })

  it("calls the next wave from the beacon: its first zombies come up where the lightning strikes", () => {
    const { progression, enemies, events, clearWave } = setup()
    const storms: Storm[] = []
    events.on(PROGRESSION_EVENTS.WAVE_CALLED, (storm: Storm) => storms.push(storm))
    progression.start()
    clearWave()
    progression.chooseMod(progression.offer[0].id)
    expect(progression.phase).toBe("break")

    const storm = progression.call({ x: 2, y: 0.5, z: -4 })!

    expect(storm.at).toEqual({ x: 2, y: 0.5, z: -4 })
    expect(storm.strikes.length).toBeGreaterThan(0)
    expect(storm.strikes.length).toBeLessThanOrEqual(WAVES.callStrikes)
    expect(storms).toEqual([storm])
    expect(progression.phase).toBe("fighting")
    expect(progression.wave).toBe(2)

    // Nothing comes up before the lightning lands.
    progression.update(WAVES.callStrikeDelay - DT)
    expect(enemies.enemies).toHaveLength(0)

    progression.update(2 * DT)
    expect(enemies.enemies.map(({ position }) => ({ x: position.x, z: position.z }))).toEqual(storm.strikes)
    // They dig their way out, as any spawn does, and are the first of the wave.
    for (const enemy of enemies.enemies) expect(enemy.spawnT).toBeGreaterThan(0)

    expect(progression.pending).toBe(waveQueue(2, 1, stream("waves")).length - storm.strikes.length)

    // Outside a break, the beacon calls nothing.
    expect(progression.call({ x: 0, y: 0, z: 0 })).toBeNull()
    expect(storms).toHaveLength(1)
  })

  it("refuses a mod that is not on offer", () => {
    const { progression } = setup()
    expect(() => progression.chooseMod("hawk")).toThrow(RangeError)
  })
})

describe("mods and shield", () => {
  it("grows magazines and reserve with bigmag by level, and stops at its top", () => {
    const { progression, player } = setup()
    const pistol = player.weaponry.current!
    const { magSize, ammo, ammoMax } = pistol

    progression.applyMod("bigmag")
    expect(pistol.magSize).toBe(Math.round(magSize * 1.4))
    expect(pistol.mag).toBe(pistol.magSize)
    expect(pistol.ammoMax).toBe(Math.round(ammoMax * 1.4))
    expect(pistol.ammo).toBe(Math.round(ammo * 1.4))

    // The second level adds to the first, it does not replace it.
    progression.applyMod("bigmag")
    expect(player.mods).toEqual(["bigmag:2"])
    expect(pistol.magSize).toBe(Math.round(magSize * 1.8))
    expect(pistol.mag).toBe(pistol.magSize)
    expect(pistol.ammoMax).toBe(Math.round(Math.round(ammoMax * 1.4) * (1.8 / 1.4)))
    expect(pistol.ammo).toBe(Math.round(Math.round(ammo * 1.4) * (1.8 / 1.4)))

    progression.applyMod("bigmag")
    expect(player.mods).toEqual(["bigmag:3"])
    expect(pistol.magSize).toBe(Math.round(magSize * bigMagMultiplier(["bigmag:3"])))
    expect(pistol.ammoMax).toBe(Math.round(Math.round(Math.round(ammoMax * 1.4) * (1.8 / 1.4)) * (2.2 / 1.8)))

    // bigmag reaches three levels: a fourth changes nothing.
    progression.applyMod("bigmag")
    expect(player.mods).toEqual(["bigmag:3"])
    expect(pistol.magSize).toBe(Math.round(magSize * 2.2))
  })

  it("raises a mod in place and refuses a level past its last", () => {
    const { progression, player } = setup()

    progression.applyMod("steady")
    progression.applyMod("steady")
    expect(player.mods).toEqual(["steady:2"])
    expect(recoilMultiplier(player.mods)).toBeCloseTo(1 - 0.25 * 1.5)

    progression.applyMod("steady", 3)
    progression.applyMod("steady", 4)
    expect(player.mods).toEqual(["steady:3"])
    expect(recoilMultiplier(player.mods)).toBeCloseTo(0.5)
    expect(() => progression.applyMod("nope")).toThrow(RangeError)
  })

  it("reads levels from a mod list", () => {
    expect(modLevel([], "hawk")).toBe(0)
    expect(modLevel(["hawk"], "hawk")).toBe(1)
    expect(modLevel(["hawk:3"], "hawk")).toBe(3)
    expect(modLevel(["hawked", "hawk:x"], "hawk")).toBe(1)
    expect(hasMod(["hawk:2"], "hawk")).toBe(true)
    expect(hasMod(["rapidfire"], "hawk")).toBe(false)
    expect(modEntry("hawk", 1)).toBe("hawk")
    expect(modEntry("hawk", 4)).toBe("hawk:4")
    expect(damageMultiplier(["hawk:3"])).toBeCloseTo(1.15 ** 3)
    expect(fireRateMultiplier(["rapidfire:2", "overdrive"])).toBeCloseTo(1 / (1.18 ** 2 * 1.1))
  })

  it("shortens the dash cooldown", () => {
    const { progression, player } = setup()
    progression.applyMod("dashplus")
    expect(player.movement.dashCooldown).toBe(1.4)
  })

  it("shortens the shield cooldown by the level of shieldplus", () => {
    const { progression, player } = setup()
    progression.applyMod("shieldplus")
    progression.applyMod("shieldplus")
    expect(player.mods).toEqual(["shieldplus:2"])
    player.shieldT = DT
    progression.update(DT)
    expect(player.shieldCd).toBeCloseTo(12 * MOD_TIMERS.shieldCooldownFactor ** 2)
  })

  it("heals a point a second per level of regen", () => {
    const { progression, player } = setup()
    progression.applyMod("regen")
    progression.applyMod("regen")
    player.isAttacked(10)
    const hurt = player.hp

    for (let i = 0; i < Math.round(0.9 / DT); i++) progression.update(DT)

    expect(player.hp).toBe(hurt)

    progression.update(0.1 + DT)
    expect(player.hp).toBe(hurt + 2)
  })

  it("runs the shield out into its cooldown", () => {
    const { progression, player } = setup()
    player.shieldT = DT
    progression.update(DT)
    expect(player.shieldT).toBeLessThanOrEqual(0)
    expect(player.shieldCd).toBe(12)
  })
})

describe("loot rolls", () => {
  it("follows the thresholds of the table", () => {
    expect([0.01, 0.1, 0.3, 0.5, 0.9].map((r) => rollRarity(() => r, 1))).toEqual([4, 3, 2, 1, 0])
    expect([0.1, 0.35, 0.44, 0.5].map((r) => rollEnemyDrop(() => r, 1))).toEqual(["ammo", "apple", "health", null])
    expect([0.1, 0.5, 0.75, 0.95].map((r) => rollChestContent(() => r, { loot: 1, wave: 1, style: "ordinary" }).type)).toEqual([
      "weapon",
      "ammo",
      "health",
      "shield",
    ])
    expect(pickWeaponId(() => 0, 1)).toBe("pistol")
  })
})

describe("LootSystem", () => {
  it("collects a pickup the player stands on", () => {
    const { loot, player } = setup()
    player.isAttacked(50)
    loot.spawnPickup("health", 0, 0)

    for (let i = 0; i < 40; i++) loot.update(DT)

    expect(player.hp).toBe(player.maxHp - 50 + 28)
    expect(loot.pickups).toHaveLength(0)
  })

  it("expires a pickup left alone", () => {
    const { loot } = setup()
    loot.spawnPickup("ammo", 20, 20)

    for (let i = 0; i < 36 / DT; i++) loot.update(DT)

    expect(loot.pickups).toHaveLength(0)
  })

  it("opens a chest once", () => {
    const { loot, progression } = setup()
    const chest = loot.addChest(1, 0)
    chest.content = { type: "points" }
    expect(loot.chestNear({ x: 0, z: 0 })).toBe(chest)
    expect(loot.open(chest)).toBe(true)
    expect(loot.open(chest)).toBe(false)
    // The content stays in sight before it is taken.
    expect(progression.score).toBe(0)
    loot.update(1)
    loot.update(1)
    expect(progression.score).toBe(250)
    expect(loot.chestNear({ x: 0, z: 0 })).toBeNull()
  })

  it("accepts new reward types and refuses duplicates", () => {
    const { loot } = setup()
    loot.registerReward("pickup", "coin", ({ addScore }) => addScore(1))
    expect(() => loot.spawnPickup("coin", 9, 9)).not.toThrow()
    expect(() => loot.registerReward("chest", "ammo", () => {})).toThrow(RangeError)
  })

  it("leaves the two heavy drops of a heavy zombie", () => {
    const { loot, enemies } = setup()
    const heavy = enemies.spawn("zombie-armored", { x: 20, z: 0 })

    for (let i = 0; i < 40; i++) enemies.update(DT)

    heavy.isAttacked(1e6)
    heavy.isAttacked(1e6)
    expect(loot.pickups.length).toBeGreaterThanOrEqual(2)
  })
})
