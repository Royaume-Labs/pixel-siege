/*
 * The experience of a level as a thin line: the accent over a dark line, as
 * the bars of the HUD, with no frame. The last level says the prestige is
 * ready instead.
 */
import { PRESTIGE_READY } from "@/ui/components/vitals"
import type { Standing } from "@/game/data/progression"
import { formatNumber, toPercent } from "@/ui/screens/hud-format"

export interface XpLineProps {
  standing: Standing
}

export const XpLine = ({ standing }: XpLineProps) =>
  standing.ready ? (
    <span className="block text-[length:calc(var(--ui-unit)*10)] tracking-wider text-accent">{PRESTIGE_READY}</span>
  ) : (
    <span
      className="bg-black/50 block h-[calc(var(--ui-unit)*2)] w-full"
      role="progressbar"
      aria-label={`Expérience du niveau ${formatNumber(standing.level)}`}
      aria-valuemin={0}
      aria-valuemax={standing.needed}
      aria-valuenow={Math.min(standing.into, standing.needed)}
    >
      <span className="block h-full bg-accent" style={{ width: `${toPercent(standing.into, standing.needed)}%` }} />
    </span>
  )
