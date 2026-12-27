import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { PARTICLE_POOL_CAPACITY, ParticlePool } from '@/game/render/particle-pool'

describe('ParticlePool', () => {
  it('preallocates the pool capacity and buffers', () => {
    const pool = new ParticlePool()

    expect(PARTICLE_POOL_CAPACITY).toBe(1400)
    expect(pool.capacity).toBe(1400)
    expect(pool.particles).toHaveLength(1400)
    expect(pool.geometry.getAttribute('position').count).toBe(1400)
    expect(pool.geometry.getAttribute('color').count).toBe(1400)
    expect(pool.points).toBeInstanceOf(THREE.Points)
    expect(pool.points.frustumCulled).toBe(false)
    expect(pool.material).toBeInstanceOf(THREE.PointsMaterial)
    expect(pool.material.size).toBe(0.28)
    expect(pool.material.vertexColors).toBe(true)
    expect(pool.material.transparent).toBe(true)
    expect(pool.material.depthWrite).toBe(false)
    expect(pool.positions[1]).toBe(-999)
    expect(pool.aliveCount).toBe(0)
  })

  it('validates its configuration', () => {
    expect(() => new ParticlePool({ capacity: 0 })).toThrow(RangeError)
    expect(() => new ParticlePool({ capacity: 1.5 })).toThrow(RangeError)
    // @ts-expect-error: deliberately invalid input
    expect(() => new ParticlePool({ random: null })).toThrow(TypeError)
  })

  it('spawns particles, writes buffers and reuses slots in a ring', () => {
    const pool = new ParticlePool({
      capacity: 2,
      random: () => 0.5,
    })

    pool.spawn(1, 2, 3, 0.5, 1, -0.5, 1, 0xff0000, 10, 0.2)
    const first = pool.particles[0]
    expect(first).toMatchObject({ x: 1, y: 2, z: 3, vx: 0.5, vy: 1, vz: -0.5, life: 1, max: 1, gravity: 10, drag: 0.2, color: 0xff0000, size: 1 })
    expect(Array.from(pool.positions.slice(0, 3))).toEqual([1, 2, 3])
    expect(pool.colors[0]).toBeCloseTo(1)
    expect(pool.cursor).toBe(1)
    expect(pool.aliveCount).toBe(1)

    pool.spawn(4, 5, 6, 0, 0, 0, 2, 0x00ff00)
    pool.spawn(7, 8, 9, 0, 0, 0, 3, 0x0000ff)

    expect(pool.cursor).toBe(1)
    expect(pool.aliveCount).toBe(2)
    expect(pool.particles[0].x).toBe(7)
    expect(pool.particles[0].color).toBe(0x0000ff)
    expect(pool.positions[0]).toBe(7)
    expect(() => pool.spawn(0, 0, 0, 0, 0, 0, 0, 0xffffff)).toThrow(RangeError)
  })

  it('updates lifetime, gravity, drag, bounce and fades the colour', () => {
    const pool = new ParticlePool({
      capacity: 1,
      random: () => 0,
    })

    pool.spawn(0, 10, 0, 2, 0, 0, 1, 0xff0000, 10, 1)
    const positionVersion = pool.positionAttribute.version
    const colorVersion = pool.colorAttribute.version
    pool.update(0.5)

    const particle = pool.particles[0]
    expect(particle.life).toBeCloseTo(0.5)
    expect(particle.vy).toBeCloseTo(-5)
    expect(particle.y).toBeCloseTo(10 - 5 * 0.5)
    expect(particle.vx).toBeCloseTo(2 * Math.exp(-0.5))
    expect(particle.x).toBeCloseTo(0 + particle.vx * 0.5)
    expect(pool.positions[1]).toBeCloseTo(particle.y)
    expect(pool.colors[0]).toBeCloseTo(0.5)
    expect(pool.positionAttribute.version).toBe(positionVersion + 1)
    expect(pool.colorAttribute.version).toBe(colorVersion + 1)

    pool.spawn(0, 0.05, 0, 0, -10, 0, 1, 0xffffff, 10, 0)
    pool.update(0.1)
    const bounced = pool.particles[0]
    expect(bounced.y).toBe(0.03)
    expect(bounced.vy).toBeCloseTo(3.85)
  })

  it('hides expired particles at y = -999', () => {
    const pool = new ParticlePool({
      capacity: 1,
      random: () => 0,
    })
    pool.spawn(0, 1, 0, 0, 0, 0, 0.05, 0xffffff, 10, 0)

    pool.update(0.1)

    expect(pool.particles[0].life).toBeLessThanOrEqual(0)
    expect(pool.positions[1]).toBe(-999)
    expect(pool.colors[0]).toBe(0)
    expect(pool.aliveCount).toBe(0)
  })

  it('bursts particles using the injected visual random source', () => {
    const pool = new ParticlePool({
      capacity: 10,
      random: () => 0.5,
    })

    pool.burst(1, 2, 3, 4, 0xffe066, 5, 1, 6)

    expect(pool.aliveCount).toBe(4)
    expect(pool.particles[0].x).toBe(1)
    expect(pool.particles[0].y).toBe(2)
    expect(pool.particles[0].z).toBe(3)
    expect(pool.particles[0].gravity).toBe(6)
    expect(pool.particles[0].drag).toBe(1.2)
    expect(pool.particles[0].max).toBeCloseTo(1.0 * (0.6 + 0.5 * 0.7))
  })

  it('resets all particles and the ring cursor', () => {
    const pool = new ParticlePool({
      capacity: 2,
      random: () => 0.5,
    })
    pool.spawn(1, 1, 1, 0, 0, 0, 1, 0xffffff)
    pool.spawn(2, 2, 2, 0, 0, 0, 1, 0xffffff)

    pool.reset()

    expect(pool.cursor).toBe(0)
    expect(pool.aliveCount).toBe(0)
    expect(pool.positions[1]).toBe(-999)
    expect(pool.positions[4]).toBe(-999)
  })

  it('disposes geometry and material and refuses later updates', () => {
    const pool = new ParticlePool({
      capacity: 2,
      random: () => 0.5,
    })
    const geometryDispose = vi.spyOn(pool.geometry, 'dispose')
    const materialDispose = vi.spyOn(pool.material, 'dispose')
    const parent = new THREE.Group()
    parent.add(pool.points)

    pool.dispose()
    pool.dispose()

    expect(geometryDispose).toHaveBeenCalledTimes(1)
    expect(materialDispose).toHaveBeenCalledTimes(1)
    expect(pool.points.parent).toBeNull()
    expect(pool.disposed).toBe(true)
    expect(() => pool.update(0.016)).toThrow('disposed')
    expect(() => pool.spawn(0, 0, 0, 0, 0, 0, 1, 0xffffff)).toThrow('disposed')
  })
})
