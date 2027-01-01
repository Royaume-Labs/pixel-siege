import { describe, expect, it } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { BOSS } from "@/game/data/boss"
import { DIFFICULTIES } from "@/game/data/difficulties"
import { WEAPONS } from "@/game/data/weapons"
import { ZOMBIES } from "@/game/data/zombies/index"
import { WOUND_TUNING } from "@/game/data/wounds"
import type { Enemy } from "@/game/entities/enemy/enemy"
import { pressFire, setup, type Context } from "@/game/systems/combat/combat-test-helper"
import { createEnemyRegistry } from "@/game/systems/enemies/enemy-registry"

/** A zombie of the game standing at `x`, `z` metres ahead, `hp` points of health whole, awake and done with its spawn. */
const zombie = (
  kind: string,
  events: EventBus,
  {
    x = 0,
    z = 5,
    hp = 100,
  }: {
    x?: number
    z?: number
    hp?: number
  } = {},
) => {
  const enemy = createEnemyRegistry().create(kind, {
    id: 2,
    position: { x, y: 0, z },
    difficulty: DIFFICULTIES.normal,
    wave: 1,
    events,
    random: () => 0.5,
  })
  enemy.spawnT = 0
  enemy.yaw = 0
  enemy.maxHp = hp
  enemy.hp = hp
  // A boss is asleep until his first scene: awake here, and past it.
  enemy.attackSeq = 1
  if ("guardT" in enemy) enemy.guardT = 0
  return enemy as Enemy
}

/** The pitch that takes the shot of the eye to `y` over the axis of the zombie, 5 metres away: where its zone is judged. */
const aimAt = (y: number) => Math.atan((y - 1.64) / 5)

const HEAD = aimAt(1.64)
const BODY = aimAt(0.95)
const LEGS = aimAt(0.5)

const shoot = (ctx: Context, times: number, pitch: number) => {
  ctx.player.pitch = pitch

  for (let shot = 0; shot < times; shot++) {
    ctx.player.weaponry.fireCd = 0
    ctx.player.weaponry.swapT = 0
    pressFire(ctx)
  }
}

/** What one bullet of `weapon` took off a zombie of that kind, `x` aside the aim. */
const taken = (kind: string, weapon: string, pitch: number, { x = 0, hp = 10_000 } = {}) => {
  const enemy = zombie(kind, new EventBus(), { x, hp })
  shoot(
    setup({
      weapons: [weapon],
      enemies: [enemy],
    }),
    1,
    pitch,
  )
  return hp - enemy.hp
}

const damageOf = (id: string) => WEAPONS.find((weapon) => weapon.id === id)!.dmg

describe("where a bullet lands on a zombie", () => {
  it("makes the head worth three times the body, and a limb less, with the same bullet", () => {
    const { damageFactor } = WOUND_TUNING
    const body = taken("zombie-standard", "pistol", BODY)

    expect(damageFactor).toEqual({ head: 3, torso: 1, arm: 0.6, legs: 0.75 })
    expect(body).toBeCloseTo(damageOf("pistol"))
    expect(taken("zombie-standard", "pistol", HEAD)).toBeCloseTo(body * damageFactor.head)
    expect(taken("zombie-standard", "pistol", HEAD, { x: 0.3 })).toBeCloseTo(body * damageFactor.arm)
    expect(taken("zombie-standard", "pistol", LEGS)).toBeCloseTo(body * damageFactor.legs)
  })

  it("keeps the share a single hit may take: a bullet to the head never kills a zombie whole", () => {
    expect(taken("zombie-standard", "sniper", HEAD)).toBe(210 * 3)
    expect(taken("zombie-standard", "sniper", HEAD, { hp: 1000 })).toBe(600)
  })

  it("tells a bullet to the head from the blow of a blade that struck true", () => {
    const shot = zombie("zombie-standard", new EventBus(), { hp: 50 })
    const ctx = setup({
      weapons: ["pistol"],
      enemies: [shot],
    })

    shoot(ctx, 1, BODY)
    shoot(ctx, 1, HEAD)

    // The blade has a level of the tune, and the registry draws 0.5: over the chance, the blow is never true.
    const cut = zombie("zombie-standard", new EventBus(), { z: 2, hp: 1000 })
    const blade = setup({
      weapons: ["axe"],
      enemies: [cut],
    })
    blade.player.weaponry.current!.tune("crit", [])

    shoot(blade, 1, BODY)

    expect([shot.alive, shot.wounds.head]).toEqual([false, true])
    expect(cut.hp).toBeCloseTo(1000 - damageOf("axe") * 0.4)
    expect(cut.wounds).toMatchObject({
      head: false,
      armLeft: false,
      armRight: false,
      legs: false,
      holes: [],
    })
  })

  it("takes an arm off after enough lead in it, and the legs make the zombie crawl", () => {
    const events = new EventBus()
    const torn: number[] = []
    events.on("enemy-dismembered", () => torn.push(1))
    const enemy = zombie("zombie-standard", events, { x: 0.3 })
    const stood = enemy.height
    const ctx = setup({
      weapons: ["pistol"],
      enemies: [enemy],
    })

    // The arm goes at 35 % of the health: three bullets at 15.6.
    shoot(ctx, 2, HEAD)
    expect(enemy.wounds.armLeft).toBe(false)
    shoot(ctx, 1, HEAD)
    expect([enemy.wounds.armLeft, enemy.height]).toEqual([true, stood])
    expect(torn).toHaveLength(1)

    const crawler = zombie("zombie-standard", events)
    const [height, speed] = [crawler.height, crawler.speed]
    const low = setup({
      weapons: ["pistol"],
      enemies: [crawler],
    })

    // The legs go at 45 %: three bullets at 19.5.
    shoot(low, 3, LEGS)

    expect(crawler.wounds.legs).toBe(true)
    expect(crawler.height).toBeCloseTo(height * WOUND_TUNING.crawlHeightFactor)
    expect(crawler.speed).toBeCloseTo(speed * WOUND_TUNING.crawlSpeedFactor)
    expect(torn).toHaveLength(2)
  })

  it("opens a hole in the body of a shot that took a third of its health there", () => {
    const pistol = zombie("zombie-standard", new EventBus())
    shoot(
      setup({
        weapons: ["pistol"],
        enemies: [pistol],
      }),
      3,
      BODY,
    )
    expect(pistol.wounds.holes).toHaveLength(0)

    const sniper = zombie("zombie-standard", new EventBus())
    shoot(
      setup({
        weapons: ["sniper"],
        enemies: [sniper],
      }),
      1,
      BODY,
    )
    expect(sniper.wounds.holes).toHaveLength(1)
  })

  it("finds no zone on the king nor on his tiger, and only the head on the plated ones", () => {
    for (const kind of [BOSS.king, BOSS.tiger]) {
      expect(taken(kind, "pistol", HEAD), kind).toBe(taken(kind, "pistol", BODY))
    }

    for (const kind of ["zombie-armored", "zombie-mutant"]) {
      const body = taken(kind, "pistol", BODY)
      // They stand taller than the others: the head is that much higher.
      const head = aimAt(ZOMBIES[kind as keyof typeof ZOMBIES].height * 0.92)

      expect(taken(kind, "pistol", head), kind).toBeCloseTo(body * 3)
      expect(taken(kind, "pistol", HEAD, { x: 0.3 }), kind).toBeCloseTo(body)
      expect(taken(kind, "pistol", LEGS), kind).toBeCloseTo(body)
    }
  })
})
