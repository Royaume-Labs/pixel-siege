/* The materials of the models, under the names Blender gives them. */
import * as THREE from "three"
import { createBuildingTextures } from "@/game/render/royaume/building-textures"
import type { Context } from "@/game/render/royaume/context"
import { FLICKER, surface } from "@/game/render/royaume/surface"

export const createMaterials = ({ shared, textures: t }: Context) => {
  const b = createBuildingTextures()
  const solid = (
    m: {
      map: THREE.Texture
      normalMap: THREE.Texture | null
    },
    more: THREE.MeshStandardMaterialParameters = {},
  ) => surface(shared, { map: m.map, normalMap: m.normalMap, vertexColors: true, flatShading: true, ...more })
  const glow = (r: number, g: number, blue: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, blue), vertexColors: true })
  const lit = (
    m: {
      map: THREE.Texture
      emissiveMap: THREE.Texture
    },
    power: number,
  ) => surface(shared, { map: m.map, emissiveMap: m.emissiveMap, emissive: 0xffffff, emissiveIntensity: power, roughness: 0.35, flatShading: true })

  /** A tube on its last legs, or a screen that shows snow: each one to its own beat. */
  const nervous = (m: THREE.MeshBasicMaterial, beat: string) => {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared.uTime
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position;")
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform float uTime; varying vec3 vAt;\n${FLICKER}`)
        .replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb *= ${beat};`)
    }
    m.customProgramCacheKey = () => beat

    return m
  }

  return {
    castle: solid(b.castle),
    stone: solid(t.rampart, { color: 0xf6ece2 }),
    trim: solid(t.coping),
    step: solid(t.step),
    concrete: solid(b.concrete),
    bunker: solid(b.bunker, { roughness: 0.8 }),
    plaster: solid(b.plaster),
    panel: solid(b.panel, { roughness: 0.6, metalness: 0.15 }),
    steel: solid(b.steel, { roughness: 0.5, metalness: 0.35 }),
    metal: solid(t.metal, { roughness: 0.7 }),
    rubber: solid(b.rubber),
    roof: solid(b.roof, { roughness: 0.75 }),
    roofing: solid(b.roofing),
    wood: solid(b.planks),
    planks: solid(b.planks),
    timber: solid(b.timber),
    cloth: solid(b.cloth),
    awning: solid(b.awning),
    hedge: surface(shared, { map: b.hedge.map, normalMap: b.hedge.normalMap, vertexColors: true, flatShading: true }, { wind: 0.05 }),
    gold: solid(b.gold, { roughness: 0.36, metalness: 0.45, emissive: 0x6a3a08, emissiveIntensity: 0.55 }),
    marble: solid(b.marble),
    carpet: solid(b.carpet),
    solar: solid(b.solar, { roughness: 0.3 }),
    hazard: solid(b.hazard),
    dark: surface(shared, { color: 0x10141f, roughness: 0.2 }),
    pool: surface(shared, { color: 0x2f7396, emissive: 0x0b3048, roughness: 0.15 }),
    window: lit(b.window, 1.35),
    glass: lit(b.glass, 0.95),
    lamp: glow(3.4, 1.9, 0.72),
    flame: glow(3.6, 1.5, 0.36),
    alarm: glow(4.5, 0.35, 0.2),
    brick: solid(b.brick),
    tiles: solid(b.tiles, { roughness: 0.5 }),
    lino: solid(b.lino, { roughness: 0.6 }),
    wallpaper: solid(b.wallpaper),
    carpetred: solid(b.rug),
    paper: solid(b.plaster, { color: 0xfff6e2 }),
    ammo: solid(b.ammo),
    screen: glow(0.5, 1.5, 1.3),
    green: glow(0.3, 2.6, 0.7),
    blue: glow(0.3, 0.7, 3.4),
    flicker: nervous(glow(3.4, 1.9, 0.72), "flicker(vAt.xz, uTime)"),
    static: nervous(glow(0.75, 0.85, 1), "(0.35 + 0.9 * fract(sin(dot(floor(vAt * 14.0), vec3(12.9, 78.2, 37.7)) + floor(uTime * 14.0)) * 43758.5))"),
    slabs: solid(b.slabs, { color: 0xb9a893, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    asphalt: solid(t.asphalt, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  }
}

export type Materials = ReturnType<typeof createMaterials>
