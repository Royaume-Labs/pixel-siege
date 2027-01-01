import { nextUnlock, type UnlockKind } from "@/data/unlocks"
import { share } from "@/lib/format"
import type { PlayerProfile } from "@/types/profile"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { cn } from "@/lib/cn"

export interface UnlockTileProps {
  profile: PlayerProfile
  className?: string
}

const ICONS: Record<UnlockKind, IconName> = { weapon: "rifle", tune: "gear", difficulty: "skull", feature: "star", class: "sword", quest: "check" }

/** What the next level opens, on a tile that fills from the left as the player nears it, inside its pixel corner. */
export const UnlockTile = ({ profile, className }: UnlockTileProps) => {
  const { standing } = profile
  const next = nextUnlock(standing.level)
  const percent = Math.round(share(standing.into, standing.needed) * 100)
  return (
    <Panel variant="raised" texture="dither" padding="sm" className={cn("shrink-0", className)}>
      <span aria-hidden className="absolute inset-[var(--px-border)] overflow-hidden [--px-step:calc(3*var(--ui-unit))] clip-notch">
        <span className="absolute inset-y-0 left-0 bg-roy-soft transition-[width] duration-[var(--duration-slow)] ease-out" style={{ width: `${percent}%` }} />
        <span
          className="absolute inset-y-0 w-[2px] bg-roy transition-[left] duration-[var(--duration-slow)] ease-out"
          style={{ left: `calc(${percent}% - 1px)` }}
        />
      </span>
      <div className="relative flex items-center gap-12">
        <Kicker tone="roy" className="shrink-0">
          Vers le niveau {next?.level ?? standing.level}
        </Kicker>
        {next ? (
          <span className="flex min-w-0 items-center gap-8 text-sm font-semibold text-text">
            <PixelIcon name={ICONS[next.kind]} className="text-siege" />
            <span className="truncate">{next.name}</span>
          </span>
        ) : (
          <span className="text-sm text-text-dim">Tout l'arsenal est à vous.</span>
        )}
        <span className="ml-auto shrink-0 font-mono text-xs text-text-dim tabular-nums" aria-label={`Expérience vers le niveau ${standing.level + 1}`}>
          {percent} %
        </span>
      </div>
    </Panel>
  )
}
