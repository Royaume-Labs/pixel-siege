import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { THEMES } from '../data/themes.ts'
import { CameraManager } from './camera-manager.ts'
import {
  DEFAULT_WEATHER,
  WEATHER_PARTICLE_COUNT,
  WEATHER_VARIANTS,
  WeatherRenderer,
} from './weather-renderer.ts'

describe('WeatherRenderer', () => {
  it('preserves the five legacy weather variants', () => {
    expect(Object.keys(WEATHER_VARIANTS)).toEqual([
      'rain',
      'dust',
      'embers',
      'snow',
      'spores',
    ])
    expect(WEATHER_VARIANTS.rain).toEqual({
      color: 0x9ff0ff,
      velocityY: -32,
      opacity: 0.5,
      size: 0.1,
      drift: 2,
    })
    expect(WEATHER_VARIANTS.dust).toEqual({
      color: 0xe0c090,
      velocityY: -1.2,
      opacity: 0.34,
      size: 0.16,
      drift: 7,
    })
    expect(WEATHER_VARIANTS.embers).toEqual({
      color: 0xff9a4a,
      velocityY: 2.5,
      opacity: 0.8,
      size: 0.14,
      drift: 3,
    })
    expect(WEATHER_VARIANTS.snow).toEqual({
      color: 0xffffff,
      velocityY: -5,
      opacity: 0.85,
      size: 0.2,
      drift: 2,
    })
    expect(WEATHER_VARIANTS.spores).toEqual({
      color: 0xa0ff3e,
      velocityY: 0.8,
      opacity: 0.6,
      size: 0.18,
      drift: 2,
    })
  })

  it('preallocates the legacy particle cloud', () => {
    const weather = new WeatherRenderer()

    expect(WEATHER_PARTICLE_COUNT).toBe(600)
    expect(weather.count).toBe(600)
    expect(weather.particles).toHaveLength(600)
    expect(weather.geometry.getAttribute('position').count).toBe(600)
    expect(weather.points).toBeInstanceOf(THREE.Points)
    expect(weather.points.frustumCulled).toBe(false)
    expect(weather.material).toBeInstanceOf(THREE.PointsMaterial)
    expect(weather.material.depthWrite).toBe(false)
    expect(weather.material.transparent).toBe(true)
    expect(weather.kind).toBe('dust')
  })

  it('validates its configuration', () => {
    expect(() => new WeatherRenderer({ count: 0 })).toThrow(RangeError)
    expect(() => new WeatherRenderer({ count: 2.5 })).toThrow(RangeError)
    // @ts-expect-error: deliberately invalid input
    expect(() => new WeatherRenderer({ random: null })).toThrow(TypeError)
  })

  it('applies a weather variant to the point material', () => {
    const weather = new WeatherRenderer({ count: 1, random: () => 0 })

    weather.setWeather('snow')

    expect(weather.kind).toBe('snow')
    expect(weather.config).toBe(WEATHER_VARIANTS.snow)
    expect(weather.material.color.getHex()).toBe(0xffffff)
    expect(weather.material.opacity).toBe(0.85)
    expect(weather.material.size).toBe(0.2)

    weather.setWeather('unknown')
    expect(weather.config).toBe(DEFAULT_WEATHER)
    expect(weather.material.color.getHex()).toBe(0xffffff)
    expect(weather.material.opacity).toBe(0.4)
    expect(weather.material.size).toBe(0.14)

    weather.setWeather('toString')
    expect(weather.config).toBe(DEFAULT_WEATHER)
  })

  it('selects the weather of a theme', () => {
    const weather = new WeatherRenderer({ count: 1, random: () => 0 })
    const neon = THEMES.find((theme) => theme.id === 'neon')

    weather.applyTheme(neon!)

    expect(weather.kind).toBe('rain')
    expect(weather.material.color.getHex()).toBe(WEATHER_VARIANTS.rain.color)
    // @ts-expect-error: deliberately invalid input
    expect(() => weather.applyTheme(null)).toThrow(TypeError)
  })

  it('moves particles and wraps them around the camera', () => {
    const weather = new WeatherRenderer({ count: 1, random: () => 0 })
    const camera = new CameraManager()
    camera.camera.position.set(0, 0, 0)

    weather.setWeather('dust')
    weather.update(0.1, camera)

    const particle = weather.particles[0]
    expect(particle.y).toBeCloseTo(-0.12)
    expect(particle.x).toBe(-36)
    expect(particle.z).toBe(-36)
    expect(weather.geometry.getAttribute('position').getY(0)).toBeCloseTo(-0.12)
    expect(weather.time).toBeCloseTo(0.1)
    // @ts-expect-error: deliberately invalid input
    expect(() => weather.update(0.016, {})).toThrow(TypeError)
  })

  it('wraps particles below and above the camera vertically', () => {
    const falling = new WeatherRenderer({ count: 1, random: () => 0 })
    falling.setWeather('dust')
    falling.update(10, { position: { x: 0, y: 0, z: 0 } })
    expect(falling.particles[0].y).toBeCloseTo(20)

    const rising = new WeatherRenderer({ count: 1, random: () => 0 })
    rising.setWeather('embers')
    rising.update(10, { position: { x: 0, y: 0, z: 0 } })
    expect(rising.particles[0].y).toBeCloseTo(25 - 32)
  })

  it('disposes geometry and material and refuses later updates', () => {
    const weather = new WeatherRenderer({ count: 1, random: () => 0 })
    const geometryDispose = vi.spyOn(weather.geometry, 'dispose')
    const materialDispose = vi.spyOn(weather.material, 'dispose')
    const parent = new THREE.Group()
    parent.add(weather.points)

    weather.dispose()
    weather.dispose()

    expect(geometryDispose).toHaveBeenCalledTimes(1)
    expect(materialDispose).toHaveBeenCalledTimes(1)
    expect(weather.points.parent).toBeNull()
    expect(weather.disposed).toBe(true)
    expect(() => weather.setWeather('rain')).toThrow('disposed')
    expect(() =>
      weather.update(0.016, { position: { x: 0, y: 0, z: 0 } }),
    ).toThrow('disposed')
  })
})
