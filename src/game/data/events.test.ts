import { describe, expect, it } from 'vitest'
import { EVENT_KINDS, EVENT_SCHEDULING, EVENTS } from './events.ts'
import { expectDeeplyFrozen } from './frozen.test-helper.ts'

describe('EVENTS', () => {
  it('keeps the event kind order', () => {
    expect(EVENT_KINDS).toMatchSnapshot()
    expect(Object.keys(EVENTS)).toEqual(EVENT_KINDS)
  })

  it('records the scheduling configuration', () => {
    expect(EVENT_SCHEDULING).toEqual({
      defaultTimer: 20,
      startTimer: 18,
      intervalMin: 17,
      intervalMax: 28,
      minSpeedDivisor: 0.8,
      minWave: 1,
      earlyWaveLimit: 2,
      earlyWaveBlocked: ['shower', 'quake'],
      earlyWaveFallback: 'meteor',
    })
  })

  it('uses the event kind as id for every definition', () => {
    for (const kind of EVENT_KINDS) {
      expect(EVENTS[kind].id).toBe(kind)
    }
  })

  it('records the meteor configuration', () => {
    expect(EVENTS.meteor).toMatchObject({
      count: 1,
      spawnDistance: { min: 4, max: 14 },
      spawnMargin: 4,
      warn: 1.5,
      delay: 0,
      meteor: {
        fallDuration: 0.72,
        startHeight: 70,
        impactHeight: 0.8,
        explosion: {
          radius: 5.2,
          enemyDamage: 130,
          playerDamage: 42,
          worldDamage: 95,
        },
      },
    })
  })

  it('records the meteor shower configuration', () => {
    expect(EVENTS.shower).toMatchObject({
      count: 8,
      spawnDistance: { min: 5, max: 24, sqrtDistribution: true },
      spawnMargin: 4,
      warn: { base: 1.3, step: 0.32 },
      delay: 0,
      meteor: EVENTS.meteor.meteor,
    })
  })

  it('records the supply drop configuration', () => {
    expect(EVENTS.supply).toEqual({
      id: 'supply',
      count: 2,
      spawnDistance: { min: 5, max: 13 },
      chest: {
        fallDuration: 0.95,
        lootMultiplier: 1.3,
        placement: { attempts: 20, jitter: 3, radius: 1.0 },
      },
    })
  })

  it('records the storm configuration', () => {
    expect(EVENTS.storm).toEqual({
      id: 'storm',
      duration: 13,
      fogMultiplier: 3.0,
    })
  })

  it('records the quake configuration', () => {
    expect(EVENTS.quake).toEqual({
      id: 'quake',
      duration: 2.2,
      initialShake: 0.9,
      shake: { amplitude: 0.45, waveAmplitude: 0.3, waveFrequency: 22 },
      colliderDamage: { radius: 18, destructibleDamage: 55 },
    })
  })

  it('is deeply immutable', () => {
    expectDeeplyFrozen(EVENTS)
    expectDeeplyFrozen(EVENT_KINDS)
    expectDeeplyFrozen(EVENT_SCHEDULING)

    expect(() => {
      EVENTS.storm.duration = 99
    }).toThrow(TypeError)
    expect(() => {
      EVENTS.quake.shake!.amplitude = 1
    }).toThrow(TypeError)
    expect(() => {
      EVENTS.shower.meteor!.explosion.radius = 1
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      EVENT_KINDS.push('eclipse')
    }).toThrow(TypeError)
    expect(() => {
      // @ts-expect-error -- deliberate mutation of a frozen table
      EVENT_SCHEDULING.earlyWaveBlocked.push('meteor')
    }).toThrow(TypeError)
  })
})
