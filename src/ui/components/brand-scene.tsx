import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

/** `[x, y, width, height, ink]` block of a sprite, on the pixel grid of that sprite. */
type Block = [number, number, number, number, number]

/** Blocks drawn together. A walk or a rotor swaps a frame `a` with a frame `b`. */
interface Frame {
  blocks: readonly Block[]
  phase?: 'a' | 'b'
}

interface SpriteProps {
  className: string
  width: number
  height: number
  inks: readonly string[]
  frames: readonly Frame[]
  children?: ReactNode
}

/** A pixel sprite on a crisp grid; one of its pixels is `--brand-px` on the screen. */
function Sprite({ className, width, height, inks, frames, children }: SpriteProps) {
  return (
    <svg
      className={`brand-sprite ${className}`}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      style={{ '--grid-width': width, '--grid-height': height } as CSSProperties}
    >
      {frames.map((frame) => (
        <g key={frame.phase ?? 'body'} className={frame.phase ? `brand-frame brand-frame--${frame.phase}` : undefined}>
          {frame.blocks.map(([x, y, w, h, ink]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width={w} height={h} fill={inks[ink]} />
          ))}
        </g>
      ))}
      {children}
    </svg>
  )
}

const ZOMBIE_INKS = ['#9dbd63', '#6d8a3f', '#5b5470', '#3f4654', '#1c2026', '#e5484d']

/** A zombie facing right, arms forward; the legs are apart, then together. */
const ZOMBIE_FRAMES: readonly Frame[] = [
  {
    blocks: [
      [2, 0, 3, 1, 4],
      [2, 1, 3, 1, 0],
      [2, 2, 1, 1, 0],
      [3, 2, 1, 1, 5],
      [4, 2, 1, 1, 0],
      [2, 3, 3, 1, 2],
      [5, 3, 3, 1, 1],
      [2, 4, 3, 1, 2],
      [5, 4, 3, 1, 0],
      [2, 5, 3, 1, 2],
      [1, 6, 3, 1, 3],
    ],
  },
  {
    phase: 'a',
    blocks: [
      [1, 7, 1, 2, 3],
      [3, 7, 1, 2, 3],
      [1, 9, 1, 1, 4],
      [3, 9, 1, 1, 4],
    ],
  },
  {
    phase: 'b',
    blocks: [
      [2, 7, 1, 2, 3],
      [2, 9, 1, 1, 4],
    ],
  },
]

const SOLDIER_INKS = ['#e3b98e', '#7cc4e8', '#3f7ea6', '#2c5f80', '#15191e', '#ffe08a']

/** A soldier facing right, rifle up, standing. */
const SOLDIER_FRAME: readonly Frame[] = [
  {
    blocks: [
      [2, 0, 3, 1, 3],
      [2, 1, 3, 1, 3],
      [2, 2, 3, 1, 0],
      [2, 3, 3, 1, 1],
      [5, 3, 3, 1, 4],
      [2, 4, 3, 1, 2],
      [5, 4, 1, 1, 0],
      [2, 5, 3, 1, 1],
      [2, 6, 2, 1, 2],
      [2, 7, 1, 2, 2],
      [2, 9, 1, 1, 4],
    ],
  },
]

const HELICOPTER_INKS = ['#5b6573', '#3a424d', '#7cc4e8', '#aab2bc', '#15191e', '#ffe08a']

/** A helicopter facing left; the rotors turn between a long and a short bar. */
const HELICOPTER_FRAMES: readonly Frame[] = [
  {
    blocks: [
      [6, 1, 1, 1, 4],
      [2, 2, 6, 1, 2],
      [1, 3, 1, 1, 2],
      [2, 3, 7, 1, 0],
      [2, 4, 12, 1, 0],
      [3, 5, 5, 1, 1],
      [4, 6, 1, 1, 4],
      [7, 6, 1, 1, 4],
      [3, 7, 5, 1, 4],
    ],
  },
  {
    phase: 'a',
    blocks: [
      [3, 0, 7, 1, 3],
      [14, 2, 1, 4, 3],
    ],
  },
  {
    phase: 'b',
    blocks: [
      [1, 0, 11, 1, 3],
      [14, 3, 1, 2, 3],
    ],
  },
]

const ZOMBIE = <Sprite className="brand-sprite--walk" width={8} height={10} inks={ZOMBIE_INKS} frames={ZOMBIE_FRAMES} />

/** A soldier let down by a rope that hangs from above it. */
const DROP = (
  <Sprite className="brand-sprite--soldier" width={9} height={10} inks={SOLDIER_INKS} frames={SOLDIER_FRAME}>
    <rect className="brand-flash" x={8} y={2} width={1} height={3} fill={SOLDIER_INKS[5]} />
  </Sprite>
)

/** The patrols of the zombie around `target`, as running animations. */
const patrolsAround = (target: EventTarget | null) => (target as Element | null)?.closest('.brand-zombie')?.getAnimations() ?? []

/**
 * The kingdom of the brand under siege: zombies walk around its name. Pointed
 * or focused, a helicopter comes, lets the squad down, and the zombies fall.
 * A shot zombie stops walking until the brand is left. The styles of the
 * scene are at the end of `ui.css`.
 */
export function BrandScene() {
  const scene = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = scene.current!

    // Both the fall and the rising back to the feet start as the brand is
    // pointed or left; a finished fall is dropped without an event of its own.
    const fall = (event: AnimationEvent) => {
      const patrols = patrolsAround(event.target)

      if (event.animationName === 'brand-die') {
        for (const patrol of patrols) patrol.pause()
      } else if (event.animationName === 'brand-rise') {
        for (const patrol of patrols) patrol.play()
      }
    }

    root.addEventListener('animationstart', fall)
    return () => root.removeEventListener('animationstart', fall)
  }, [])

  return (
    <span ref={scene} className="brand-scene" aria-hidden="true">
      {(['under-left', 'under-right', 'top-left', 'top-right'] as const).map((place) => (
        <span key={place} className={`brand-zombie brand-zombie--${place}`}>
          <span className="brand-zombie__body">{ZOMBIE}</span>
        </span>
      ))}
      <span className="brand-drop brand-drop--edge">
        <span className="brand-rope" />
        <span className="brand-soldier">{DROP}</span>
      </span>
      <span className="brand-drop brand-drop--inner">
        <span className="brand-rope" />
        <span className="brand-soldier">{DROP}</span>
      </span>
      <span className="brand-heli">
        <span className="brand-heli__body">
          <Sprite className="brand-sprite--rotor" width={16} height={8} inks={HELICOPTER_INKS} frames={HELICOPTER_FRAMES}>
            <rect className="brand-flash" x={0} y={2} width={1} height={3} fill={HELICOPTER_INKS[5]} />
          </Sprite>
        </span>
      </span>
    </span>
  )
}
