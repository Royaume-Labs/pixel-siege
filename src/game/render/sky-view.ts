import * as THREE from 'three'
import type { Atmosphere } from '../world/environment/atmosphere.ts'
import { WeatherRenderer } from './weather-renderer.ts'

/*
 * Draws an `Atmosphere`: sky with sun, stars and clouds, the two scene lights
 * and the fog, falling rain, snow or dust, lightning and a warm or cold cast
 * over the screen.
 */

const DAY = { top: 0x3f86d8, horizon: 0xbcd9ee }
const DUSK = { top: 0x3b3f78, horizon: 0xf09455 }
const NIGHT = { top: 0x03050f, horizon: 0x101a30 }
/** The red sky and mist of the taken kingdom. */
export const KINGDOM_SKY = { top: 0x120812, horizon: 0x522030 }
/** The same sky once the kingdom is free. */
const FREE_SKY = { top: 0x274a86, horizon: 0xe8b07a }
/** The moon of the taken kingdom is red and close, the usual one pale. */
const RED_MOON = { colour: 0xff3a22, edge: 0.9975 }
const PALE_MOON = { colour: 0xccd9ff, edge: 0.9994 }
/** Most of a tinted sky is its own colour, the rest the hour's. */
const TINT = 0.6
const FILL = 0xd8a8b0
const FILL_BOOST = 1.1
const OVERCAST = new THREE.Color(0x6d737c)
const FALLING: Partial<Record<string, string>> = {
  rain: 'rain',
  storm: 'rain',
  snow: 'snow',
  dust: 'dust',
}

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
  private readonly precipitation = new WeatherRenderer({ count: 1500 })
  private readonly uniforms = {
    top: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    sunDirection: { value: new THREE.Vector3() },
    cloud: { value: 0 },
    night: { value: 0 },
    time: { value: 0 },
    moonColor: { value: new THREE.Color(PALE_MOON.colour) },
    moonEdge: { value: PALE_MOON.edge },
  }
  private readonly castUniforms = {
    tint: { value: new THREE.Color() },
    strength: { value: 0 },
  }
  private readonly dome: THREE.Mesh
  private readonly sunTarget = new THREE.Object3D()
  private lit: THREE.DirectionalLight | null = null
  private readonly cast: THREE.Mesh

  private tint: typeof KINGDOM_SKY | undefined

  constructor(tint?: typeof KINGDOM_SKY) {
    this.tint = tint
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
    this.cast = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: this.castUniforms,
        vertexShader:
          'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform vec3 tint; uniform float strength;
          void main() { gl_FragColor = vec4(tint, strength); }`,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    )
    this.cast.renderOrder = 1000
    for (const mesh of [this.dome, this.cast]) mesh.frustumCulled = false
    this.group.add(
      this.dome,
      this.cast,
      this.precipitation.points,
      this.sunTarget,
    )
  }

  private moon({ colour, edge }: typeof PALE_MOON) {
    this.uniforms.moonColor.value.set(colour)
    this.uniforms.moonEdge.value = edge
  }

  /** Turns the sky of the taken kingdom into a dawn, `share` going 0 to 1. */
  liberate(share: number) {
    if (!this.tint) return
    const mix = (from: number, to: number) =>
      new THREE.Color(from).lerp(new THREE.Color(to), share).getHex()
    this.tint = {
      top: mix(KINGDOM_SKY.top, FREE_SKY.top),
      horizon: mix(KINGDOM_SKY.horizon, FREE_SKY.horizon),
    }
    this.moon(share > 0.5 ? PALE_MOON : RED_MOON)
  }

  update(
    sky: Atmosphere,
    target: SkyTarget,
    camera: THREE.PerspectiveCamera,
    dt: number,
    time: number,
  ): void {
    const { top, horizon, sunDirection, cloud, night } = this.uniforms
    // Dusk colours around sunrise and sunset, then day or night ones.
    const height = THREE.MathUtils.clamp(sky.sun * 3, -1, 1)
    const other = height > 0 ? DAY : NIGHT
    const amount = Math.abs(height)
    top.value.set(DUSK.top).lerp(new THREE.Color(other.top), amount)
    horizon.value.set(DUSK.horizon).lerp(new THREE.Color(other.horizon), amount)
    const day = THREE.MathUtils.clamp(sky.sun * 2 + 0.3, 0, 1)
    const grey = Math.max(0, sky.cloud - 0.3)
    const overcast = OVERCAST.clone().multiplyScalar(0.15 + day * 0.85)
    top.value.lerp(overcast, grey)
    horizon.value.lerp(overcast, grey)
    if (this.tint) {
      top.value.lerp(new THREE.Color(this.tint.top), TINT)
      horizon.value.lerp(new THREE.Color(this.tint.horizon), TINT)
    }
    cloud.value = sky.cloud
    night.value = 1 - day
    this.uniforms.time.value = time * (0.5 + sky.wind * 2)

    const angle = ((sky.hour - 6) / 24) * Math.PI * 2
    sunDirection.value.set(Math.cos(angle), Math.sin(angle), 0.35).normalize()

    target.scene.background = null
    target.fog.color.copy(horizon.value)
    target.fog.density = sky.fog
    const flash = sky.flash * 3
    // Filmic response: bright sun rolls off instead of clipping.
    target.webgl.toneMapping = THREE.ACESFilmicToneMapping
    target.webgl.toneMappingExposure = 1.15
    if (this.lit !== target.sunLight) this.castShadows(target)

    // By night the same light stands in for the moon. It follows the viewer in
    // steps, so shadow edges do not crawl.
    const snap = (value: number) =>
      Math.round(value / SHADOW_STEP) * SHADOW_STEP
    const at = camera.position
    this.sunTarget.position.set(snap(at.x), snap(at.y), snap(at.z))
    target.sunLight.position
      .copy(sunDirection.value)
      .multiplyScalar(sky.sun >= 0 ? 150 : -150)
      .add(this.sunTarget.position)
    target.sunLight.color.set(sky.sun > 0.25 ? 0xffffff : 0xffc08a)
    if (sky.sun < 0) target.sunLight.color.set(0x8fa6ff)
    target.sunLight.intensity =
      (0.25 + day * 1.7) * (1 - sky.cloud * 0.55) + flash
    target.hemisphereLight.color.copy(horizon.value).lerp(top.value, 0.4)
    // Moonlit air: without it the walls away from any lamp are pure black.
    target.hemisphereLight.color.lerp(MOONLIGHT, (1 - day) * 0.8)
    target.hemisphereLight.groundColor.set(0x4a4438)
    target.hemisphereLight.intensity = 0.7 + day * 0.6 + flash
    if (this.tint) {
      // Dark, but what stands in the street must still be read.
      target.hemisphereLight.color.set(FILL)
      target.hemisphereLight.intensity += FILL_BOOST
      target.webgl.toneMappingExposure = 1.35
    }

    this.dome.position.copy(camera.position)
    this.dome.scale.setScalar(camera.far * 0.5)

    const kind = FALLING[sky.weather]
    this.precipitation.points.visible = Boolean(kind) && sky.fall > 0.05
    if (kind && this.precipitation.points.visible) {
      if (this.precipitation.kind !== kind) this.precipitation.setWeather(kind)
      this.precipitation.material.opacity =
        this.precipitation.config.opacity * sky.fall
      // Larger than the legacy points, which vanish against a bright sky.
      this.precipitation.material.size = this.precipitation.config.size * 2
      this.precipitation.update(dt * (0.6 + sky.wind), camera)
    }

    // Hot places look warmer, cold ones bluer; lightning whitens the screen.
    const { tint, strength } = this.castUniforms
    const heat = THREE.MathUtils.clamp((sky.temperature - 26) / 16, 0, 1)
    const cold = THREE.MathUtils.clamp((8 - sky.temperature) / 20, 0, 1)
    tint.value.set(heat > cold ? 0xff8a2a : 0x4f8dff)
    strength.value = Math.max(heat, cold) * 0.14
    if (sky.flash > 0) {
      tint.value.set(0xeef4ff)
      strength.value = sky.flash * 0.45
    }
  }

  private castShadows(target: SkyTarget) {
    this.lit = target.sunLight
    if (target.webgl.shadowMap) {
      target.webgl.shadowMap.enabled = true
      target.webgl.shadowMap.type = THREE.PCFShadowMap
    }
    const { shadow } = target.sunLight
    target.sunLight.castShadow = true
    target.sunLight.target = this.sunTarget
    shadow.mapSize.set(2048, 2048)
    shadow.bias = -0.0004
    shadow.normalBias = 0.05
    shadow.camera.left = shadow.camera.bottom = -SHADOW_RANGE
    shadow.camera.right = shadow.camera.top = SHADOW_RANGE
    shadow.camera.far = 400
    shadow.camera.updateProjectionMatrix()
  }

  dispose(): void {
    this.group.removeFromParent()
    this.precipitation.dispose()
    for (const mesh of [this.dome, this.cast]) {
      mesh.geometry.dispose()
      ;(mesh.material as THREE.Material).dispose()
    }
  }
}
