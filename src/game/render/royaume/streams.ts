/* Where the waterfalls come from: a tarn in the forest, and the stream that leaves it for the cliff. */
import { FALLS } from "@/game/world/royaume/config"
import { noise, smoothstep } from "@/game/world/royaume/noise"

type Fall = (typeof FALLS)[number]
/** The tarn: how far behind the fall it lies, and its radius. */
export const TARN = { back: 205, r: 32 }

const bend = (back: number) => Math.sin(back / 34) * 13 * smoothstep(14, 70, back)
export const halfWidth = (f: Fall, back: number) => f.width / 2 - (f.width / 2 - 5.5) * smoothstep(4, 60, back)
/** The bed climbs gently behind the lip; the tarn is level. */
export const streamY = (f: Fall, back: number) => f.top + 0.7 + Math.max(0, Math.min(back, TARN.back - TARN.r) - 20) * 0.045

/** A point `back` metres upstream and `side` metres off the middle of the stream. */
export const upstream = (f: Fall, back: number, side: number) => {
  const s = side + bend(back)

  return {
    x: f.x - Math.sin(f.angle) * back + Math.cos(f.angle) * s,
    z: f.z - Math.cos(f.angle) * back - Math.sin(f.angle) * s,
  }
}

/** Metres to the water's edge, negative in the water. */
const wetness = (f: Fall, back: number, across: number) => {
  const stream = back < TARN.back ? Math.abs(across - bend(back)) - halfWidth(f, back) : 1e9
  const tarn = Math.hypot(across - bend(TARN.back), back - TARN.back) - TARN.r

  return Math.min(stream, tarn)
}

/** Raises the plateau the water crosses and digs its bed into `ground`. */
export const withStreams = (x: number, z: number, ground: number) => {
  let h = ground
  for (const f of FALLS) {
    const back = -((x - f.x) * Math.sin(f.angle) + (z - f.z) * Math.cos(f.angle))
    const across = (x - f.x) * Math.cos(f.angle) - (z - f.z) * Math.sin(f.angle)
    if (back < -2 || back > 340 || Math.abs(across) > 130) continue
    const level = streamY(f, back)
    h = Math.max(
      h,
      (level + 1.6) * smoothstep(-1, 5, back) * smoothstep(115, 34, Math.abs(across) + noise(x / 14, z / 14) * 22) * smoothstep(335, 255, back) +
        (noise(x / 9, z / 9) - 0.5) * 2.5,
    )
    const off = wetness(f, back, across)
    if (back > 0 && off < 5) h = Math.min(h, level - 2.6 + smoothstep(-1.5, 5, off) * 4.4)
  }

  return h
}

export const inStream = (x: number, z: number, margin: number) =>
  FALLS.some((f) => {
    const back = -((x - f.x) * Math.sin(f.angle) + (z - f.z) * Math.cos(f.angle))

    return back > -8 && back < 300 && wetness(f, back, (x - f.x) * Math.cos(f.angle) - (z - f.z) * Math.sin(f.angle)) < margin
  })
