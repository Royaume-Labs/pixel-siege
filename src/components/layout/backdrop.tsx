import type { ReactNode } from "react"
import { createRandom } from "@/lib/random"

const random = createRandom(7)
const confetti = Array.from({ length: 18 }, () => ({
  x: random.integer(2, 98),
  y: random.integer(4, 96),
  size: random.pick([4, 6, 8, 12] as const),
  tone: random.pick(["var(--color-siege)", "var(--color-siege-deep)", "var(--color-siege-dark)", "var(--color-roy-deep)"] as const),
  opacity: random.pick([0.12, 0.18, 0.26, 0.34] as const),
  duration: random.integer(36, 90),
  delay: -random.integer(0, 80),
}))

export interface BackdropProps {
  children?: ReactNode
}

/** The scene behind the menus: the dusk of the kingdom, a few voxels adrift, and the place of the game's own view. */
export const Backdrop = ({ children }: BackdropProps) => (
  <div aria-hidden className="pointer-events-none absolute inset-0 z-(--z-scene) overflow-hidden bg-bg">
    <div
      className="absolute inset-0"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 60% 55% at 72% 18%, rgb(240 32 48 / 0.22), transparent 70%), radial-gradient(ellipse 50% 40% at 12% 100%, rgb(92 31 43 / 0.45), transparent 70%)",
      }}
    />
    <div className="absolute inset-0 bg-dither" />
    {confetti.map((piece, index) => (
      <span
        key={index}
        className="absolute animate-drift motion-reduce:hidden"
        style={{
          left: `${piece.x}%`,
          top: `${piece.y}%`,
          width: `calc(${piece.size} * var(--ui-unit))`,
          height: `calc(${piece.size} * var(--ui-unit))`,
          background: piece.tone,
          opacity: piece.opacity,
          animationDuration: `${piece.duration}s`,
          animationDelay: `${piece.delay}s`,
        }}
      />
    ))}
    {children}
  </div>
)
