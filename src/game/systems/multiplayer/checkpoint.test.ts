import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '@/game/core/event-bus'
import { DIFFICULTIES } from '@/game/data/difficulties'
import { SpawnManager } from '@/game/world/spawn-manager'
import type { EnemySystem } from '@/game/systems/enemies/enemy-system'
import { LootSystem } from '@/game/systems/progression/loot-system'
import type { ProgressionSystem } from '@/game/systems/progression/progression-system'
import { restoreRun, type Checkpoint } from '@/game/systems/multiplayer/checkpoint'

describe('restoreRun', () => {
  it('gives the chests of an old checkpoint a style the game still draws, and keeps them as they were', () => {
    const loot = new LootSystem({
      events: new EventBus(),
      world: {
        heightAt: () => 0,
        spawnManager: new SpawnManager(),
        halfExtent: 100,
        spawn: { x: 0, z: 0 },
      },
      context: () => null,
      difficulty: DIFFICULTIES.normal,
      random: () => 0,
      wave: () => 1,
    })
    const run = {
      progression: { restore: vi.fn() } as unknown as ProgressionSystem,
      enemies: {
        enemies: [],
        release: vi.fn(),
        kills: 0,
        adopt: vi.fn(),
      } as unknown as EnemySystem,
      loot,
      ground: null,
      weapons: undefined!,
    }
    // A checkpoint of before the chests of the owner names their styles of then.
    const saved = {
      difficulty: 'normal',
      progression: {} as Checkpoint['progression'],
      kills: 0,
      enemies: [],
      pickups: [],
      ground: [],
      players: [],
      chests: [
        {
          id: 1,
          x: 0,
          z: 0,
          content: { type: 'points' },
          style: 'bank',
          state: 'closed',
        },
        {
          id: 2,
          x: 5,
          z: 5,
          content: { type: 'ammo' },
          style: 'home',
          state: 'open',
        },
        {
          id: 3,
          x: 9,
          z: 9,
          content: { type: 'ammo' },
          style: 'royal',
          state: 'emptied',
        },
      ],
    } as unknown as Checkpoint

    restoreRun(run, saved)

    expect(loot.chests.map(({ style }) => style)).toEqual(['noble', 'ordinary', 'royal'])
    // One caught open had already paid out.
    expect(loot.chests.map(({ container }) => container.state)).toEqual(['closed', 'emptied', 'emptied'])
  })
})
