import type { ChapterStats } from "@/types/statistics"
import { cn } from "@/lib/cn"

export interface WaveChartProps {
  stats: ChapterStats
  /** The best wave of the player, to mark their bracket. */
  wave: number
  className?: string
}

const WAVES_A_BRACKET = 10

/** How far the players got, ten waves a bar: a bracket's height follows the share of players whose best falls in it, on a logarithmic scale so the far bars stay readable. */
export const WaveChart = ({ stats, wave, className }: WaveChartProps) => {
  const brackets = Array.from({ length: 500 / WAVES_A_BRACKET }, (_, at) => {
    const from = at * WAVES_A_BRACKET + 1
    const count = stats.waves.reduce((total, [best, players]) => (best >= from && best < from + WAVES_A_BRACKET ? total + players : total), 0)
    return {
      from,
      count,
      mine: wave >= from && wave < from + WAVES_A_BRACKET,
    }
  })
  const most = Math.max(1, ...brackets.map(({ count }) => count))
  const share = (count: number) => Math.round(100 * (Math.log(1 + count) / Math.log(1 + most)))

  return (
    <div className={cn("flex flex-col gap-8", className)}>
      <div className="flex h-[calc(140*var(--ui-unit))] items-end gap-4" role="img" aria-label="Joueurs par meilleure vague, dix vagues par barre">
        {brackets.map(({ from, count, mine }) => (
          <div
            key={from}
            className={cn("flex-1", mine ? "bg-siege" : "bg-steel/60")}
            style={{ height: `${share(count)}%` }}
            title={`Vagues ${from} à ${from + WAVES_A_BRACKET - 1} : ${count} joueurs`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between font-mono text-2xs text-text-faint tabular-nums">
        <span>Vague 1</span>
        <span className="flex items-center gap-6">
          <span aria-hidden className="size-8 bg-siege" />
          Vous · vague {wave}
        </span>
        <span>Vague 500</span>
      </div>
    </div>
  )
}
