/*
 * What the ramparts fly and carry: the royal banners, red until the kingdom is
 * freed, and the torches, an iron bracket and its flame. The light a torch
 * throws is baked by the caller: no light stands in the scene for it.
 */
import * as THREE from "three"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder, instances } from "@/game/render/royaume/mesh-builder"
import { surface } from "@/game/render/royaume/surface"
import { bannerTexture } from "@/game/render/royaume/textures"
import { GUSTS } from "@/game/render/royaume/wind"

export const bannerMeshes = (shared: Context["shared"], liberated: { value: number }, places: readonly THREE.Matrix4[], width: number, height: number) => {
  const cloth = new THREE.PlaneGeometry(width, height, 3, 8).translate(0, -height / 2, 0)
  const material = surface(shared, { map: bannerTexture(), side: THREE.DoubleSide, alphaTest: 0.5, emissive: 0x3a0708, emissiveIntensity: 0.6 })
  const patch = material.onBeforeCompile
  material.customProgramCacheKey = () => "royaume-banner"
  material.onBeforeCompile = (shader, renderer) => {
    patch(shader, renderer)
    shader.uniforms.uLiberated = liberated
    shader.vertexShader = shader.vertexShader.replace("void main() {", `${GUSTS}\nvoid main() {`).replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
        float drop = -position.y / ${height.toFixed(1)};
        transformed.z += (sin(uTime * 1.8 + drop * 4.0 + instanceMatrix[3].x * 0.7 + instanceMatrix[3].z) * 0.5 + 0.55) * drop * (0.3 + gustAt(instanceMatrix[3].xz, uTime) * 0.7);`,
    )
    // Freed, the red cloth of the Kingdom turns blue; its gold border stays.
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLiberated;").replace(
      "#include <map_fragment>",
      `#include <map_fragment>
        if (diffuseColor.r > diffuseColor.g * 2.0 && diffuseColor.r > diffuseColor.b * 1.6) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.bgr, uLiberated);`,
    )
  }
  const banners = instances(cloth, material, places)
  banners.castShadow = true
  const rod = new THREE.BoxGeometry(width + 0.7, 0.2, 0.2)

  return [banners, instances(rod, surface(shared, { color: 0x8a6a34, metalness: 0.3, roughness: 0.6 }), places)]
}

export const torchMeshes = (shared: Context["shared"], wood: THREE.Texture, places: readonly THREE.Matrix4[]) => {
  const b = new MeshBuilder()
  b.box(-0.09, 0.09, 0, 0.9, 0.3, 0.48, { bottom: true })
  b.box(-0.06, 0.06, 0.1, 0.24, -0.1, 0.4, { bottom: true })
  b.box(-0.2, 0.2, 0.8, 1, 0.19, 0.59, { bottom: true })
  const flame = new THREE.ConeGeometry(0.24, 0.8, 5).translate(0, 1.4, 0.39)
  const fire = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 1.9, 0.5) })
  fire.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shared.uTime
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime;").replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
        float lick = max(position.y - 1.0, 0.0);
        transformed.x += sin(uTime * 9.0 + instanceMatrix[3].x * 3.0) * lick * 0.22;
        transformed.y += sin(uTime * 13.0 + instanceMatrix[3].z * 5.0) * lick * 0.25;`,
    )
  }

  return [
    instances(b.geometry(), surface(shared, { map: wood, color: 0x6a5a50 }), places),
    instances(flame, fire, places),
  ]
}
