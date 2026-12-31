import { BOOSTS, type BoostId } from "@/game/data/boosts"
import { classNames } from "@/ui/components/class-names"
import { useBoostCountdown } from "@/ui/hooks/use-boost-countdown"
import { formatNumber } from "@/ui/screens/hud-format"
import { formatBoostCountdown } from "@/ui/screens/boost-wording"
import "@/ui/styles/progression.css"

export interface BoostBadgeProps {
  boost: {
    id: BoostId
    endsAt: number
  }
  /** The clock to read, the server's when known; the browser's otherwise. */
  now?: () => number
  /** The time is over: the profile is read again. */
  onEnd?: () => void
  className?: string
}

/**
 * The boost running on the HUD, « XP ×2 · 29 min 59 s », in the figures of
 * the card, counted down every second and never above what was bought.
 */
export const BoostBadge = ({ boost, now, onEnd, className }: BoostBadgeProps) => {
  const left = useBoostCountdown(boost.id, boost.endsAt, onEnd, now)

  return (
    <p className={classNames("boost-badge hud-figure", className)} role="status">
      XP ×{formatNumber(BOOSTS[boost.id].multiplier)} · {formatBoostCountdown(left ?? 0)}
    </p>
  )
}
