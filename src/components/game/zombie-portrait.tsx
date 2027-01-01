import { cn } from "@/lib/cn"

export interface ZombiePortraitProps {
  /** Sprite sheet of the model: sixteen views side by side. */
  image: string
  name: string
  /** Turns round on itself, a view a step, instead of standing front. */
  turning?: boolean
  className?: string
}

/** A zombie as the game drew it for the bestiary: one view of its sheet, in hard pixels. */
export const ZombiePortrait = ({ image, name, turning = false, className }: ZombiePortraitProps) => (
  <span
    role="img"
    aria-label={name}
    className={cn(
      "block aspect-3/4 [background-image:var(--sheet)] [background-size:1600%_100%] bg-no-repeat [image-rendering:pixelated]",
      turning && "animate-turn-frames",
      className,
    )}
    style={{ "--sheet": `url("${image}")` } as React.CSSProperties}
  />
)
