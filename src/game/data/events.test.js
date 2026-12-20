import { describe, expect, it } from 'vitest'
import { EVENT_KINDS, EVENT_SCHEDULING, EVENTS } from './events.js'
import {
  expectDeeplyFrozen,
  expectLegacySnippet,
  extractLegacyLiteral,
  readLegacySource,
} from './legacy-source.test-helper.js'

const legacySource = readLegacySource()

// The legacy code has no EVENTS table: each value below is cross-checked
// against the exact legacy statement it was extracted from.
describe('EVENTS', () => {
  it('keeps the legacy event kind order', () => {
    const legacyKinds = extractLegacyLiteral(legacySource, 'const EVENT_KINDS=')

    expect(EVENT_KINDS).toEqual(legacyKinds)
    expect(Object.keys(EVENTS)).toEqual(legacyKinds)
  })

  it('records the legacy scheduling configuration', () => {
    expectLegacySnippet(legacySource, 'eventTimer:20, eventCd:0')
    expectLegacySnippet(legacySource, 'G.eventTimer=18;')
    expectLegacySnippet(
      legacySource,
      'G.eventTimer=rnd(17,28)/Math.max(0.8,G.diff.speed);',
    )
    expectLegacySnippet(legacySource, 'if(G.waveActive&&G.wave>=1){')
    expectLegacySnippet(
      legacySource,
      'let kind=EVENT_KINDS[Math.floor(Math.random()*EVENT_KINDS.length)];',
    )
    expectLegacySnippet(
      legacySource,
      "if(G.wave<2&&(kind==='shower'||kind==='quake')) kind='meteor';",
    )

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
    expectLegacySnippet(legacySource, 'const a=rng()*TAU, d=lerp(4,14,rng());')
    expectLegacySnippet(
      legacySource,
      'x=clamp(P.pos.x+Math.cos(a)*d,-HALF+4,HALF-4), z=clamp(P.pos.z+Math.sin(a)*d,-HALF+4,HALF-4);',
    )
    expectLegacySnippet(legacySource, 'addMeteor(x,z,1.5,0);')
    expectLegacySnippet(legacySource, 'const f=clamp(m.fallT/0.72,0,1);')
    expectLegacySnippet(legacySource, 'const y=70*(1-f*f);')
    expectLegacySnippet(legacySource, 'm.mesh.position.set(m.x,70,m.z);')
    expectLegacySnippet(legacySource, 'explode(m.x,0.8,m.z, 5.2, 130, 42, 95);')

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
    expectLegacySnippet(legacySource, 'for(let i=0;i<8;i++){')
    expectLegacySnippet(legacySource, 'd=lerp(5,24,Math.sqrt(rng()));')
    expectLegacySnippet(legacySource, 'addMeteor(x,z,1.3+i*0.32,0);')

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
    expectLegacySnippet(legacySource, 'for(let i=0;i<2;i++){')
    expectLegacySnippet(legacySource, 'd=lerp(5,13,rng());')
    expectLegacySnippet(
      legacySource,
      'addSupplyChest(P.pos.x+Math.cos(a)*d, P.pos.z+Math.sin(a)*d);',
    )
    expectLegacySnippet(legacySource, 'fallT:0.95')
    expectLegacySnippet(legacySource, 'G.diff.loot*1.3')
    expectLegacySnippet(
      legacySource,
      'while(!isFreeSpot(px,pz,1.0)&&tries<20){ px=x+rnd(-3,3); pz=z+rnd(-3,3); tries++; }',
    )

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
    expectLegacySnippet(legacySource, 'G.stormT=13;')
    expectLegacySnippet(
      legacySource,
      'const targetFog=G.theme.fogD*(G.stormT>0?3.0:1);',
    )

    expect(EVENTS.storm).toEqual({
      id: 'storm',
      duration: 13,
      fogMultiplier: 3.0,
    })
  })

  it('records the quake configuration', () => {
    expectLegacySnippet(
      legacySource,
      'G.quakeT=2.2; G.shake=Math.max(G.shake,0.9);',
    )
    expectLegacySnippet(
      legacySource,
      'G.shake=Math.max(G.shake,0.45+0.3*Math.sin(G.quakeT*22));',
    )
    expectLegacySnippet(
      legacySource,
      'if(Math.hypot(cx-P.pos.x,cz-P.pos.z)<18) damageCollider(c,55,cx,1,cz);',
    )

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
      EVENTS.quake.shake.amplitude = 1
    }).toThrow(TypeError)
    expect(() => {
      EVENTS.shower.meteor.explosion.radius = 1
    }).toThrow(TypeError)
    expect(() => {
      EVENT_KINDS.push('eclipse')
    }).toThrow(TypeError)
    expect(() => {
      EVENT_SCHEDULING.earlyWaveBlocked.push('meteor')
    }).toThrow(TypeError)
  })
})
