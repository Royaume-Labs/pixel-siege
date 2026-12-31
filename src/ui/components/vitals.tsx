import { useState } from "react"
import { formatNumber, toPercent } from "@/ui/screens/hud-format"
import type { HudVitals } from "@/ui/screens/hud-types"
import { HealthBar } from "@/ui/components/health-bar"
import { RoyIcon } from "@/ui/components/roy-icon"

/** The soldier of the game, shown when the player has no portrait of their own. */
const SOLDIER = "/assets/ui/hud/soldier.webp"

export interface VitalsProps {
  name: string
  health: HudVitals["health"]
  guard?: number
  stamina?: HudVitals["stamina"]
  /** ROY, `null` while unknown. */
  credits?: number | null
  /** Second winds left, without any outside a run. */
  winds?: number
  /**
   * Where the player stands, as the server says it: the level on the frame
   * of the card and the XP of the level beside it; absent for a player not
   * signed in.
   */
  standing?: {
    level: number
    prestige: number
    into: number
    needed: number
    ready: boolean
  }
  /** The portrait of the player in the look they wear, as their browser drew it; the soldier of the game otherwise, and if it cannot be read. */
  portrait?: string
}

/** One chevron at most: the second wind a run holds. */
const WINDS = 1

/** What the last level says instead of a bar: going prestigious is the player's choice. */
export const PRESTIGE_READY = "PRESTIGE PRÊT"

/**
 * The player card at the bottom left, on a plate of dark glass: the portrait
 * in the look worn, the name, the level on the frame with the XP of the level
 * beside it, the health and the shield, the endurance, the second wind and
 * the ROY.
 */
export const Vitals = ({ name, health, guard = 0, stamina, credits = null, winds, standing, portrait }: VitalsProps) => {
  const [unreadable, setUnreadable] = useState(false)
  const shown = portrait && !unreadable ? portrait : SOLDIER

  return (
    <section className="vitals" aria-label="Vitalité">
      <div className="vitals__portrait">
        <img className="vitals__head" src={shown} alt="" onError={portrait ? () => setUnreadable(true) : undefined} />
      </div>
      <div className="vitals__body hud-frame">
        <p className="vitals__name">{name}</p>
        {standing &&
          (standing.ready ? (
            <p className="vitals__standing vitals__standing--ready" role="status">
              <span className="vitals__level hud-figure">{formatNumber(standing.level)}</span>
              {PRESTIGE_READY}
            </p>
          ) : (
            <p
              className="vitals__standing"
              role="progressbar"
              aria-label={`Niveau ${formatNumber(standing.level)}, expérience du niveau`}
              aria-valuemin={0}
              aria-valuemax={standing.needed}
              aria-valuenow={Math.min(standing.into, standing.needed)}
            >
              <span className="vitals__level hud-figure" aria-hidden="true">
                {formatNumber(standing.level)}
              </span>
              <span className="vitals__xp-track">
                <span className="vitals__xp-fill" style={{ width: `${toPercent(standing.into, standing.needed)}%` }} />
              </span>
              <span className="hud-figure">
                {formatNumber(standing.into)} / {formatNumber(standing.needed)} <small>XP</small>
              </span>
            </p>
          ))}
        <HealthBar health={health} guard={guard} stamina={stamina} />
        <p className="vitals__meta">
          {winds !== undefined && (
            <span className="vitals__winds" aria-label={`Second souffles : ${formatNumber(winds)}`}>
              {Array.from({ length: Math.max(WINDS, winds) }, (_, index) => (
                <span key={index} className={index < winds ? "vitals__wind" : "vitals__wind is-spent"} />
              ))}
            </span>
          )}
          <span className="vitals__credits hud-figure">
            <RoyIcon />
            {credits === null ? "–" : formatNumber(credits)} <small>ROY</small>
          </span>
        </p>
      </div>
    </section>
  )
}
