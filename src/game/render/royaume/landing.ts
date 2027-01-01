/* The landing zone, the watchtower island, and what stands on them. */
import * as THREE from "three"
import { ISLANDS, LANDING, PROPS } from "@/game/world/royaume/config"
import type { Context } from "@/game/render/royaume/context"
import { MeshBuilder, instances, placed } from "@/game/render/royaume/mesh-builder"
import { buildOutskirts } from "@/game/render/royaume/outskirts"
import { surface } from "@/game/render/royaume/surface"
import { helipadTexture } from "@/game/render/royaume/textures"

export const buildLanding = (ctx: Context) => {
  const { root, shared, textures: t, lamps } = ctx
  buildOutskirts(ctx)
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(LANDING.pad, LANDING.pad + 0.3, 0.16, 28), [
    surface(shared, { color: 0x4c4b4a }),
    surface(shared, { map: helipadTexture() }),
    surface(shared, { color: 0x4c4b4a }),
  ])
  pad.position.set(LANDING.x, 0.05, LANDING.z)
  pad.rotation.y = Math.PI / 2
  pad.receiveShadow = true
  root.add(pad)

  const beacons: THREE.Matrix4[] = []
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const [x, z] = [LANDING.x + Math.cos(a) * (LANDING.pad - 0.6), LANDING.z + Math.sin(a) * (LANDING.pad - 0.6)]
    beacons.push(placed(x, 0.2, z))
    lamps.add(x, 0.6, z, 5, 0.7, 1)
  }
  root.add(instances(new THREE.BoxGeometry(0.3, 0.18, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.7, 0.5) }), beacons))

  const crate = new MeshBuilder()
  const bags = new MeshBuilder()
  for (const p of PROPS) {
    const y = p.y ?? 0
    const [x0, x1, z0, z1] = [p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2]
    if (p.type === "container") {
      const b = new MeshBuilder()
      b.box(x0, x1, y, y + p.h, z0, z1, { foot: 0.8 })
      const frame = new MeshBuilder()
      for (const x of [x0, x1]) for (const z of [z0, z1]) frame.box(x - 0.1, x + 0.1, y, y + p.h + 0.04, z - 0.1, z + 0.1)
      const body = new THREE.Mesh(
        b.geometry(),
        surface(shared, {
          map: t.metal.map,
          normalMap: t.metal.normalMap,
          color: new THREE.Color(p.tint).multiplyScalar(1.5),
          vertexColors: true,
          roughness: 0.7,
        }),
      )
      const posts = new THREE.Mesh(frame.geometry(), surface(shared, { color: p.tint, roughness: 0.7 }))
      body.castShadow = body.receiveShadow = posts.castShadow = true
      root.add(body, posts)
    } else if (p.type === "crate") {
      crate.box(x0, x1, y, y + p.h, z0, z1, { foot: 0.8 })
      for (const x of [x0, x1 - 0.14]) for (const z of [z0 - 0.04, z1 - 0.1]) crate.box(x - 0.02, x + 0.16, y, y + p.h + 0.03, z, z + 0.14)
    } else {
      // Three staggered courses.
      for (let row = 0; row < 3; row++) {
        const inset = row * 0.16
        const n = Math.round(p.w / 0.9)
        for (let i = 0; i < n - row; i++) {
          const x = x0 + (i + row * 0.5) * (p.w / n)
          bags.box(x + 0.03, x + p.w / n - 0.03, y + row * 0.4, y + row * 0.4 + 0.38, z0 + inset, z1 - inset, { foot: 0.7 })
        }
      }
    }
  }

  // A timber watchtower on its rock, and two masts that light the clearing.
  const timber = new MeshBuilder()
  const [island] = ISLANDS
  const [tx, tz] = [island.x, island.z]
  const base = island.top - 1
  const deck = 15
  const stone = new MeshBuilder()
  stone.box(tx - 5, tx + 5, base - 6, base + 4, tz - 5, tz + 5, { foot: 0.6 })
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) timber.box(tx + sx * 3.4 - 0.25, tx + sx * 3.4 + 0.25, base + 4, deck, tz + sz * 3.4 - 0.25, tz + sz * 3.4 + 0.25, { foot: 0.8 })
  for (const y of [base + 7, base + 11]) {
    for (const s of [-3.4, 3.4]) {
      timber.box(tx - 3.6, tx + 3.6, y, y + 0.3, tz + s - 0.15, tz + s + 0.15, { bottom: true })
      timber.box(tx + s - 0.15, tx + s + 0.15, y, y + 0.3, tz - 3.6, tz + 3.6, { bottom: true })
    }
  }
  timber.box(tx - 4.8, tx + 4.8, deck, deck + 0.4, tz - 4.8, tz + 4.8, { bottom: true })
  timber.box(tx - 3.6, tx + 3.6, deck + 0.4, deck + 1.4, tz - 3.6, tz + 3.6)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) timber.box(tx + sx * 3.4 - 0.2, tx + sx * 3.4 + 0.2, deck + 1.4, deck + 3.6, tz + sz * 3.4 - 0.2, tz + sz * 3.4 + 0.2)
  timber.box(tx - 5, tx + 5, deck + 3.6, deck + 4.2, tz - 5, tz + 5, { bottom: true })
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1, 0.34) })
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2, 6.6), lit)
  cabin.position.set(tx, deck + 2.45, tz)
  root.add(cabin)
  lamps.add(tx, deck + 2, tz, 22, 1, 9)
  lamps.add(tx, base + 4, tz, 24, 0.8, 0)

  const heads: THREE.Matrix4[] = []
  for (const [x, z] of [
    [-94, 424],
    [30, 424],
  ] as const) {
    timber.box(x - 0.18, x + 0.18, 0, 11, z - 0.18, z + 0.18)
    timber.box(x - 1.4, x + 1.4, 10.6, 10.9, z - 0.12, z + 0.12, { bottom: true })
    for (const s of [-0.9, 0, 0.9]) heads.push(placed(x + s, 11.2, z + 0.2))
    lamps.add(x, 9, z + 4, 42, 0.9, 5)
  }
  root.add(instances(new THREE.BoxGeometry(0.6, 0.5, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 3, 1.8) }), heads))

  for (const [b, m] of [
    [crate, t.wood],
    [timber, t.wood],
    [bags, t.bags],
    [stone, t.rampart],
  ] as const) {
    const mesh = new THREE.Mesh(b.geometry(), surface(shared, { map: m.map, normalMap: m.normalMap, vertexColors: true }))
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
  }

  // The red smoke that marks the drop point.
  const puffs = new THREE.InstancedBufferGeometry()
  puffs.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  puffs.setIndex([0, 1, 2, 0, 2, 3])
  puffs.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: 34 }, (_, i) => i / 34)), 1))
  puffs.instanceCount = 34
  const smoke = new THREE.Mesh(
    puffs,
    new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
      attribute float aSeed; uniform float uTime; varying vec2 vUv; varying float vA;
      void main() {
        float k = fract(uTime * 0.09 + aSeed);
        vec3 p = vec3(${(LANDING.x + 19).toFixed(1)}, 0.4, ${(LANDING.z - 10).toFixed(1)}) + vec3(k * k * 11.0 + sin(aSeed * 50.0) * k * 1.6, k * 15.0, k * k * 5.0 + cos(aSeed * 70.0) * k * 1.6);
        vUv = position.xy; vA = smoothstep(0.0, 0.08, k) * (1.0 - k) * 0.42;
        vec4 v = viewMatrix * vec4(p, 1.0); v.xy += position.xy * (0.5 + k * 4.2); gl_Position = projectionMatrix * v;
      }`,
      fragmentShader:
        "varying vec2 vUv; varying float vA; void main() { float r = length(vUv); gl_FragColor = vec4(mix(vec3(0.55, 0.06, 0.045), vec3(0.3, 0.05, 0.05), r), smoothstep(1.0, 0.1, r) * vA); }",
    }),
  )
  smoke.frustumCulled = false
  root.add(smoke)
}
