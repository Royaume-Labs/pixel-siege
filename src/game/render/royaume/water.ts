/* The moat, its foam along the banks, and the waterfalls. */
import * as THREE from "three"
import { FALLS, GRID_HALF, WATER_Y } from "@/game/world/royaume/config"
import { N, spread } from "@/game/world/royaume/grid"
import { TARN, halfWidth, streamY, upstream } from "@/game/render/royaume/streams"
import type { Context } from "@/game/render/royaume/context"

const FOG_IN = "#include <fog_pars_fragment>"
const NOISE = /* glsl */ `
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }`

export const buildWater = ({ root, shared }: Context) => {
  // Distance to the nearest bank, 0 to 32 m, read by the foam.
  const { distance } = spread((k) => k !== "w" && k !== "b")
  const data = new Uint8Array(N * N * 4)
  for (let i = 0; i < N * N; i++) data[i * 4] = Math.min(255, distance[i] * 8)
  const shore = new THREE.DataTexture(data, N, N)
  shore.magFilter = shore.minFilter = THREE.LinearFilter
  shore.needsUpdate = true

  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      uShore: { value: null },
      uLamps: { value: null },
      uFalls: { value: FALLS.map((f) => new THREE.Vector2(f.x + Math.sin(f.angle) * 6, f.z + Math.cos(f.angle) * 6)) },
    },
  ])
  uniforms.uShore.value = shore
  uniforms.uTime = shared.uTime
  uniforms.uLamps = shared.uLamps
  const material = new THREE.ShaderMaterial({
    uniforms,
    fog: true,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec3 vP;
      #ifdef STREAM
        attribute float aBank; varying float vBank;
      #endif
      void main() {
        #ifdef STREAM
          vBank = aBank;
        #endif
        vP = (modelMatrix * vec4(position, 1.0)).xyz; vec4 mvPosition = viewMatrix * vec4(vP, 1.0); gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>
      }`.replace("; #include", ";\n#include"),
    fragmentShader: /* glsl */ `
      uniform sampler2D uShore, uLamps; uniform float uTime; uniform vec2 uFalls[${FALLS.length}]; varying vec3 vP;
      #ifdef STREAM
        varying float vBank;
      #endif
      ${FOG_IN}
      ${NOISE}
      void main() {
        // Quarter-metre squares: the texel of the map, on the water too.
        vec2 q = floor(vP.xz * 4.0) / 4.0;
        #ifdef STREAM
          float d = vBank;
        #else
          float d = texture2D(uShore, q / ${(GRID_HALF * 2).toFixed(1)} + 0.5).r * 32.0;
        #endif
        vec2 flow = vec2(uTime * 0.5, uTime * 0.22);
        float w = n2(q * 0.16 + flow * 0.5) * 0.5 + n2(q * 0.42 - flow * 0.7) * 0.3 + n2(q * 1.1 + flow) * 0.2;
        vec3 view = normalize(cameraPosition - vP);
        float fresnel = pow(1.0 - max(view.y, 0.0), 3.0);
        vec3 deep = vec3(0.008, 0.042, 0.082), lit = vec3(0.016, 0.085, 0.135);
        vec3 c = mix(lit, deep, smoothstep(0.0, 16.0, d));
        c = mix(c, lit * 1.35, smoothstep(0.54, 0.72, w) * 0.4);
        vec3 sky = mix(vec3(0.36, 0.09, 0.09), vec3(0.1, 0.05, 0.09), view.y);
        c = mix(c, sky, fresnel * (0.35 + w * 0.4));
        c += vec3(0.6, 0.45, 0.42) * smoothstep(0.76, 0.84, w) * (0.05 + fresnel * 0.3);
        float edge = d + (n2(q * 0.7 + flow) - 0.5) * 2.6 + sin(uTime * 0.8 + q.x * 0.1) * 0.35;
        float foam = smoothstep(2.2, 1.2, edge) * 0.4 + smoothstep(0.5, 0.0, abs(edge - 4.2)) * 0.08;
        for (int i = 0; i < ${FALLS.length}; i++) foam += smoothstep(26.0, 6.0, distance(q, uFalls[i]) + n2(q * 0.9 + flow * 3.0) * 12.0) * 0.8;
        c = mix(c, vec3(0.34, 0.45, 0.52), clamp(foam, 0.0, 0.85));
        vec4 lamp = texture2D(uLamps, (q + (w - 0.5) * 7.0) / ${(GRID_HALF * 2).toFixed(1)} + 0.5);
        c += vec3(1.0, 0.5, 0.17) * lamp.r * 0.4 * smoothstep(0.35, 0.7, w);
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }`,
  })
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2 * GRID_HALF - 40, 2 * GRID_HALF - 40).rotateX(-Math.PI / 2), material)
  water.position.y = WATER_Y
  root.add(water)

  const fallMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: shared.uTime },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv; ${NOISE}
      void main() {
        vec2 p = floor(vUv * vec2(44.0, 110.0));
        float run = n2(vec2(p.x * 0.55, p.y * 0.09 + uTime * 2.6)) * 0.6 + n2(vec2(p.x * 1.3, p.y * 0.2 + uTime * 4.2)) * 0.4;
        float side = smoothstep(0.0, 0.14, vUv.x + (run - 0.5) * 0.1) * smoothstep(1.0, 0.86, vUv.x - (run - 0.5) * 0.1);
        vec3 c = mix(vec3(0.16, 0.36, 0.5), vec3(0.78, 0.88, 0.95), smoothstep(0.35, 0.7, run));
        c = mix(vec3(0.8, 0.88, 0.94), c, smoothstep(0.0, 0.16, vUv.y));
        gl_FragColor = vec4(c, side * (0.75 + run * 0.25));
        #include <colorspace_fragment>
      }`,
  })
  const stream = material.clone()
  Object.assign(stream, { uniforms, side: THREE.DoubleSide })
  stream.defines = { STREAM: 1 }
  for (const f of FALLS) {
    // One sheet: it runs flat at the top, bends over the lip and drops.
    const h = f.top - WATER_Y + 1
    const run = 7
    const sheet = new THREE.PlaneGeometry(f.width, h + run, 1, 24)
    const pos = sheet.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const s = (h + run) / 2 - pos.getY(i)
      if (s < run) pos.setXYZ(i, pos.getX(i), f.top + 0.74 - WATER_Y, s - run + 2)
      else pos.setXYZ(i, pos.getX(i) * (1 + ((s - run) / h) * 0.15), Math.max(-1, h - (s - run)), 2 + Math.sqrt((s - run) / h) * 4)
    }
    const mesh = new THREE.Mesh(sheet, fallMaterial)
    mesh.position.set(f.x, WATER_Y, f.z)
    mesh.rotation.y = f.angle
    root.add(mesh)
    root.add(new THREE.Mesh(streamGeometry(f), stream))
  }
}

/** The stream as a ribbon from the lip to its tarn, then the tarn as a disc. */
const streamGeometry = (f: (typeof FALLS)[number]) => {
  const position: number[] = []
  const bank: number[] = []
  const index: number[] = []
  const point = (back: number, side: number, edge: number) => {
    const p = upstream(f, back, side)
    position.push(p.x, streamY(f, back), p.z)
    bank.push(edge)
  }
  const end = TARN.back - TARN.r + 6
  const rows = Math.ceil(end / 4)
  for (let i = 0; i <= rows; i++) {
    const back = 3 + ((end - 3) * i) / rows
    const w = halfWidth(f, back) + 1.5
    ;[-1, 0, 1].forEach((s) => point(back, s * w, s ? 0 : Math.min(9, w)))
    if (!i) continue
    const a = (i - 1) * 3
    for (const k of [0, 1]) index.push(a + k, a + k + 1, a + k + 3, a + k + 1, a + k + 4, a + k + 3)
  }
  const middle = position.length / 3
  const c = upstream(f, TARN.back, 0)
  const y = streamY(f, TARN.back) + 0.02
  position.push(c.x, y, c.z)
  bank.push(20)
  const n = 28
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    position.push(c.x + Math.cos(a) * (TARN.r + 2), y, c.z + Math.sin(a) * (TARN.r + 2))
    bank.push(0)
    index.push(middle, middle + 1 + ((i + 1) % n), middle + 1 + i)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute("aBank", new THREE.Float32BufferAttribute(bank, 1))
  g.setIndex(index)

  return g
}
