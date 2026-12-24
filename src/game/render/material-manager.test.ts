import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { MaterialManager, shadeHex } from './material-manager.ts'

describe('shadeHex', () => {
  it('darkens and brightens hex colours like the legacy helper', () => {
    expect(shadeHex(0x808080, 1)).toBe(0x808080)
    expect(shadeHex(0x808080, 0.5)).toBeLessThan(0x808080)
    expect(shadeHex(0x000000, 3)).toBe(0x000000)
    expect(shadeHex(0xffffff, 0.5)).toBeGreaterThan(0)
    expect(shadeHex(0xffffff, 0.5)).toBeLessThan(0xffffff)
  })
})

describe('MaterialManager', () => {
  it('creates Lambert materials and reuses compatible configurations', () => {
    const manager = new MaterialManager()

    const first = manager.getMaterial(0x44d3ff)
    const second = manager.getMaterial(0x44d3ff)

    expect(first).toBeInstanceOf(THREE.MeshLambertMaterial)
    expect(second).toBe(first)
    expect(first.color.getHex()).toBe(0x44d3ff)
    expect(manager.size).toBe(1)
  })

  it('separates configurations into distinct cached materials', () => {
    const manager = new MaterialManager()

    const lambert = manager.getMaterial(0x44d3ff)
    const basic = manager.getMaterial(0x44d3ff, { basic: true })
    const transparent = manager.getMaterial(0x44d3ff, {
      transparent: true,
      opacity: 0.5,
    })
    const emissive = manager.getEmissive(0x44d3ff)

    expect(basic).toBeInstanceOf(THREE.MeshBasicMaterial)
    expect(emissive).toBeInstanceOf(THREE.MeshBasicMaterial)
    expect(new Set([lambert, basic, transparent, emissive]).size).toBe(4)
    expect(manager.getEmissive(0x44d3ff)).toBe(emissive)
    expect(
      manager.getMaterial(0x44d3ff, { opacity: 0.5, transparent: true }),
    ).toBe(transparent)
    expect(manager.size).toBe(4)
  })

  it('assigns textures and configures pixel-art filtering', () => {
    const manager = new MaterialManager()
    const texture = new THREE.Texture()

    const material = manager.getMaterial(0xffffff, {
      texture,
      pixelArt: true,
      repeat: [18, 18],
    })

    expect(material.map).toBe(texture)
    expect(texture.magFilter).toBe(THREE.NearestFilter)
    expect(texture.minFilter).toBe(THREE.LinearMipmapLinearFilter)
    expect(texture.wrapS).toBe(THREE.RepeatWrapping)
    expect(texture.wrapT).toBe(THREE.RepeatWrapping)
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace)
    expect(texture.repeat.toArray()).toEqual([18, 18])
    expect(
      manager.getMaterial(0xffffff, {
        texture,
        pixelArt: true,
        repeat: [18, 18],
      }),
    ).toBe(material)

    const otherTexture = new THREE.Texture()
    const other = manager.getMaterial(0xffffff, { texture: otherTexture })
    expect(other).not.toBe(material)
    expect(other.map).toBe(otherTexture)
  })

  it('rejects invalid colors', () => {
    const manager = new MaterialManager()

    // @ts-expect-error: deliberately invalid input
    expect(() => manager.getMaterial('red')).toThrow(TypeError)
    expect(() => manager.getEmissive(Number.NaN)).toThrow(TypeError)
    // @ts-expect-error: deliberately invalid input
    expect(() => manager.configurePixelTexture(null)).toThrow(TypeError)
  })

  it('disposes every owned material and becomes unusable', () => {
    const manager = new MaterialManager()
    const lambert = manager.getMaterial(0x123456)
    const emissive = manager.getEmissive(0xabcdef)
    const lambertDispose = vi.spyOn(lambert, 'dispose')
    const emissiveDispose = vi.spyOn(emissive, 'dispose')

    manager.dispose()
    manager.dispose()

    expect(lambertDispose).toHaveBeenCalledTimes(1)
    expect(emissiveDispose).toHaveBeenCalledTimes(1)
    expect(manager.size).toBe(0)
    expect(manager.disposed).toBe(true)
    expect(() => manager.getMaterial(0x123456)).toThrow('disposed')
  })
})
