/*
 * The players of the session, shown while their key is held: a line each, the
 * local player first, then the others as they arrived. The list draws over
 * the HUD and takes nothing from it.
 */
import { HealthBar } from "@/ui/components/health-bar"
import { Panel } from "@/ui/components/panel"
import { formatNumber } from "@/ui/screens/hud-format"

export interface ListedPlayer {
  /** Their seat in the session: the key of their line. */
  seat: number
  name: string
  /** The level of their profile, when the game knows it. */
  level?: number
  /** Their kills, when the game counts them. */
  kills?: number
  health: {
    current: number
    max: number
  }
  state: "up" | "down" | "out"
}

export interface PlayersListProps {
  players: readonly ListedPlayer[]
  wave: number
  waveCount: number
}

/** What the state of a player says, in the words of the game; nothing for one standing. */
const SAID: Readonly<Record<ListedPlayer["state"], string>> = { up: "", down: "À terre, attend une réanimation", out: "Hors de la partie" }

/** The players over the run, under the compass: the wave in heading, a line a player. */
export const PlayersList = ({ players, wave, waveCount }: PlayersListProps) => (
  <Panel
    as="section"
    aria-label="Joueurs de la partie"
    className="absolute inset-x-0 top-[calc(var(--ui-unit)*64)] mx-auto flex w-[calc(var(--ui-unit)*640)] flex-col gap-[calc(var(--ui-unit)*4)] p-[calc(var(--ui-unit)*8)]"
  >
    <p className="ui-heading__kicker">Joueurs</p>
    <h2 className="m-0 font-display text-ui-lg text-text uppercase">
      Vague {formatNumber(wave)} <span className="text-text-dim">/ {formatNumber(waveCount)}</span>
    </h2>
    <ul className="m-0 flex list-none flex-col gap-[calc(var(--ui-unit)*3)] p-0">
      {players.map(({ seat, name, level, kills, health, state }) => (
        <li key={seat} className="flex flex-wrap items-center gap-x-[calc(var(--ui-unit)*10)] gap-y-[calc(var(--ui-unit)*2)]">
          <span className="w-[calc(var(--ui-unit)*150)] shrink-0 truncate font-display text-ui text-text uppercase">{name}</span>
          {/* The cells keep their width empty: the bars of a squad stand in a line, what the game knows or not. */}
          <span className="hud-figure w-[calc(var(--ui-unit)*24)] text-ui-sm whitespace-nowrap text-accent">{level !== undefined && formatNumber(level)}</span>
          <span className="hud-figure w-[calc(var(--ui-unit)*64)] text-ui-sm whitespace-nowrap text-text-dim">
            {kills !== undefined && `${formatNumber(kills)} élim.`}
          </span>
          <HealthBar health={health} guard={0} />
          {state !== "up" && <span className="w-full pl-[calc(var(--ui-unit)*160)] text-ui-sm text-danger">{SAID[state]}</span>}
        </li>
      ))}
    </ul>
  </Panel>
)
