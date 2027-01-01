/* What the wind carries: dust, embers, dead leaves, and the mist over the moat. */
import * as THREE from "three"
import { FALLS, WATER_Y } from "@/game/world/royaume/config"
import { heightAt, kindAt } from "@/game/world/royaume/grid"
import { seeded } from "@/game/world/royaume/noise"
import { OUTSIDE, roomAt } from "@/game/world/royaume/rooms"
import type { Context } from "@/game/render/royaume/context"
import { spotTexture } from "@/game/render/royaume/textures"
import { GUSTS } from "@/game/render/royaume/wind"

/** Particles live in a box around the eye and wrap around it: few of them, everywhere. */
const WRAP = /* glsl */ `
  uniform float uTime; uniform vec3 uEye; uniform vec3 uBox; attribute vec4 aSeed;
  vec3 around(vec3 p, vec3 wind) { p += wind * uTime; return mod(p - uEye + uBox * 0.5, uBox) - uBox * 0.5 + uEye; }`

/** Motes in the air, leaves on the ground. */
const MOTES = 900
const LEAVES = 260
/** Banks of mist over the water and the low land. */
const MISTS = 110

export const buildAir = ({ root, shared, lamps, onFrame }: Context) => {
  const random = seeded(77)
  const spot = spotTexture()
  const eye = { value: new THREE.Vector3() }
  // Leaves skim the ground under the eye; from high above, or under a roof, there are none.
  const floor = { value: new THREE.Vector2() }
  onFrame.push((_time, at) => {
    eye.value.copy(at)
    const y = Math.max(WATER_Y, heightAt(at.x, at.z))
    floor.value.set(y, at.y - y < 9 && roomAt(at.x, at.y, at.z) === OUTSIDE ? 1 : 0)
  })
  const seeds = (n: number) => new Float32Array(Array.from({ length: n * 4 }, random))

  const motes = new THREE.BufferGeometry()
  motes.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3))
  motes.setAttribute("aSeed", new THREE.BufferAttribute(seeds(MOTES), 4))
  const dust = new THREE.Points(
    motes,
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: shared.uTime,
        uEye: eye,
        uBox: { value: new THREE.Vector3(60, 22, 60) },
        uSpot: { value: spot },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `${WRAP} varying vec4 vC;
      void main() {
        vec3 p = around(aSeed.xyz * uBox, vec3(1.7, 0.12, 0.9) * (0.6 + aSeed.w * 0.8));
        p.y += sin(uTime * 0.7 + aSeed.w * 40.0) * 0.6; p.x += sin(uTime * 0.5 + aSeed.x * 30.0) * 0.8;
        vec4 v = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
        float ember = step(0.86, aSeed.w);
        gl_PointSize = clamp(mix(34.0, 44.0, ember) * (0.6 + aSeed.y) / -v.z, 1.0, 9.0);
        float fade = smoothstep(30.0, 18.0, length(p - uEye)) * smoothstep(0.8, 2.5, -v.z);
        vC = mix(vec4(0.62, 0.52, 0.45, 0.2 * fade), vec4(2.6, 0.85, 0.22, (0.5 + 0.5 * sin(uTime * 5.0 + aSeed.x * 60.0)) * fade), ember);
      }`,
      fragmentShader: "uniform sampler2D uSpot; varying vec4 vC; void main() { gl_FragColor = vec4(vC.rgb, vC.a * texture2D(uSpot, gl_PointCoord).a); }",
    }),
  )
  dust.frustumCulled = false

  // Dead leaves tumble in gusts near the ground.
  const leaf = new THREE.InstancedBufferGeometry()
  leaf.setAttribute("position", new THREE.Float32BufferAttribute([-0.045, 0, -0.03, 0.045, 0, -0.03, 0.045, 0, 0.03, -0.045, 0, 0.03], 3))
  leaf.setIndex([0, 1, 2, 0, 2, 3])
  leaf.instanceCount = LEAVES
  leaf.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds(LEAVES), 4))
  const leaves = new THREE.Mesh(
    leaf,
    new THREE.ShaderMaterial({
      uniforms: {
        uTime: shared.uTime,
        uEye: eye,
        uFloor: floor,
        uBox: { value: new THREE.Vector3(46, 1, 46) },
      },
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `${WRAP} ${GUSTS} uniform vec2 uFloor; varying vec3 vC;
      mat3 spin(float a, float b) { float s = sin(a), c = cos(a), t = sin(b), d = cos(b); return mat3(c, s, 0, -s, c, 0, 0, 0, 1) * mat3(1, 0, 0, 0, d, t, 0, -t, d); }
      void main() {
        float gust = uTime + sin(uTime * 0.45) * 1.4;
        vec3 p = aSeed.xyz * uBox + vec3(2.6, 0.0, 1.3) * gust * (0.5 + aSeed.w);
        p.xz = mod(p.xz - uEye.xz + uBox.xz * 0.5, uBox.xz) - uBox.xz * 0.5 + uEye.xz;
        float hop = abs(sin(uTime * (0.7 + aSeed.w) + aSeed.x * 40.0));
        p.y = uFloor.x + 0.06 + hop * hop * (0.2 + aSeed.y * 3.4 * gustAt(p.xz, uTime));
        float size = uFloor.y * smoothstep(1.2, 2.4, length(p - uEye)) * smoothstep(22.0, 15.0, length(p.xz - uEye.xz));
        p += spin(uTime * (2.0 + aSeed.w * 4.0) + aSeed.x * 6.0, uTime * 3.0 + aSeed.y * 6.0) * position * size * (0.8 + aSeed.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        vC = mix(vec3(0.13, 0.02, 0.012), vec3(0.16, 0.08, 0.025), aSeed.w) * (0.7 + aSeed.z * 0.6);
      }`,
      fragmentShader: "varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }",
    }),
  )
  leaves.frustumCulled = false

  // Banks of mist and the halo of each lamp: quads that face the eye.
  const billboards = (
    list: {
      x: number
      y: number
      z: number
      size: number
    }[],
    color: string,
    alpha: string,
    additive: boolean,
  ) => {
    const g = new THREE.InstancedBufferGeometry()
    g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
    g.setIndex([0, 1, 2, 0, 2, 3])
    g.setAttribute("aPlace", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.x, s.y, s.z, s.size])), 4))
    g.instanceCount = list.length
    const mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: shared.uTime,
          uSpot: { value: spot },
        },
        transparent: true,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: /* glsl */ `
        attribute vec4 aPlace; uniform float uTime; varying vec2 vUv; varying float vA;
        void main() {
          vUv = position.xy * 0.5 + 0.5;
          vec3 p = aPlace.xyz; ${additive ? "" : "p.x += sin(uTime * 0.05 + aPlace.z) * 14.0; p.z += cos(uTime * 0.04 + aPlace.x) * 9.0;"}
          vec4 v = viewMatrix * vec4(p, 1.0);
          float d = -v.z;
          v.xyz += normalize(-v.xyz) * ${additive ? "0.6" : "0.0"};
          v.xy += position.xy * aPlace.w * ${additive ? "vec2(1.0)" : "vec2(1.0, 0.34)"};
          vA = ${alpha};
          gl_Position = projectionMatrix * v;
        }`,
        fragmentShader: `uniform sampler2D uSpot; varying vec2 vUv; varying float vA; void main() { gl_FragColor = vec4(${color}, texture2D(uSpot, vUv).a * vA); }`,
      }),
    )
    mesh.frustumCulled = false

    return mesh
  }
  const mist: {
    x: number
    y: number
    z: number
    size: number
  }[] = []
  while (mist.length < MISTS) {
    const [x, z] = [(random() * 2 - 1) * 620, (random() * 2 - 1) * 600]
    if (kindAt(x, z) === "w") mist.push({ x, y: WATER_Y + 3 + random() * 3, z, size: 26 + random() * 30 })
    else if (kindAt(x, z) === "." && Math.hypot(x + 32, z - 440) > 110 && random() < 0.5) mist.push({ x, y: 8 + random() * 14, z, size: 40 + random() * 50 })
  }
  for (const f of FALLS)
    for (let i = 0; i < 7; i++)
      mist.push({
        x: f.x + Math.sin(f.angle) * 9 + (random() - 0.5) * 18,
        y: WATER_Y + 2 + random() * 7,
        z: f.z + Math.cos(f.angle) * 9 + (random() - 0.5) * 18,
        size: 12 + random() * 10,
      })
  root.add(
    dust,
    leaves,
    billboards(mist, "0.24, 0.21, 0.27", "0.26 * smoothstep(12.0, 70.0, d)", false),
    billboards(
      lamps.spots,
      "1.0, 0.47, 0.15",
      "0.34 * (0.86 + 0.14 * sin(uTime * 7.0 + aPlace.x * 3.0)) * smoothstep(1.0, 6.0, d) * smoothstep(1500.0, 300.0, d)",
      true,
    ),
  )
}
