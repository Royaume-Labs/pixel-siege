import { DirectionalLight, FogExp2, HemisphereLight, PerspectiveCamera, Scene } from "three"
import { describe, expect, it } from "vitest"

import { atmosphereAt } from "@/game/world/environment/atmosphere"
import { KINGDOM_SKY, SkyView, type SkyTarget } from "@/game/render/sky-view"

/** What the sky drives, once drawn at `hour`. */
const drawn = (sky: SkyView, hour: number): SkyTarget => {
  const target: SkyTarget = {
    scene: new Scene(),
    fog: new FogExp2(0x000000, 0.009),
    hemisphereLight: new HemisphereLight(0xffffff, 0x332244, 0.9),
    sunLight: new DirectionalLight(0xffffff, 1.8),
    shadowMapSize: 2048,
    drawDistance: 1,
    webgl: {},
  }
  sky.update(atmosphereAt(0, hour), target, new PerspectiveCamera(), 0)
  return target
}

describe("the sky of the kingdom", () => {
  it("leaves the night to the moon and the day to the sun", () => {
    const sky = new SkyView(KINGDOM_SKY)
    const midnight = drawn(sky, 0)
    const noon = drawn(sky, 12)

    // Dark, but what stands in the street must still be read.
    expect(midnight.hemisphereLight.intensity).toBeGreaterThan(1)
    expect(midnight.hemisphereLight.intensity).toBeLessThan(noon.hemisphereLight.intensity * 0.6)
    expect(midnight.hemisphereLight.color.b).toBeGreaterThan(midnight.hemisphereLight.color.r)
    expect(noon.hemisphereLight.color.r).toBeGreaterThan(noon.hemisphereLight.color.b)
    expect(noon.sunLight.intensity).toBeGreaterThan(midnight.sunLight.intensity * 5)
    expect(noon.webgl.toneMappingExposure!).toBeLessThan(midnight.webgl.toneMappingExposure!)
  })

  it("gives the day the sky of its hour and the night the one of the kingdom", () => {
    const taken = new SkyView(KINGDOM_SKY)
    const clear = new SkyView()

    expect(drawn(taken, 12).fog.color.b).toBeGreaterThan(drawn(clear, 12).fog.color.b / 2)
    expect(drawn(taken, 0).fog.color.r).toBeGreaterThan(drawn(clear, 0).fog.color.r * 5)
  })

  it("keeps the dawn of the freed kingdom at any hour", () => {
    const freed = new SkyView(KINGDOM_SKY)
    freed.liberate(1)

    expect(drawn(freed, 12).fog.color.r).toBeGreaterThan(drawn(freed, 12).fog.color.b)
  })

  it("sizes the shadow map as the quality asks, and sizes it again when the quality changes", () => {
    const sky = new SkyView()
    const camera = new PerspectiveCamera()
    const atmosphere = atmosphereAt(0, 12)
    const target: SkyTarget = {
      scene: new Scene(),
      fog: new FogExp2(0x000000, 0.009),
      hemisphereLight: new HemisphereLight(0xffffff, 0x332244, 0.9),
      sunLight: new DirectionalLight(0xffffff, 1.8),
      shadowMapSize: 2048,
      drawDistance: 1,
      webgl: {},
    }

    sky.update(atmosphere, target, camera, 0)
    expect(target.sunLight.shadow.mapSize.toArray()).toEqual([2048, 2048])
    expect(target.sunLight.castShadow).toBe(true)

    target.shadowMapSize = 1024
    sky.update(atmosphere, target, camera, 0)
    expect(target.sunLight.shadow.mapSize.toArray()).toEqual([1024, 1024])

    // No shadow asked for: the sun keeps a small map, that nothing redraws.
    target.shadowMapSize = 0
    sky.update(atmosphere, target, camera, 0)
    expect(target.sunLight.shadow.mapSize.toArray()).toEqual([256, 256])
  })

  it("thickens the fog as the kingdom is drawn nearer, so where the drawing stops is already hidden", () => {
    const sky = new SkyView()
    const camera = new PerspectiveCamera()
    const atmosphere = atmosphereAt(0, 12)
    const target: SkyTarget = {
      scene: new Scene(),
      fog: new FogExp2(0x000000, 0.009),
      hemisphereLight: new HemisphereLight(0xffffff, 0x332244, 0.9),
      sunLight: new DirectionalLight(0xffffff, 1.8),
      shadowMapSize: 2048,
      drawDistance: 1,
      webgl: {},
    }

    sky.update(atmosphere, target, camera, 0)
    const whole = target.fog.density
    expect(whole).toBeCloseTo(0.0035)

    target.drawDistance = 0.5
    sky.update(atmosphere, target, camera, 0)
    expect(target.fog.density).toBeCloseTo(whole * 2)
  })
})
