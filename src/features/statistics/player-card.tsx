import type { Figures } from "@/types/statistics"
import { usePlayer } from "@/app/providers/player-provider"
import { ZOMBIE_ROSTER } from "@/data/bestiary/roster"
import { formatNumber, formatPercent } from "@/lib/format"
import { ProgressBar } from "@/components/ui/progress-bar"
import { Panel } from "@/components/ui/panel"
import { StatTile } from "@/components/game/stat/tile"

export interface PlayerCardProps {
  figures: Figures
  /** How many trophies are earned, and how many the kingdom counts. */
  trophies: readonly [number, number]
  className?: string
}

/** The player at the head of their statistics: who they are, how far into their level, and the four figures that sum them up. */
export const PlayerCard = ({ figures, trophies, className }: PlayerCardProps) => {
  const player = usePlayer()
  const { profile } = player
  const { standing } = profile
  const total = profile.collection.skins + profile.collection.pieces + profile.collection.finishes

  return (
    <Panel variant="raised" texture="dither" padding="md" className={className}>
      <div className="flex items-center gap-12">
        {profile.avatarUrl ? (
          <img src={profile.avatarUrl} alt="" draggable={false} className="px-block size-64 shrink-0 object-cover [--px-line:var(--color-steel)] px-notch" />
        ) : (
          <span className="px-block flex size-64 shrink-0 items-center justify-center font-display text-3xl leading-none text-steel-bright [--px-fill:var(--color-steel-soft)] [--px-line:var(--color-steel)] px-notch">
            {profile.name.charAt(0).toUpperCase()}
          </span>
        )}
        <div className="flex min-w-0 flex-col gap-4">
          <span className="truncate font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">{profile.name}</span>
          <span className="font-mono text-xs text-text-dim">
            Niveau {standing.level}
            {standing.prestige > 0 ? ` · Prestige ${standing.prestige}` : ""}
          </span>
        </div>
      </div>
      <ProgressBar
        value={standing.into}
        max={standing.needed}
        tone="roy"
        size="sm"
        label={standing.ready ? "Niveau suivant prêt" : `Vers le niveau ${standing.level + 1}`}
        className="mt-12"
      >
        <span className="font-mono text-xs text-text-dim tabular-nums">{formatPercent(standing.needed > 0 ? standing.into / standing.needed : 0)}</span>
      </ProgressBar>
      <div className="mt-12 grid grid-cols-2 gap-6">
        <StatTile label="Éliminations" value={formatNumber(figures.career.kills)} tone="siege" size="sm" />
        <StatTile label="Trophées" value={`${trophies[0]} / ${trophies[1]}`} tone="roy" size="sm" />
        <StatTile label="Collection" value={formatNumber(total)} size="sm" />
        <StatTile label="Zombies" value={`${figures.discovered} / ${ZOMBIE_ROSTER.length}`} size="sm" />
      </div>
    </Panel>
  )
}
