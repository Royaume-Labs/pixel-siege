import { Fragment } from "react"
import type { GameMode } from "@/types/modes"
import { previewOf } from "@/data/modes"
import { formatNumber } from "@/lib/format"
import { Badge } from "@/components/ui/badge"
import { Kicker } from "@/components/ui/kicker"
import { ModePreview } from "@/components/game/mode/preview"
import { cn } from "@/lib/cn"

export interface ModeCardProps {
  mode: GameMode
  selected?: boolean
  /** Why the mode cannot be taken here, when it cannot; the card stays readable but out of reach. */
  locked?: string
  onSelect?: () => void
  className?: string
}

const CARD =
  "px-block px-notch px-focus flex w-full cursor-pointer flex-row items-stretch text-left transition-colors [--px-fill:var(--color-plate)] [--px-line:var(--color-line)] hover:[--px-line:var(--color-steel)] aria-current:[--px-line:var(--color-siege)]"

/** Who a mode is played with: alone, with others, or both. */
const ways = (mode: GameMode) => (mode.solo ? (mode.multiplayer ? "Solo · Multijoueur" : "Solo") : "Multijoueur")

/** A mode of the game as a card to take, for a column: its preview beside its name, what it is, and its facts on a line. */
export const ModeCard = ({ mode, selected = false, locked, onSelect, className }: ModeCardProps) => {
  const map = mode.maps.length === 1 ? mode.maps[0] : null
  const facts = [
    mode.waves === null ? "Joueur contre joueur" : `${formatNumber(mode.waves)} vagues`,
    map ? map.name : `${mode.maps.length} cartes, au sort`,
    mode.players,
  ]
  return (
    <button
      type="button"
      aria-current={selected ? "true" : undefined}
      disabled={Boolean(locked) || !onSelect}
      onClick={onSelect}
      className={cn(CARD, locked && "cursor-not-allowed opacity-60", className)}
    >
      <ModePreview
        pictures={mode.maps.map(previewOf)}
        name={mode.maps.map((map) => map.name).join(", ")}
        className="aspect-video w-[calc(180*var(--ui-unit))] shrink-0 self-center [--px-line:var(--color-line-strong)]"
      />
      <span className="flex min-w-0 flex-1 flex-col justify-center gap-6 p-16">
        <span className="flex flex-wrap items-center justify-between gap-8">
          <Kicker tone={selected ? "siege" : "steel"}>{ways(mode)}</Kicker>
          {locked ? (
            <Badge tone="steel" icon="lock">
              {locked}
            </Badge>
          ) : null}
        </span>
        <span className="font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">{mode.name}</span>
        <span className="text-sm leading-relaxed text-text-dim">{mode.line}</span>
        <span className="flex flex-wrap items-center gap-x-8 gap-y-4 font-mono text-xs text-text-faint">
          {facts.map((fact, index) => (
            <Fragment key={fact}>
              {index > 0 ? <span aria-hidden>·</span> : null}
              <span className="whitespace-nowrap">{fact}</span>
            </Fragment>
          ))}
        </span>
      </span>
    </button>
  )
}
