import type { Tunes } from "@/types/loadout"
import { SHOWN_STATS, statLabel } from "@/data/shop/weapon/stats"
import { StatBar } from "@/components/game/stat/bar"
import { cn } from "@/lib/cn"

export interface StatBlockProps {
  /** What the weapon is before anything is mounted on it. */
  base: Tunes
  /** What the attachments mounted add to it. */
  delta?: Tunes
  className?: string
}

/** The characteristics of a weapon as it fights: a bar each, the workbench in steel, the attachments over it. */
export const StatBlock = ({ base, delta, className }: StatBlockProps) => (
  <ul className={cn("flex flex-col gap-8", className)}>
    {SHOWN_STATS.map((stat) => (
      <li key={stat}>
        <StatBar label={statLabel(stat)} level={base[stat] ?? 0} delta={delta?.[stat]} />
      </li>
    ))}
  </ul>
)
