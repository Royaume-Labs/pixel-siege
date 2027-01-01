import type { HudPlayer } from "@/types/hud"
import { formatNumber } from "@/lib/format"
import { ProgressBar } from "@/components/ui/progress-bar"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudPlayersProps {
  players: readonly HudPlayer[]
  /** The name of the local player, first of the list. */
  localName: string
  /** Kills of the local player, shown on their line. */
  ownKills?: number
  className?: string
}

const SAID = { up: null, down: "À terre", out: "Hors course" } as const

/** The players of the session, left of the scene while the key of the list is held: a line each, their life a bar, the local one first. */
export const HudPlayers = ({ players, localName, ownKills, className }: HudPlayersProps) => (
  <HudFrame className={cn("flex w-[calc(280*var(--ui-unit))] flex-col gap-8 p-12", className)} aria-label="Joueurs de la partie">
    <span className="font-pixel text-2xs leading-none tracking-[var(--track)] text-text-faint uppercase">Joueurs · {players.length}</span>
    <ul className="flex flex-col gap-8">
      {players.map((player, at) => {
        const local = at === 0
        const name = local ? localName : (player.name ?? `Joueur ${player.seat + 1}`)
        return (
          <li key={player.seat} className={cn("flex flex-col gap-4", player.state === "out" && "opacity-50")}>
            <span className="flex items-center gap-8">
              <span className="w-12 font-mono text-2xs text-text-faint tabular-nums">{player.seat + 1}</span>
              <span className="min-w-0 flex-1 truncate text-md leading-none text-text">{name}</span>
              {local && ownKills !== undefined ? <span className="font-mono text-2xs text-roy tabular-nums">{formatNumber(ownKills)} élim.</span> : null}
              {player.state === "down" ? <span className="font-mono text-2xs text-danger uppercase">{SAID.down}</span> : null}
            </span>
            <ProgressBar
              value={player.health.current}
              max={player.health.max}
              tone={player.state === "up" ? "siege" : "steel"}
              size="sm"
              ariaLabel={name}
              className="[&>div]:h-4"
            />
          </li>
        )
      })}
    </ul>
  </HudFrame>
)
