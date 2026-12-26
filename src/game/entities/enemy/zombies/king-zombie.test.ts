import { describe, expect, it } from 'vitest'

import { BOSS } from '../../../data/boss.ts'
import { WAVES } from '../../../data/waves.ts'
import { ZOMBIES } from '../../../data/zombies/index.ts'
import { waveQueue } from '../../../systems/progression/progression-system.ts'
import { EventBus } from '../../../core/event-bus.ts'
import { KingZombie } from './king-zombie.ts'

/** A king already set on his throne, as the last wave places him. */
function king() {
  const boss = new KingZombie({
    id: 1,
    kind: BOSS.king,
    definition: ZOMBIES['zombie-king'],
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

describe('the zombified king', () => {
  it('cannot be hurt on his throne nor while he rises', () => {
    const boss = king()
    expect(boss.attacksAt(0)).toEqual([])
    expect(boss.isAttacked(100)).toBe(0)
    boss.wake()
    expect(boss.attackName).toBe('intro_rise')
    expect(boss.isAttacked(100)).toBe(0)
    settle(boss)
    expect(boss.isAttacked(100)).toBe(100)
  })

  it('has one bar in three thirds, each harder, with more blows', () => {
    const boss = king()
    boss.wake()
    settle(boss)
    expect(boss.attacksAt(0)).toHaveLength(3)

    boss.isAttacked(900)
    expect([boss.hp, boss.stage]).toEqual([600, 1])
    expect(boss.attackName).toBe('phase_enrage')
    boss.advanceAttack(4.5)
    expect(boss.attackName).toBe('summon_horde')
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

  it('takes the last wave alone with his tiger', () => {
    expect(waveQueue(WAVES.total, 1, () => 0.5)).toEqual([
      BOSS.king,
      BOSS.tiger,
    ])
  })
})
