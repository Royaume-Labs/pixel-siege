import { describe, expect, it } from "vitest"

import { BOSS } from "@/game/data/boss"
import { WAVES } from "@/game/data/waves"
import { ZOMBIES } from "@/game/data/zombies/index"
import { waveQueue } from "@/game/systems/progression/progression-system"
import { EventBus } from "@/game/core/event-bus"
import { KingZombie } from "@/game/entities/enemy/zombies/king-zombie"
import type { SavedEnemy } from "@/shared/types/saved-run"

/** A king already set on his throne, as the last wave places him. */
function king() {
  const boss = new KingZombie({
    id: 1,
    kind: BOSS.king,
    definition: ZOMBIES["zombie-king"],
    behaviours: [],
    events: new EventBus(),
    position: { x: 0, y: 0, z: 0 },
    maxHp: 900,
  } as unknown as ConstructorParameters<typeof KingZombie>[0])
  boss.spawnT = 0
  return boss
}

/** Let the scenes under way play out. */
function settle(boss: KingZombie) {
  for (let i = 0; i < 100; i++) boss.advanceAttack(0.1)
}

describe("the zombified king", () => {
  it("cannot be hurt on his throne nor while he rises", () => {
    const boss = king()
    expect(boss.attacksAt(0)).toEqual([])
    expect(boss.isAttacked(100)).toBe(0)
    boss.wake()
    expect(boss.attackName).toBe("intro_rise")
    expect(boss.isAttacked(100)).toBe(0)
    settle(boss)
    expect(boss.isAttacked(100)).toBe(100)
  })

  it("has one bar in three thirds, each harder, with more blows", () => {
    const boss = king()
    boss.wake()
    settle(boss)
    expect(boss.attacksAt(0)).toHaveLength(3)

    boss.isAttacked(900)
    expect([boss.hp, boss.stage]).toEqual([600, 1])
    expect(boss.attackName).toBe("phase_enrage")
    boss.advanceAttack(4.5)
    expect(boss.attackName).toBe("summon_horde")
    settle(boss)
    expect(boss.attacksAt(0)).toHaveLength(5)
    expect(boss.isAttacked(100)).toBeCloseTo(60)

    boss.isAttacked(900)
    settle(boss)
    expect(boss.stage).toBe(2)
    expect(boss.attacksAt(0)).toHaveLength(6)
    boss.isAttacked(900)
    expect(boss.alive).toBe(false)
  })

  it("takes the last wave alone with his tiger", () => {
    expect(waveQueue(WAVES.total, 1, () => 0.5)).toEqual([BOSS.king, BOSS.tiger])
  })

  it("is kept by a save with his stage, his guard and the scene he queues next", () => {
    const boss = king()
    boss.wake()
    settle(boss)
    boss.isAttacked(900)
    boss.advanceAttack(2)
    // Enraged, with his horde to call once the rage is over.
    expect(boss.attackName).toBe("phase_enrage")

    const saved = JSON.parse(JSON.stringify(boss.save())) as SavedEnemy
    expect(saved.king).toMatchObject({ stage: 1, next: "summon_horde" })

    const back = king()
    back.restore(saved)

    expect([back.stage, back.attackName, back.elapsed, back.guardT, back.dormant]).toEqual([1, "phase_enrage", boss.elapsed, boss.guardT, false])
    back.advanceAttack(2.6)
    expect(back.attackName).toBe("summon_horde")
    expect(back.attacksAt(0)).toHaveLength(5)
  })

  it("is found asleep by a save that took him asleep", () => {
    const saved = JSON.parse(JSON.stringify(king().save())) as SavedEnemy
    const back = king()
    back.wake()
    back.restore(saved)

    expect(back.dormant).toBe(true)
    expect(back.isAttacked(100)).toBe(0)
  })
})
