import { describe, expect, it } from 'vitest'

import { createEnemyRegistry } from '../../systems/enemies/enemy-registry.ts'
import { EventBus } from '../../core/event-bus.ts'
import { DIFFICULTIES } from '../difficulties.ts'
import { ZOMBIES, type ZombieKind } from './index.ts'
import { zombieSheet } from './sheet.ts'

describe('zombie sheet', () => {
  it.each(Object.keys(ZOMBIES) as ZombieKind[])(
    '%s announces the health it really has and names every blow',
    (kind) => {
      const enemy = createEnemyRegistry().create(kind, {
        id: 1,
        position: { x: 0, y: 0, z: 0 },
        difficulty: DIFFICULTIES.normal,
        wave: 30,
        events: new EventBus(),
        random: () => 0.5,
      })
      const sheet = zombieSheet(kind, 30)
      expect(sheet.hpMax).toBe(
        Math.round(
          (enemy.maxHp / ZOMBIES[kind].hp / DIFFICULTIES.normal.hp) *
            ZOMBIES[kind].hp,
        ),
      )
      for (const attack of sheet.attacks) expect(attack.name).toBeTruthy()
    },
  )
})
