import { Button } from '@/ui/components/button'
import { Heading } from '@/ui/components/heading'
import { Screen } from '@/ui/components/screen'
import { formatNumber, formatTime } from '@/ui/screens/hud-format'

export interface RunResult {
  victory: boolean
  wave: number
  waveCount: number
  score: number
  kills: number
  /** Kills of the local player; `undefined` for a squad of one. */
  ownKills?: number
  /** In seconds. */
  time: number
}

export interface EndScreenProps {
  result: RunResult
  /** Where the player stands among all of them, once known. */
  standing?: string
  onReplay: () => void
  onMenu: () => void
}

/**
 * End of a run: a full-width victory banner, or the defeat one.
 *
 * `time` is in seconds.
 */
export function EndScreen({ result, standing, onReplay, onMenu }: EndScreenProps) {
  const { victory, ownKills } = result
  const stats = [
    ['Vague', `${result.wave} / ${result.waveCount}`],
    ['Vos éliminations', formatNumber(ownKills ?? result.kills)],
    ...(ownKills === undefined ? [] : ([['Éliminations de l’escouade', formatNumber(result.kills)]] as [string, string][])),
    ['Score', formatNumber(result.score)],
    ['Temps', formatTime(result.time)],
  ]

  return (
    <Screen label={victory ? 'Victoire' : 'Défaite'} veil="blur" className="ui-screen--centered">
      <div className={`end-banner end-banner--${victory ? 'victory' : 'defeat'}`}>
        <Heading level={1} title={victory ? 'VICTOIRE' : 'DÉFAITE'} subtitle={victory ? 'Le royaume est libre' : 'La position est tombée'} />
      </div>
      <dl className="end-stats">
        {stats.map(([label, value]) => (
          <div key={label} className="ui-panel">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {standing && <p className="ui-note">{standing}</p>}
      <div className="ui-actions">
        <Button autoFocus variant="primary" onClick={onReplay}>
          REJOUER
        </Button>
        <Button onClick={onMenu}>MENU PRINCIPAL</Button>
      </div>
    </Screen>
  )
}
