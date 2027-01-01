import type { Tone } from "@/engine/fallbacks/voxel-tones"

const VOX = "var(--vox)"

const len = (n: number) => `calc(${n} * ${VOX})`

export interface VoxelCubeProps {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  tone: Tone
}

interface Face {
  width: string
  height: string
  background: string
  transform: string
}

/** A cube in voxel units, around its centre, shaded as the game's models are. */
export const VoxelCube = ({ x, y, z, w, h, d, tone }: VoxelCubeProps) => {
  const faces: Face[] = [
    { width: len(w), height: len(h), background: tone.front, transform: `translateZ(${len(d / 2)})` },
    { width: len(w), height: len(h), background: tone.back, transform: `rotateY(180deg) translateZ(${len(d / 2)})` },
    { width: len(d), height: len(h), background: tone.side, transform: `rotateY(90deg) translateZ(${len(w / 2)})` },
    { width: len(d), height: len(h), background: tone.side, transform: `rotateY(-90deg) translateZ(${len(w / 2)})` },
    { width: len(w), height: len(d), background: tone.top, transform: `rotateX(90deg) translateZ(${len(h / 2)})` },
    { width: len(w), height: len(d), background: tone.back, transform: `rotateX(-90deg) translateZ(${len(h / 2)})` },
  ]
  return (
    <div className="absolute" style={{ transform: `translate3d(${len(x)}, ${len(-y)}, ${len(z)})`, transformStyle: "preserve-3d" }}>
      {faces.map((face) => (
        <div
          key={face.transform}
          className="absolute"
          style={{
            width: face.width,
            height: face.height,
            left: `calc(${face.width} / -2)`,
            top: `calc(${face.height} / -2)`,
            background: face.background,
            transform: face.transform,
            backfaceVisibility: "hidden",
          }}
        />
      ))}
    </div>
  )
}
