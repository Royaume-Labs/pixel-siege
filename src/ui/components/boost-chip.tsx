import { classNames } from "@/ui/components/class-names"
import type { useBoosts } from "@/ui/hooks/use-boosts"
import { formatNumber } from "@/ui/screens/hud-format"
import { formatBoostCountdown } from "@/ui/screens/boost-wording"
import "@/ui/styles/progression.css"

export interface BoostChipProps {
  /** What the player holds and what runs, as the server says. */
  boosts: ReturnType<typeof useBoosts>
  /** The seconds left to the boost running, `null` without one. */
  left: number | null
  onOpen: () => void
}

/**
 * The chip of the XP boost, bottom right of the home and of the pause: the
 * icon of its state on the sheet and, when one runs, the time left, else the
 * stock. Shown nowhere when nothing is held and nothing runs. A click opens
 * the boosts.
 */
export const BoostChip = ({ boosts, left, onOpen }: BoostChipProps) => {
  const running = boosts.running
  const stock = heldTotal(boosts)
  const held = stock ?? 0

  if (!running && !held) return null

  const text = running ? formatBoostCountdown(left ?? 0) : `×${formatNumber(held)}`

  return (
    <button
      type="button"
      className={classNames("boost-chip hud-frame", running ? "is-active" : "is-inactive")}
      aria-label={running ? `Boost d’XP actif, ${text}` : `Boosts d’XP en réserve : ${formatNumber(held)}`}
      onClick={onOpen}
    >
      <span className="boost-chip__icon" aria-hidden="true" />
      <span className="hud-figure">{text}</span>
    </button>
  )
}

/** The boosts held in all; `null` before the server answered. */
const heldTotal = (boosts: ReturnType<typeof useBoosts>) => {
  if (!boosts.stock) return null

  let held = 0

  for (const count of boosts.stock.values()) held += count

  return held
}
