import { playersAtWave, type ChapterStats } from "@/shared/types/stats"
import { BaseTabs } from "@/ui/base/tabs"
import { Gauge } from "@/ui/components/gauge"
import { PageScreen } from "@/ui/components/page-screen"
import { useChapterStats } from "@/ui/hooks/use-chapter-stats"
import { formatNumber } from "@/ui/screens/hud-format"
import { formatShare } from "@/ui/screens/stats-wording"
import { TrophyGrid, type WeaponTrophy } from "@/ui/screens/trophies-screen"

const MILESTONES = [5, 10, 25, 50, 100, 200, 300, 400, 500]

const players = (count: number) => `${formatNumber(count)} joueur${count > 1 ? "s" : ""}`

/** What a difficulty is called on the page. */
export interface StatsDifficulty {
  id: string
  label: string
}

/** Best score of the player on a difficulty. */
export interface BestScore {
  difficulty: string
  score: number
}

export interface StatisticsScreenProps {
  difficulties: readonly StatsDifficulty[]
  bestScores: readonly BestScore[]
  /** Kills made with each weapon, over every run played in this browser. */
  weapons: readonly WeaponTrophy[]
  onBack: () => void
}

const Share = ({ label, stats, count }: { label: string; stats: ChapterStats; count: number }) => {
  return (
    <li className="stats-row">
      <span>{label}</span>
      <Gauge label={label} current={count} max={Math.max(1, stats.players)} className="stats-row__gauge" />
      <span className="stats-row__value">
        {formatShare(stats, count)} · {players(count)}
      </span>
    </li>
  )
}

/**
 * The statistics in three pages: what this browser achieved (its records by
 * difficulty and its trophies by weapon), and how far all the players got in
 * the chapter together.
 */
export const StatisticsScreen = ({ difficulties, bestScores, weapons, onBack }: StatisticsScreenProps) => {
  const stats = useChapterStats()

  return (
    <PageScreen title="STATISTIQUES" subtitle="Vos records, vos trophées, et le chapitre vu par tous" onBack={onBack} wide>
      <BaseTabs
        tabs={[
          {
            label: "PERSONNEL",
            content: (
              <dl className="ui-list">
                {difficulties.map((difficulty) => {
                  const best = bestScores.find((entry) => entry.difficulty === difficulty.id)
                  return (
                    <div key={difficulty.id}>
                      <dt>{difficulty.label}</dt>
                      <dd>{best ? formatNumber(best.score) : "Aucun record"}</dd>
                    </div>
                  )
                })}
              </dl>
            ),
          },
          { label: "TROPHÉES", content: <TrophyGrid weapons={weapons} /> },
          {
            label: "GLOBAL",
            content: (
              <>
                {stats ? (
                  <>
                    <p className="ui-note">{players(stats.players)} sur ce chapitre</p>
                    <ul className="stats-list">
                      <Share label="Chapitre terminé" stats={stats} count={stats.completed} />
                      {MILESTONES.map((wave) => (
                        <Share key={wave} label={`Vague ${wave} atteinte`} stats={stats} count={playersAtWave(stats, wave)} />
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="ui-note" role="status">
                    {stats === null ? "Statistiques indisponibles." : "Chargement…"}
                  </p>
                )}
              </>
            ),
          },
        ]}
      />
    </PageScreen>
  )
}
