import type { RunInProgress } from "@/types/profile"
import { DIFFICULTIES } from "@/data/difficulties"
import { MODES } from "@/data/modes"
import { formatAgo, formatNumber } from "@/lib/format"
import { FactList } from "@/components/ui/fact-list"
import { Divider } from "@/components/ui/divider"
import { Badge } from "@/components/ui/badge"
import { Kicker } from "@/components/ui/kicker"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/ui/panel"
import { cn } from "@/lib/cn"

export interface PlayPanelProps {
  run: RunInProgress | null
  onResume: () => void
  onNewRun: () => void
  onMultiplayer: () => void
  grow?: boolean
}

const TONES = { easy: "success", normal: "info", hard: "siege", nightmare: "danger" } as const

const PlayerTag = ({ name, level, host }: { name: string; level: number; host: boolean }) => (
  <li className="flex items-center gap-8 text-sm text-text-dim">
    <span className="px-block flex size-24 items-center justify-center font-display text-sm leading-none text-steel-bright [--px-border:1px] [--px-fill:var(--color-steel-soft)] [--px-line:var(--color-steel)] px-notch">
      {name.charAt(0).toUpperCase()}
    </span>
    <span className="truncate text-text">{name}</span>
    {host ? (
      <Badge tone="steel" look="outline">
        Hôte
      </Badge>
    ) : null}
    <span className="ml-auto font-mono text-xs text-text-faint tabular-nums">Niv. {level}</span>
  </li>
)

/** The run in progress, or the way to start one: the first thing the home says. The facts sit together; the buttons wait at the foot. */
export const PlayPanel = ({ run, onResume, onNewRun, onMultiplayer, grow = false }: PlayPanelProps) => {
  const difficulty = run ? DIFFICULTIES[run.difficulty] : null
  return (
    <Panel variant="plate" texture="dither" padding="md" className={cn("flex flex-col gap-16", grow ? "min-h-0 flex-1" : "shrink-0")} aria-label="Partie">
      <div className="flex flex-col gap-8">
        <div className="flex items-center justify-between gap-8">
          <Kicker>{run ? "Partie en cours" : "Aucune partie en cours"}</Kicker>
          {difficulty ? <Badge tone={TONES[difficulty.id]}>{difficulty.label}</Badge> : null}
        </div>
        <h2 className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase">{run ? run.mode : MODES.kingdom.name}</h2>
      </div>
      {run ? (
        <>
          <FactList
            columns={2}
            facts={[
              { label: "Vague", value: `${formatNumber(run.wave)} / ${formatNumber(run.waveCount)}` },
              { label: "Score", value: formatNumber(run.score) },
              { label: "Éliminations", value: formatNumber(run.kills) },
              { label: "Laissée", value: formatAgo(run.startedAt) },
            ]}
          />
          {run.players.length > 1 ? (
            <>
              <Divider label="Membres de la partie" className="mt-[-4px]" />
              <ul className="flex flex-col gap-6" aria-label="Joueurs">
                {run.players.map((player) => (
                  <PlayerTag key={player.name} {...player} />
                ))}
              </ul>
            </>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-text-dim">{MODES.kingdom.line}</p>
      )}
      <div className={cn("flex flex-col gap-12", grow && "mt-auto")}>
        {run ? (
          <>
            <Button variant="primary" size="lg" block icon="play" onClick={onResume}>
              Reprendre ma partie
            </Button>
            <Button size="md" block icon="plus" onClick={onNewRun}>
              Nouvelle partie
            </Button>
          </>
        ) : (
          <Button variant="primary" size="lg" block icon="play" onClick={onNewRun}>
            Démarrer une partie
          </Button>
        )}
        <Button size="md" block icon="users" onClick={onMultiplayer}>
          Multijoueur
        </Button>
      </div>
    </Panel>
  )
}
