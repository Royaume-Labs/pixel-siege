import { playersAtWave, type ChapterStats } from '../../shared/types/stats.ts'
import { Gauge } from '../components/gauge.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { useChapterStats } from '../hooks/use-chapter-stats.ts'
import { formatNumber } from './hud-format.ts'
import { formatShare } from './stats-wording.ts'

const MILESTONES = [5, 10, 25, 50, 100, 200, 300, 400, 500]

const players = (count: number) =>
  `${formatNumber(count)} joueur${count > 1 ? 's' : ''}`

function Share({
  label,
  stats,
  count,
}: {
  label: string
  stats: ChapterStats
  count: number
}) {
  return (
    <li className="stats-row">
      <span>{label}</span>
      <Gauge
        label={label}
        current={count}
        max={Math.max(1, stats.players)}
        className="stats-row__gauge"
      />
      <span className="stats-row__value">
        {formatShare(stats, count)} · {players(count)}
      </span>
    </li>
  )
}

/** How far all the players got in the chapter. */
export function StatisticsScreen({ onBack }: { onBack: () => void }) {
  const stats = useChapterStats()
  return (
    <PageScreen
      title="STATISTIQUES"
      subtitle="Chapitre 1 : Opération Royaume"
      onBack={onBack}
      wide
    >
      {stats ? (
        <>
          <p className="ui-note">{players(stats.players)} sur ce chapitre</p>
          <ul className="stats-list">
            <Share
              label="Chapitre terminé"
              stats={stats}
              count={stats.completed}
            />
            {MILESTONES.map((wave) => (
              <Share
                key={wave}
                label={`Vague ${wave} atteinte`}
                stats={stats}
                count={playersAtWave(stats, wave)}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="ui-note" role="status">
          {stats === null ? 'Statistiques indisponibles.' : 'Chargement…'}
        </p>
      )}
    </PageScreen>
  )
}
