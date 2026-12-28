import * as THREE from "three"
import type { Atmosphere } from "@/game/world/environment/atmosphere"

/*
 * Draws an `Atmosphere`: the sky with its sun, stars and clouds, the two lights
 * of the scene and the fog.
 */

interface SkyColours {
  top: THREE.Color
  horizon: THREE.Color
}

const colours = ({ top, horizon }: { top: number; horizon: number }): SkyColours => ({ top: new THREE.Color(top), horizon: new THREE.Color(horizon) })

const DAY = colours({ top: 0x3f86d8, horizon: 0xbcd9ee })
const DUSK = colours({ top: 0x3b3f78, horizon: 0xf09455 })
const NIGHT = colours({ top: 0x03050f, horizon: 0x101a30 })
/** The red sky and mist of the taken kingdom. */
export const KINGDOM_SKY = { top: 0x120812, horizon: 0x522030 }
const TAKEN = colours(KINGDOM_SKY)
/** The same sky once the kingdom is free. */
const FREE = colours({ top: 0x274a86, horizon: 0xe8b07a })
/** The moon of the taken kingdom is red and close, the usual one pale. */
const RED_MOON = { colour: 0xff3a22, edge: 0.9975 }
const PALE_MOON = { colour: 0xccd9ff, edge: 0.9994 }
/** Share of the taken sky that is the kingdom's own by night. */
const TINT = 0.6
/** How much of that share the sun thins by day, unless the kingdom is freed. */
const THINNED = 0.65
/** The red mist of the taken kingdom lights the street in the place of the sky. */
const FILL = new THREE.Color(0xd8a8b0)
const FILL_BOOST = 1.1
/** Share of that light the night keeps, so that what stands in the street can still be read. */
const FILL_BY_NIGHT = 0.45
/** Film is exposed longer by night: the day keeps its shadows instead of washing out. */
const EXPOSURE = { night: 1.35, day: 1 }
const CLOUD = 0.2
const FOG = 0.0035
/** Speed of the clouds. */
const DRIFT = 0.9

const SKY_VERTEX = `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const SKY_FRAGMENT = `
  uniform vec3 top, horizon, sunDirection;
  uniform float cloud, night, time, moonEdge;
  uniform vec3 moonColor;
  varying vec3 vDirection;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    vec3 d = normalize(vDirection);
    float up = clamp(d.y, 0.0, 1.0);
    vec3 color = mix(horizon, top, pow(up, 0.6));
    float sun = max(dot(d, sunDirection), 0.0);
    color += vec3(1.0, 0.85, 0.55) * (pow(sun, 900.0) * 2.0 + pow(sun, 8.0) * 0.18)
             * (1.0 - cloud * 0.8);
    float moon = max(dot(d, -sunDirection), 0.0);
    color += moonColor * (step(moonEdge, moon) + pow(moon, 60.0) * 0.12) * night;
    color += vec3(step(0.997, hash(floor(d.xz / (d.y + 0.2) * 250.0))))
             * night * (1.0 - cloud) * up;
    // Blocky clouds drifting on a flat layer.
    vec2 p = floor((d.xz / (d.y + 0.15) * 3.0 + time * 0.02) * 12.0) / 12.0;
    float puff = noise(p) * 0.6 + noise(p * 2.7) * 0.4;
    float cover = smoothstep(1.0 - cloud, 1.15 - cloud, puff) * smoothstep(0.02, 0.2, d.y);
    vec3 cloudColor = mix(horizon, vec3(1.0), 0.6 - night * 0.55) * (1.0 - cloud * 0.35);
    gl_FragColor = vec4(mix(color, cloudColor, cover), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export interface SkyTarget {
  scene: THREE.Scene
  fog: THREE.FogExp2
  hemisphereLight: THREE.HemisphereLight
  sunLight: THREE.DirectionalLight
  /** Half side of the shadow map the quality asks, in pixels; 0 for none. */
  shadowMapSize: number
  /** How far the kingdom is drawn, 1 for all of it: the fog thickens as it shortens. */
  drawDistance: number
  webgl: {
    shadowMap?: {
      enabled: boolean
      type: THREE.ShadowMapType
      autoUpdate?: boolean
      needsUpdate?: boolean
    }
    toneMapping?: THREE.ToneMapping
    toneMappingExposure?: number
  }
}

/** Half side of the square around the viewer where the sun casts shadows. */
const SHADOW_RANGE = 70
const SHADOW_STEP = 2

const MOONLIGHT = new THREE.Color(0x8296cc)

export class SkyView {
  readonly group = new THREE.Group()
  private readonly uniforms = {
    top: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    sunDirection: { value: new THREE.Vector3() },
    cloud: { value: CLOUD },
    night: { value: 0 },
    time: { value: 0 },
    moonColor: { value: new THREE.Color(PALE_MOON.colour) },
    moonEdge: { value: PALE_MOON.edge },
  }
  private readonly dome: THREE.Mesh
  private readonly sunTarget = new THREE.Object3D()
  private lit: THREE.DirectionalLight | null = null
  /** Half side of the shadow map last given to the sun. */
  private sized = 0

  private tint: SkyColours | undefined
  /** How far the kingdom is freed, 0 to 1. */
  private freed = 0

  constructor(tint?: typeof KINGDOM_SKY) {
    this.tint = tint && colours(tint)
    this.moon(tint ? RED_MOON : PALE_MOON)
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 16),
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: SKY_VERTEX,
        fragmentShader: SKY_FRAGMENT,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    )
    this.dome.renderOrder = -1
    this.dome.frustumCulled = false
    this.group.add(this.dome, this.sunTarget)
  }

  private moon({ colour, edge }: typeof PALE_MOON) {
    this.uniforms.moonColor.value.set(colour)
    this.uniforms.moonEdge.value = edge
  }

  /** Turns the sky of the taken kingdom into a dawn, `share` going 0 to 1. */
  liberate(share: number) {
    if (!this.tint) return

    this.freed = share
    this.tint.top.copy(TAKEN.top).lerp(FREE.top, share)
    this.tint.horizon.copy(TAKEN.horizon).lerp(FREE.horizon, share)
    this.moon(share > 0.5 ? PALE_MOON : RED_MOON)
  }

  update(sky: Atmosphere, target: SkyTarget, camera: THREE.PerspectiveCamera, time: number): void {
    const { top, horizon, sunDirection, night } = this.uniforms
    // Dusk colours around sunrise and sunset, then day or night ones.
    const height = THREE.MathUtils.clamp(sky.sun * 3, -1, 1)
    const other = height > 0 ? DAY : NIGHT
    const amount = Math.abs(height)
    top.value.copy(DUSK.top).lerp(other.top, amount)
    horizon.value.copy(DUSK.horizon).lerp(other.horizon, amount)
    const day = THREE.MathUtils.clamp(sky.sun * 2 + 0.3, 0, 1)

    if (this.tint) {
      // The kingdom's own sky owns the night; under the sun it thins, or the
      // day would never show. The freed kingdom keeps its dawn at any hour.
      const curse = TINT * (1 - THINNED * day * (1 - this.freed))
      top.value.lerp(this.tint.top, curse)
      horizon.value.lerp(this.tint.horizon, curse)
    }

    night.value = 1 - day
    this.uniforms.time.value = time * DRIFT

    const angle = ((sky.hour - 6) / 24) * Math.PI * 2
    sunDirection.value.set(Math.cos(angle), Math.sin(angle), 0.35).normalize()

    target.scene.background = null
    target.fog.color.copy(horizon.value)
    // The fog thickens as the kingdom is drawn nearer: where the drawing stops, the fog already hides it.
    target.fog.density = FOG / (target.drawDistance || 1)
    // Filmic response: bright sun rolls off instead of clipping.
    target.webgl.toneMapping = THREE.ACESFilmicToneMapping
    target.webgl.toneMappingExposure = 1.15
    if (this.lit !== target.sunLight || this.sized !== target.shadowMapSize) this.castShadows(target)

    // By night the same light stands in for the moon. It follows the viewer in
    // steps, so shadow edges do not crawl.
    const snap = (value: number) => Math.round(value / SHADOW_STEP) * SHADOW_STEP
    const at = camera.position
    this.sunTarget.position.set(snap(at.x), snap(at.y), snap(at.z))
    target.sunLight.position
      .copy(sunDirection.value)
      .multiplyScalar(sky.sun >= 0 ? 150 : -150)
      .add(this.sunTarget.position)
    target.sunLight.color.set(sky.sun > 0.25 ? 0xffffff : 0xffc08a)
    if (sky.sun < 0) target.sunLight.color.set(0x8fa6ff)
    target.sunLight.intensity = (0.25 + day * 1.7) * (1 - CLOUD * 0.55)
    target.hemisphereLight.color.copy(horizon.value).lerp(top.value, 0.4)
    // Moonlit air: without it the walls away from any lamp are pure black.
    target.hemisphereLight.color.lerp(MOONLIGHT, (1 - day) * 0.8)
    target.hemisphereLight.groundColor.set(0x4a4438)
    target.hemisphereLight.intensity = 0.7 + day * 0.6

    if (this.tint) {
      // The red mist scatters the sun: it lights the street from every side by
      // day, and the night keeps a share of it for what stands in the street.
      target.hemisphereLight.color.lerp(FILL, day)
      target.hemisphereLight.intensity += FILL_BOOST * (FILL_BY_NIGHT + (1 - FILL_BY_NIGHT) * day)
      target.webgl.toneMappingExposure = EXPOSURE.night + (EXPOSURE.day - EXPOSURE.night) * day
    }

    this.dome.position.copy(camera.position)
    this.dome.scale.setScalar(camera.far * 0.5)
  }

  private castShadows(target: SkyTarget) {
    const first = this.lit !== target.sunLight
    this.lit = target.sunLight
    this.sized = target.shadowMapSize

    if (target.webgl.shadowMap) {
      target.webgl.shadowMap.enabled = true
      target.webgl.shadowMap.type = THREE.PCFShadowMap
    }

    const { shadow } = target.sunLight
    target.sunLight.castShadow = true
    target.sunLight.target = this.sunTarget
    // No shadow asked for: the sun keeps a small map, that nothing redraws.
    const size = target.shadowMapSize || 256

    if (!first && shadow.map) {
      shadow.map.dispose()
      shadow.map = null
    }

    shadow.mapSize.set(size, size)
    shadow.bias = -0.0004
    shadow.normalBias = 0.05
    shadow.camera.left = shadow.camera.bottom = -SHADOW_RANGE
    shadow.camera.right = shadow.camera.top = SHADOW_RANGE
    shadow.camera.far = 400
    shadow.camera.updateProjectionMatrix()
  }

  dispose(): void {
    this.group.removeFromParent()
    this.dome.geometry.dispose()
    ;(this.dome.material as THREE.Material).dispose()
  }
}
