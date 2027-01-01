/* Fires and the smoke that leans with the wind: quads that face the eye, moved by the shader alone. */
import * as THREE from "three"
import { MODELS, turned } from "@/game/world/royaume/model-data"
import { PLACED } from "@/game/world/royaume/models"
import type { Context } from "@/game/render/royaume/context"

const TONGUES = 5
const PUFFS = 7

export const buildFires = ({ root, shared }: Pick<Context, "root" | "shared">) => {
  const fires = PLACED.flatMap((p) =>
    (MODELS[p.model].fires ?? []).map(([x, y, z, size]) => {
      const [a, b] = turned(x * Math.cos(p.yaw) + z * Math.sin(p.yaw), z * Math.cos(p.yaw) - x * Math.sin(p.yaw), p.turn)

      return [p.x + a, p.y + y, p.z + b, size]
    }),
  )
  if (!fires.length) return
  const quads = (count: number, vertex: string, fragment: string, additive: boolean) => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 2, 0, -1, 2, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute("aFire", new THREE.InstancedBufferAttribute(new Float32Array(fires.flatMap((f) => Array.from({ length: count }, () => f).flat())), 4))
    g.setAttribute(
      "aRank",
      new THREE.InstancedBufferAttribute(
        new Float32Array(fires.flatMap((_, i) => Array.from({ length: count }, (__, k) => [k / count, (i * 0.37 + k * 0.61) % 1]).flat())),
        2,
      ),
    )
    g.instanceCount = fires.length * count
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: { uTime: shared.uTime },
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: `attribute vec4 aFire; attribute vec2 aRank; uniform float uTime; varying vec2 vUv; varying float vA; varying float vSeed;
        void main() { vUv = position.xy * vec2(0.5) + vec2(0.5, 0.0); vSeed = aRank.y; ${vertex} }`,
        fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vA; varying float vSeed;
        float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        ${fragment}`,
      }),
    )
    mesh.frustumCulled = false
    mesh.renderOrder = additive ? 3 : 2
    root.add(mesh)
  }
  // Tongues of square texels, bright at the foot, torn at the tip.
  quads(
    TONGUES,
    `
    float s = aFire.w; float a = aRank.y * 6.28;
    vec3 p = aFire.xyz + vec3(cos(a), 0.0, sin(a)) * s * 0.42 * step(0.1, aRank.x);
    vec4 v = viewMatrix * vec4(p, 1.0);
    float tall = s * (1.0 - aRank.x * 0.45) * (0.85 + 0.2 * sin(uTime * 7.0 + aRank.y * 40.0));
    v.xy += vec2(position.x * s * 0.42, position.y * tall * 0.75); vA = smoothstep(700.0, 300.0, -v.z);
    gl_Position = projectionMatrix * v;`,
    `
    void main() {
      vec2 q = floor(vUv * vec2(12.0, 20.0));
      vec2 c = (q + 0.5) / vec2(12.0, 20.0);
      float rise = floor(uTime * 11.0) + floor(vSeed * 50.0);
      float n = h(vec2(q.x, q.y - rise)) * 0.6 + h(vec2(floor(q.x / 2.0), floor((q.y - rise) / 2.0))) * 0.4;
      float shape = 1.0 - abs(c.x - 0.5 + sin(uTime * 5.0 + c.y * 5.0 + vSeed * 20.0) * 0.12 * c.y) * 2.3 - c.y * 0.92 + (n - 0.5) * 0.55;
      if (shape < 0.02) discard;
      vec3 col = shape > 0.55 ? vec3(3.4, 2.0, 0.7) : shape > 0.26 ? vec3(2.8, 0.95, 0.16) : vec3(1.5, 0.24, 0.05);
      gl_FragColor = vec4(col, 0.9 * vA);
    }`,
    true,
  )
  quads(
    PUFFS,
    `
    float s = aFire.w; float t = fract(uTime * 0.075 + aRank.x + aRank.y * 0.1);
    vec3 p = aFire.xyz + vec3(1.0, 0.0, 0.55) * t * t * s * 9.0 + vec3(sin(aRank.y * 40.0 + t * 5.0) * s * 0.4, s * 1.1 + t * s * 11.0, 0.0);
    vec4 v = viewMatrix * vec4(p, 1.0); v.xy += (position.xy - vec2(0.0, 1.0)) * s * (0.55 + t * 2.4);
    vA = smoothstep(0.0, 0.12, t) * (1.0 - t) * 0.6 * smoothstep(900.0, 400.0, -v.z) * smoothstep(1.0, 5.0, -v.z);
    gl_Position = projectionMatrix * v;`,
    `
    void main() {
      vec2 q = (floor(vUv * 14.0) + 0.5) / 14.0;
      float r = length(q - 0.5) * 2.0 + (h(floor(vUv * 14.0) + floor(vSeed * 90.0)) - 0.5) * 0.35;
      if (r > 0.95) discard;
      gl_FragColor = vec4(mix(vec3(0.055, 0.045, 0.05), vec3(0.11, 0.06, 0.055), q.y), vA * (r > 0.7 ? 0.5 : 1.0));
    }`,
    false,
  )
}
