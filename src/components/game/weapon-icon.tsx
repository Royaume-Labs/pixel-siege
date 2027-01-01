import { cn } from "@/lib/cn"

export interface WeaponIconProps {
  /** The model of the arm: also the name of its picture. */
  model: string
  className?: string
}

/** An arm of the kingdom as the game drew it for its lists: a side view, in hard pixels. */
export const WeaponIcon = ({ model, className }: WeaponIconProps) => (
  <img src={`/assets/ui/weapons/${model}.png`} alt="" draggable={false} className={cn("image-rendering-pixelated h-24 w-auto select-none", className)} />
)
