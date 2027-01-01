import { useMemo, useState } from "react"
import type { BoardMetric, BoardPeriod, BoardRow, Figures } from "@/types/statistics"
import { usePlayer } from "@/app/providers/player-provider"
import { BOARDS, BOARD_ORDER, CHAPTER, PERIODS, boardOf } from "@/data/leaderboard"
import { standingLine } from "@/lib/chapter-stats"
import { formatNumber } from "@/lib/format"
import { Chip } from "@/components/ui/chip"
import { Kicker } from "@/components/ui/kicker"
import { Tabs } from "@/components/ui/tabs"
import { cn } from "@/lib/cn"
import { WaveChart } from "@/features/statistics/wave-chart"

export interface LeaderboardPanelProps {
  figures: Figures
}

const SHOWN = 12
const RANK_COLOURS: Readonly<Record<number, string>> = { 1: "text-roy", 2: "text-steel-bright", 3: "text-roy-deep" }

/** What the boards read in the career of the player. */
const VALUE_OF: Readonly<Record<BoardMetric, (figures: Figures) => number>> = {
  wave: ({ career }) => career.bestWave,
  kills: ({ career }) => career.kills,
  score: ({ career }) => career.bestScore,
}

const Rank = ({ row }: { row: BoardRow }) => (
  <span className={cn("font-display text-lg leading-none tabular-nums", RANK_COLOURS[row.rank] ?? "text-text-faint")}>{row.rank}</span>
)

const Row = ({ row }: { row: BoardRow }) => (
  <tr className={cn("border-t-2 border-line", row.me && "bg-siege-soft")}>
    <td className="w-[calc(72*var(--ui-unit))] py-8 pl-12">
      <Rank row={row} />
    </td>
    <td className="py-8 text-md text-text">
      {row.name}
      {row.me ? <span className="ml-8 font-mono text-2xs text-siege-bright uppercase">Vous</span> : null}
    </td>
    <td className="py-8 text-right font-mono text-xs text-text-faint tabular-nums">{row.level}</td>
    <td className="py-8 pr-12 text-right font-mono text-base text-text tabular-nums">{formatNumber(row.value)}</td>
  </tr>
)

/** Where the player stands in the kingdom: how far the others got, then the boards of the game with the player's row among rivals. */
export const LeaderboardPanel = ({ figures }: LeaderboardPanelProps) => {
  const player = usePlayer()
  const [metric, setMetric] = useState<BoardMetric>("wave")
  const [period, setPeriod] = useState<BoardPeriod>("all")
  const me = useMemo(() => ({ name: player.profile.name, level: figures.level, value: VALUE_OF[metric](figures) }), [player.profile.name, figures, metric])
  const rows = useMemo(() => boardOf(metric, period, me), [metric, period, me])
  const mine = rows.find((row) => row.me)
  const top = rows.slice(0, SHOWN)
  const beyond = mine && mine.rank > SHOWN ? mine : null

  return (
    <div className="flex flex-col gap-24">
      <section className="flex flex-col gap-12">
        <Kicker tone="siege">Où vous en êtes</Kicker>
        <h2 className="font-display text-2xl leading-tight tracking-[var(--track-tight)] text-text uppercase">
          {standingLine(CHAPTER, figures.career.bestWave)}
        </h2>
        <WaveChart stats={CHAPTER} wave={figures.career.bestWave} />
      </section>
      <section className="flex flex-col gap-12">
        <Kicker tone="roy">Classement du royaume</Kicker>
        <div className="flex items-center justify-between gap-16">
          <Tabs
            label="Classement par"
            look="blocks"
            value={metric}
            onValueChange={(value) => setMetric(value as BoardMetric)}
            items={BOARD_ORDER.map((id) => ({ value: id, label: BOARDS[id].label }))}
          />
          <div className="flex items-center gap-8">
            {PERIODS.map(({ id, label }) => (
              <Chip key={id} pressed={period === id} onClick={() => setPeriod(id)}>
                {label}
              </Chip>
            ))}
          </div>
        </div>
        <div className="px-block [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch">
          <table className="w-full border-collapse">
            <thead>
              <tr className="font-pixel text-2xs tracking-[var(--track)] text-text-faint uppercase">
                <th className="py-8 pl-12 text-left font-normal">Rang</th>
                <th className="py-8 text-left font-normal">Joueur</th>
                <th className="py-8 text-right font-normal">Niveau</th>
                <th className="py-8 pr-12 text-right font-normal">{BOARDS[metric].unit}</th>
              </tr>
            </thead>
            <tbody>
              {top.map((row) => (
                <Row key={row.rank} row={row} />
              ))}
              {beyond ? (
                <>
                  <tr className="border-t-2 border-line">
                    <td colSpan={4} className="py-4 text-center font-mono text-xs text-text-faint">
                      ···
                    </td>
                  </tr>
                  <Row row={beyond} />
                </>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
