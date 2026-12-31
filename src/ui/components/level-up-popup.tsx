import { useEffect, useEffectEvent } from "react"
import { formatNumber } from "@/ui/screens/hud-format"
import { levelUpLines, NOTHING_OPENED, unlocksOfLevel } from "@/ui/screens/level-up-wording"
import { Panel } from "@/ui/components/panel"

export interface LevelUpPopupProps {
  level: number
  onClose: () => void
}

/** Time the card stays up when nothing is done about it. */
const SHOWN_MS = 5000

/**
 * A level passed, as the server counted it: the banner of a discovery, under
 * the compass, saying what the level opens. It leaves by itself.
 */
export const LevelUpPopup = ({ level, onClose }: LevelUpPopupProps) => {
  const leave = useEffectEvent(onClose)
  useEffect(() => {
    const timer = window.setTimeout(() => leave(), SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [])

  const lines = levelUpLines(unlocksOfLevel(level))

  return (
    <Panel className="discovery" role="status">
      <div className="discovery__open">
        <span>
          <strong className="discovery__title">Niveau supérieur</strong>
          <span className="bestiary__name">NIVEAU {formatNumber(level)}</span>
          <span className="bestiary__rarity">{lines[0] ?? NOTHING_OPENED}</span>
          {lines.slice(1).map((line) => (
            <span key={line} className="bestiary__rarity">
              {line}
            </span>
          ))}
        </span>
      </div>
      <button type="button" className="discovery__close" aria-label="Fermer" onClick={onClose}>
        ×
      </button>
    </Panel>
  )
}
