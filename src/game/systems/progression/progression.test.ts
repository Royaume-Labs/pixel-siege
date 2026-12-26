import { BOSS } from '../../data/boss.ts'
import { MODS } from '../../data/mods.ts'
import { WAVES } from '../../data/waves.ts'
import { describe, expect, it } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { hashSeed, SeededRandom } from '../../core/rng.ts'
import { DIFFICULTIES } from '../../data/difficulties.ts'
import { Player } from '../../entities/player/player.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { EnemySystem } from '../enemies/enemy-system.ts'
import { createBoxWorld } from '../player/player-test-world.ts'
import {
  pickWeaponId,
  rollChestContent,
  rollEnemyDrop,
  rollRarity,
} from './loot-rolls.ts'
import { LootSystem } from './loot-system.ts'
import {
  PROGRESSION_EVENTS,
  ProgressionSystem,
  megaBossOf,
  waveQueue,
} from './progression-system.ts'

const DT = 0.05
const stream = (seed: string) => {
  const rng = new SeededRandom(hashSeed(seed))
  return () => rng.next()
}

function setup() {
  const events = new EventBus()
  const world = createBoxWorld()
  const weapons = createWeaponRegistry()
  const player = new Player({ events, position: { x: 0, y: 0, z: 0 } })
  player.weaponry.pushStartingWeapon(weapons.createInstance('pistol'))
  const difficulty = DIFFICULTIES.normal
  const enemies = new EnemySystem({
    events,
    world,
    getPlayer: () => player,
    random: stream('enemy'),
  })
  const progression = new ProgressionSystem({
    events,
    world,
    enemies,
    getPlayer: () => player,
    difficulty,
    random: stream('waves'),
  })
  const loot = new LootSystem({
    events,
    world,
    difficulty,
    random: stream('loot'),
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
      if (progression.wave !== wave || progression.phase !== 'fighting') return
      if (i % 20 !== 19) continue
      for (let j = 0; j < 12; j++) enemies.update(DT)
      for (const enemy of [...enemies.enemies]) enemy.isAttacked(1e6)
      enemies.update(DT)
    }
  }
  const finishBreak = () => {
    for (let i = 0; i <= WAVES.breakTime / DT; i++) {
      if (progression.phase !== 'break') return
      progression.update(DT)
    }
  }
  return { events, player, enemies, progression, loot, clearWave, finishBreak }
}

describe('waves', () => {
  it.each([
    [1, 60],
    [5, 76],
    [8, 88],
  ])('sizes wave %i for one player', (wave, total) => {
    expect(waveQueue(wave, 1, stream('a'))).toHaveLength(total)
  })

  it('caps a wave and only draws unlocked kinds', () => {
    expect(waveQueue(499, 1, stream('a'))).toHaveLength(WAVES.maxCount)
    expect(waveQueue(1, 1, stream('a'), 4)).toHaveLength(150)
    expect(new Set(waveQueue(1, 1, stream('a')))).toEqual(
      new Set(['zombie-standard', 'zombie-runner']),
    )
  })

  it('is deterministic for a seed', () => {
    expect(waveQueue(7, 1, stream('s'))).toEqual(waveQueue(7, 1, stream('s')))
  })

  it('never shrinks between normal waves, up to wave 500', () => {
    for (const factor of [0.7, 1, 1.5]) {
      let previous = 0
      for (let wave = 1; wave < WAVES.total; wave++) {
        if (megaBossOf(wave)) continue
        const { length } = waveQueue(wave, factor, stream('m'))
        expect(length).toBeGreaterThanOrEqual(previous)
        previous = length
      }
    }
  })

  it('grows with the number of players', () => {
    const size = (players: number) =>
      waveQueue(21, 1, stream('b'), players).length
    expect(size(2)).toBeGreaterThan(size(1))
  })

  it('completes a moment after the king of the last wave falls', () => {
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
    expect(progression.phase).toBe('completed')
  })

  it('offers three mods, then chains waves once all are owned', () => {
    const { progression, events, clearWave, finishBreak, player } = setup()
    progression.start()
    for (let wave = 1; wave <= MODS.length; wave++) {
      expect(progression.wave).toBe(wave)
      clearWave()
      expect(progression.offer).toHaveLength(
        Math.min(3, MODS.length - wave + 1),
      )
      progression.chooseMod(progression.offer[0].id)
      finishBreak()
    }
    clearWave()
    finishBreak()
    expect(progression.wave).toBe(MODS.length + 2)
    expect(progression.phase).toBe('fighting')
    expect(new Set(player.mods).size).toBe(MODS.length)
    expect(progression.score).toBeGreaterThan(0)
  })

  it('breaks between two waves, then starts the next by itself', () => {
    const { progression, enemies, clearWave } = setup()
    progression.start()
    clearWave()
    progression.chooseMod(progression.offer[0].id)
    for (let i = 0; i < (WAVES.breakTime - 1) / DT; i++) progression.update(DT)
    expect(progression.phase).toBe('break')
    expect(progression.wave).toBe(1)
    expect(enemies.enemies.filter((enemy) => enemy.alive)).toHaveLength(0)
    for (let i = 0; i < 2 / DT; i++) progression.update(DT)
    expect(progression.phase).toBe('fighting')
    expect(progression.wave).toBe(2)
  })

  it('keeps at most the live cap of enemies alive', () => {
    const { progression, enemies } = setup()
    progression.start(100)
    for (let i = 0; i < 5000; i++) progression.update(DT)
    expect(enemies.enemies).toHaveLength(WAVES.liveCap)
  })

  it('refuses a mod that is not on offer', () => {
    const { progression } = setup()
    expect(() => progression.chooseMod('hawk')).toThrow(RangeError)
  })
})

describe('mods and shield', () => {
  it('grows magazines and reserve with bigmag, once', () => {
    const { progression, player } = setup()
    const pistol = player.weaponry.current!
    const { magSize, ammo } = pistol
    progression.applyMod('bigmag')
    progression.applyMod('bigmag')
    expect(pistol.magSize).toBe(Math.round(magSize * 1.4))
    expect(pistol.mag).toBe(pistol.magSize)
    expect(pistol.ammo).toBe(Math.round(ammo * 1.4))
  })

  it('shortens the dash cooldown', () => {
    const { progression, player } = setup()
    progression.applyMod('dashplus')
    expect(player.movement.dashCooldown).toBe(1.4)
  })

  it('runs the shield out into its cooldown', () => {
    const { progression, player } = setup()
    player.shieldT = DT
    progression.update(DT)
    expect(player.shieldT).toBeLessThanOrEqual(0)
    expect(player.shieldCd).toBe(12)
  })
})

describe('loot rolls', () => {
  it('follows the legacy thresholds', () => {
    expect(
      [0.01, 0.1, 0.3, 0.5, 0.9].map((r) => rollRarity(() => r, 1)),
    ).toEqual([4, 3, 2, 1, 0])
    expect(
      [0.1, 0.35, 0.44, 0.5].map((r) => rollEnemyDrop(() => r, 1)),
    ).toEqual(['ammo', 'apple', 'health', null])
    expect(
      [0.6, 0.8, 0.9, 0.95, 0.99].map(
        (r) => rollChestContent(() => r, { loot: 1, wave: 1 }).type,
      ),
    ).toEqual(['ammo', 'health', 'shield', 'points', 'maxhp'])
    expect(pickWeaponId(() => 0, 1)).toBe('pistol')
  })
})

describe('LootSystem', () => {
  it('collects a pickup the player stands on', () => {
    const { loot, player } = setup()
    player.isAttacked(50)
    loot.spawnPickup('health', 0, 0)
    for (let i = 0; i < 40; i++) loot.update(DT)
    expect(player.hp).toBe(player.maxHp - 50 + 28)
    expect(loot.pickups).toHaveLength(0)
  })

  it('expires a pickup left alone', () => {
    const { loot } = setup()
    loot.spawnPickup('ammo', 20, 20)
    for (let i = 0; i < 36 / DT; i++) loot.update(DT)
    expect(loot.pickups).toHaveLength(0)
  })

  it('opens a chest once', () => {
    const { loot, progression } = setup()
    const chest = loot.addChest(1, 0)
    chest.content = { type: 'points' }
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

  it('accepts new reward types and refuses duplicates', () => {
    const { loot } = setup()
    loot.registerReward('pickup', 'coin', ({ addScore }) => addScore(1))
    expect(() => loot.spawnPickup('coin', 9, 9)).not.toThrow()
    expect(() => loot.registerReward('chest', 'ammo', () => {})).toThrow(
      RangeError,
    )
  })

  it('leaves the two heavy drops of a brute', () => {
    const { loot, enemies } = setup()
    const brute = enemies.spawn('brute', { x: 20, z: 0 })
    for (let i = 0; i < 12; i++) enemies.update(DT)
    brute.isAttacked(1e6)
    expect(loot.pickups.length).toBeGreaterThanOrEqual(2)
  })
})
