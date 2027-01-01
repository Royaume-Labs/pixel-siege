import { PixelIcon } from "@/components/icons/pixel-icon"
import { cn } from "@/lib/cn"

export interface UnlockConditionProps {
  level: number
  current?: number
  label?: string
  className?: string
}

/** What opens at a level: said with its lock while the player is under, as reached once past it. */
export const UnlockCondition = ({ level, current, label = "Niveau", className }: UnlockConditionProps) => {
  const reached = current !== undefined && current >= level
  return (
    <span className={cn("inline-flex items-center gap-6 text-xs", reached ? "text-success" : "text-text-dim", className)}>
      <PixelIcon name={reached ? "check" : "lock"} className={reached ? "" : "text-text-faint"} />
      {label} {level}
      {reached ? " atteint" : " requis"}
    </span>
  )
}
